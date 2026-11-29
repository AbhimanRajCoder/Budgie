import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import multer from 'multer';
import { generateBudgieReply } from './gemini.js';
import { retrieveUserRagContext } from './rag.js';
import { DEFAULT_BUDGET_CATEGORIES, RECEIPTS_BUCKET, supabase } from './supabase.js';

const PORT = process.env.PORT || 4000;
const JWT_SECRET = process.env.JWT_SECRET || 'budgie-dev-secret-change-in-prod';

const app = express();
app.use(cors());
app.use(express.json({ limit: '10mb' }));

// Memory storage so receipts stream directly into Supabase Storage
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 8 * 1024 * 1024 },
});

// Active SSE clients keyed by userId
const sseClients = new Map();

function broadcastToUser(userId, event, data) {
  const clients = sseClients.get(userId);
  if (!clients) return;
  const payload = `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;
  for (const res of clients) {
    res.write(payload);
  }
}

function mapExpense(row) {
  return {
    id: row.id,
    amount: Number(row.amount),
    category: row.category,
    merchant: row.merchant,
    date: row.date,
    note: row.note || undefined,
    receiptUri: row.receipt_url || undefined,
    receiptStatus: row.receipt_status || 'none',
    syncStatus: 'synced',
    isRecurring: Boolean(row.is_recurring),
    isAnomaly: Boolean(row.is_anomaly),
    clientRequestId: row.client_request_id || undefined,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function mapBudget(row) {
  return {
    category: row.category,
    limit: Number(row.limit_amount),
    warningThreshold: Number(row.warning_threshold),
  };
}

function authMiddleware(req, res, next) {
  const authHeader = req.headers.authorization || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : null;
  if (!token) {
    return res.status(401).json({ error: 'Session missing or expired. Please log in again.' });
  }
  try {
    req.user = jwt.verify(token, JWT_SECRET);
    return next();
  } catch {
    return res.status(401).json({ error: 'Session expired. Please log in again.' });
  }
}

app.get('/health', async (_req, res) => {
  const { error } = await supabase.from('users').select('id').limit(1);
  if (error) {
    return res.status(500).json({ ok: false, error: error.message });
  }
  return res.json({ ok: true, service: 'budgie-express-5-supabase' });
});

// ---------------------------------------------------------------------------
// Auth
// ---------------------------------------------------------------------------
app.post('/api/auth/signup', async (req, res) => {
  const { name, email, password } = req.body || {};
  if (!name?.trim() || !email?.includes('@') || !password || password.length < 6) {
    return res.status(400).json({ error: 'Provide a valid name, email, and 6+ character password.' });
  }

  const normalizedEmail = email.trim().toLowerCase();
  const { data: existing } = await supabase
    .from('users')
    .select('id')
    .eq('email', normalizedEmail)
    .maybeSingle();

  if (existing) {
    return res.status(409).json({ error: 'An account with this email already exists.' });
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const { data: user, error: insertError } = await supabase
    .from('users')
    .insert({ name: name.trim(), email: normalizedEmail, password_hash: passwordHash })
    .select('id, name, email')
    .single();

  if (insertError) throw insertError;

  // Initialize default category budgets for the new user
  const budgetRows = DEFAULT_BUDGET_CATEGORIES.map((b) => ({
    user_id: user.id,
    ...b,
  }));
  const { error: budgetError } = await supabase.from('budgets').insert(budgetRows);
  if (budgetError) throw budgetError;

  const token = jwt.sign({ id: user.id, email: user.email, name: user.name }, JWT_SECRET, {
    expiresIn: '7d',
  });
  return res.status(201).json({ token, user });
});

app.post('/api/auth/login', async (req, res) => {
  const { email, password } = req.body || {};
  if (!email?.includes('@') || !password) {
    return res.status(400).json({ error: 'Email and password are required.' });
  }

  const normalizedEmail = email.trim().toLowerCase();
  const { data: user, error } = await supabase
    .from('users')
    .select('id, name, email, password_hash')
    .eq('email', normalizedEmail)
    .maybeSingle();

  if (error) throw error;
  if (!user) {
    return res.status(401).json({ error: 'Incorrect email or password.' });
  }

  const valid = await bcrypt.compare(password, user.password_hash);
  if (!valid) {
    return res.status(401).json({ error: 'Incorrect email or password.' });
  }

  const token = jwt.sign({ id: user.id, email: user.email, name: user.name }, JWT_SECRET, {
    expiresIn: '7d',
  });
  return res.json({ token, user: { id: user.id, name: user.name, email: user.email } });
});

// ---------------------------------------------------------------------------
// Live SSE Stream
// ---------------------------------------------------------------------------
app.get('/api/events', authMiddleware, (req, res) => {
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders?.();

  const userId = req.user.id;
  if (!sseClients.has(userId)) sseClients.set(userId, new Set());
  sseClients.get(userId).add(res);
  res.write(`event: connected\ndata: ${JSON.stringify({ ok: true })}\n\n`);

  req.on('close', () => {
    sseClients.get(userId)?.delete(res);
  });
});

// ---------------------------------------------------------------------------
// Expenses
// ---------------------------------------------------------------------------
app.get('/api/expenses', authMiddleware, async (req, res) => {
  const { data, error } = await supabase
    .from('expenses')
    .select('*')
    .eq('user_id', req.user.id)
    .order('date', { ascending: false })
    .order('created_at', { ascending: false });

  if (error) throw error;
  return res.json({ expenses: (data || []).map(mapExpense) });
});

async function evaluateBudgetAlert(userId, category, expenseDate) {
  const monthKey = expenseDate.slice(0, 7);
  const { data: budget } = await supabase
    .from('budgets')
    .select('*')
    .eq('user_id', userId)
    .eq('category', category)
    .maybeSingle();

  if (!budget || Number(budget.limit_amount) <= 0) return;

  const [y, m] = monthKey.split('-').map(Number);
  const lastDay = new Date(y, m, 0).getDate();
  const endDate = `${monthKey}-${String(lastDay).padStart(2, '0')}`;

  const { data: monthExpenses } = await supabase
    .from('expenses')
    .select('amount')
    .eq('user_id', userId)
    .eq('category', category)
    .gte('date', `${monthKey}-01`)
    .lte('date', endDate);

  const spent = (monthExpenses || []).reduce((s, r) => s + Number(r.amount), 0);
  const limit = Number(budget.limit_amount);
  const pct = (spent / limit) * 100;

  if (pct < budget.warning_threshold) return;

  const type = pct >= 100 ? 'budget_exceeded' : 'budget_warning';
  const title =
    type === 'budget_exceeded'
      ? `${category} budget exceeded`
      : `${category} budget at ${budget.warning_threshold}%+`;
  const body = `Spent ${Math.round(spent)} of ${limit}.`;

  // Unique constraint (user_id, month_key, category, type) guarantees once per month
  const { data: insertedAlert, error: alertErr } = await supabase
    .from('alerts')
    .insert({
      user_id: userId,
      title,
      body,
      category,
      type,
      month_key: monthKey,
    })
    .select('*')
    .maybeSingle();

  if (!alertErr && insertedAlert) {
    broadcastToUser(userId, 'alert', insertedAlert);
  }
}

app.post('/api/expenses', authMiddleware, async (req, res) => {
  const { amount, category, merchant, date, note, receiptUri, clientRequestId, isRecurring } = req.body || {};
  if (typeof amount !== 'number' || amount <= 0 || !merchant?.trim() || !category) {
    return res.status(400).json({
      error: 'Invalid expense: positive amount, category, and merchant are required.',
    });
  }

  const userId = req.user.id;

  // Idempotency check
  if (clientRequestId) {
    const { data: existing } = await supabase
      .from('expenses')
      .select('*')
      .eq('user_id', userId)
      .eq('client_request_id', clientRequestId)
      .maybeSingle();

    if (existing) {
      return res.json({ expense: mapExpense(existing), deduplicated: true });
    }
  }

  // Real anomaly detection against user's category history
  const { data: history } = await supabase
    .from('expenses')
    .select('amount')
    .eq('user_id', userId)
    .eq('category', category);

  let isAnomaly = false;
  if (history && history.length >= 2) {
    const avg = history.reduce((s, r) => s + Number(r.amount), 0) / history.length;
    isAnomaly = amount > avg * 2.2 && amount > 1000;
  }

  const expenseDate = date || new Date().toISOString().split('T')[0];

  const { data: created, error } = await supabase
    .from('expenses')
    .insert({
      user_id: userId,
      amount,
      category,
      merchant: merchant.trim(),
      date: expenseDate,
      note: note || null,
      receipt_url: receiptUri || null,
      receipt_status: receiptUri ? 'saved' : 'none',
      is_recurring: Boolean(isRecurring),
      is_anomaly: isAnomaly,
      client_request_id: clientRequestId || null,
    })
    .select('*')
    .single();

  if (error) throw error;

  await evaluateBudgetAlert(userId, category, expenseDate);

  const mapped = mapExpense(created);
  broadcastToUser(userId, 'expense_created', mapped);
  return res.status(201).json({ expense: mapped });
});

app.put('/api/expenses/:id', authMiddleware, async (req, res) => {
  const { id } = req.params;
  const { amount, category, merchant, date, note, receiptUri } = req.body || {};
  if (typeof amount !== 'number' || amount <= 0 || !merchant?.trim() || !category) {
    return res.status(400).json({ error: 'Invalid expense update payload.' });
  }

  const { data: updated, error } = await supabase
    .from('expenses')
    .update({
      amount,
      category,
      merchant: merchant.trim(),
      date: date || new Date().toISOString().split('T')[0],
      note: note || null,
      receipt_url: receiptUri || null,
      receipt_status: receiptUri ? 'saved' : 'none',
      updated_at: new Date().toISOString(),
    })
    .eq('id', id)
    .eq('user_id', req.user.id)
    .select('*')
    .maybeSingle();

  if (error) throw error;
  if (!updated) return res.status(404).json({ error: 'Expense not found.' });
  return res.json({ expense: mapExpense(updated) });
});

app.delete('/api/expenses/:id', authMiddleware, async (req, res) => {
  const { id } = req.params;
  const { error } = await supabase
    .from('expenses')
    .delete()
    .eq('id', id)
    .eq('user_id', req.user.id);

  if (error) throw error;
  return res.json({ ok: true });
});

// ---------------------------------------------------------------------------
// Receipts (Supabase Storage)
// ---------------------------------------------------------------------------
app.post('/api/receipts', authMiddleware, upload.single('receipt'), async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: 'No receipt file provided.' });
  }

  const ext = (req.file.originalname?.split('.').pop() || 'jpg').toLowerCase();
  const filePath = `${req.user.id}/${Date.now()}-${Math.random().toString(36).slice(2, 7)}.${ext}`;

  const { error: uploadErr } = await supabase.storage
    .from(RECEIPTS_BUCKET)
    .upload(filePath, req.file.buffer, {
      contentType: req.file.mimetype || 'image/jpeg',
      upsert: false,
    });

  if (uploadErr) throw uploadErr;

  const { data } = supabase.storage.from(RECEIPTS_BUCKET).getPublicUrl(filePath);
  return res.status(201).json({ url: data.publicUrl });
});

// ---------------------------------------------------------------------------
// Budgets
// ---------------------------------------------------------------------------
app.get('/api/budgets', authMiddleware, async (req, res) => {
  const { data, error } = await supabase
    .from('budgets')
    .select('*')
    .eq('user_id', req.user.id);

  if (error) throw error;
  return res.json({ budgets: (data || []).map(mapBudget) });
});

app.put('/api/budgets', authMiddleware, async (req, res) => {
  const { budgets } = req.body || {};
  if (!Array.isArray(budgets)) {
    return res.status(400).json({ error: 'budgets array is required.' });
  }

  const rows = budgets.map((b) => ({
    user_id: req.user.id,
    category: b.category,
    limit_amount: Number(b.limit) || 0,
    warning_threshold: Number(b.warningThreshold) || 80,
    updated_at: new Date().toISOString(),
  }));

  const { data, error } = await supabase
    .from('budgets')
    .upsert(rows, { onConflict: 'user_id,category' })
    .select('*');

  if (error) throw error;
  return res.json({ budgets: (data || []).map(mapBudget) });
});

// ---------------------------------------------------------------------------
// Insights (computed from real Supabase data)
// ---------------------------------------------------------------------------
app.get('/api/insights', authMiddleware, async (req, res) => {
  const { data, error } = await supabase
    .from('expenses')
    .select('*')
    .eq('user_id', req.user.id);

  if (error) throw error;
  const expenses = (data || []).map(mapExpense);

  const now = new Date();
  const ym = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  const prevDate = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  const prevYm = `${prevDate.getFullYear()}-${String(prevDate.getMonth() + 1).padStart(2, '0')}`;

  const thisMonth = expenses.filter((e) => e.date.startsWith(ym));
  const lastMonth = expenses.filter((e) => e.date.startsWith(prevYm));

  const thisMonthTotal = thisMonth.reduce((s, e) => s + e.amount, 0);
  const lastMonthTotal = lastMonth.reduce((s, e) => s + e.amount, 0);

  const daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
  const forecast = Math.round((thisMonthTotal / Math.max(now.getDate(), 1)) * daysInMonth);

  return res.json({
    thisMonthTotal,
    lastMonthTotal,
    forecast,
    anomalies: thisMonth.filter((e) => e.isAnomaly),
    recurring: expenses.filter((e) => e.isRecurring),
  });
});

// ---------------------------------------------------------------------------
// Missed Alerts Catch-Up
// ---------------------------------------------------------------------------
app.get('/api/alerts/missed', authMiddleware, async (req, res) => {
  const since = req.query.since ? new Date(String(req.query.since)).toISOString() : new Date(0).toISOString();
  const { data, error } = await supabase
    .from('alerts')
    .select('*')
    .eq('user_id', req.user.id)
    .gt('created_at', since)
    .order('created_at', { ascending: true });

  if (error) throw error;
  return res.json({ alerts: data || [] });
});

// ---------------------------------------------------------------------------
// Ask Budgie Assistant (Supabase-backed, idempotent)
// ---------------------------------------------------------------------------
function detectCategory(text) {
  const lower = text.toLowerCase();
  if (/coffee|starbucks|food|lunch|dinner|breakfast|swiggy|zomato|grocer|cafe|snack|pizza|burger/.test(lower)) return 'food';
  if (/uber|ola|metro|bus|train|auto|cab|fuel|petrol|transport/.test(lower)) return 'transport';
  if (/shop|amazon|flipkart|uniqlo|zara|clothes|shoes|myntra/.test(lower)) return 'shopping';
  if (/bill|rent|electric|internet|wifi|airtel|jio|recharge|water|gas/.test(lower)) return 'bills';
  if (/movie|netflix|spotify|pvr|game|concert|entertainment/.test(lower)) return 'entertainment';
  if (/doctor|pharmacy|medicine|gym|cult|health|hospital/.test(lower)) return 'health';
  if (/course|udemy|book|tuition|school|college|education/.test(lower)) return 'education';
  if (/flight|hotel|indigo|airbnb|trip|travel|vacation/.test(lower)) return 'travel';
  return 'other';
}

app.get('/api/assistant/messages', authMiddleware, async (req, res) => {
  const { data, error } = await supabase
    .from('chat_messages')
    .select('*')
    .eq('user_id', req.user.id)
    .order('created_at', { ascending: true });

  if (error) throw error;
  return res.json({ messages: data || [] });
});

app.post('/api/assistant/message', authMiddleware, async (req, res) => {
  const { text, clientRequestId } = req.body || {};
  if (!text?.trim()) {
    return res.status(400).json({ error: 'Message text is required.' });
  }

  const userId = req.user.id;
  const trimmed = text.trim();
  const lower = trimmed.toLowerCase();

  // Save user message idempotently
  const { data: existingMsg } = clientRequestId
    ? await supabase
        .from('chat_messages')
        .select('*')
        .eq('user_id', userId)
        .eq('client_request_id', clientRequestId)
        .maybeSingle()
    : { data: null };

  if (existingMsg) {
    return res.json({ deduplicated: true, userMessage: existingMsg });
  }

  const { data: userMessage, error: userMsgErr } = await supabase
    .from('chat_messages')
    .insert({
      user_id: userId,
      sender: 'user',
      text: trimmed,
      status: 'delivered',
      client_request_id: clientRequestId || null,
    })
    .select('*')
    .single();

  if (userMsgErr) throw userMsgErr;

  let replyText =
    'I can help log expenses ("coffee 120 at Starbucks"), answer spending questions ("How much did I spend on food?"), or update budgets ("Set food budget 6000").';
  let card = null;

  // 1. Retrieve live RAG context from Supabase and ask Gemini
  const ragContext = await retrieveUserRagContext(userId, trimmed);
  const aiResult = await generateBudgieReply(trimmed, ragContext);

  if (aiResult) {
    replyText = aiResult.reply;
    if (aiResult.intent === 'add_expense' && aiResult.expense?.amount > 0 && aiResult.expense?.merchant) {
      const { amount, category, merchant, date, note } = aiResult.expense;
      const expDate = date || ragContext.today;
      const { data: created, error: expErr } = await supabase
        .from('expenses')
        .insert({
          user_id: userId,
          amount,
          category,
          merchant: merchant.trim(),
          date: expDate,
          note: note || 'Added via Ask Budgie (Gemini)',
          client_request_id: clientRequestId ? `exp-${clientRequestId}` : null,
        })
        .select('*')
        .single();
      if (expErr) throw expErr;
      await evaluateBudgetAlert(userId, category, expDate);
      card = {
        title: `${merchant} · ₹${Math.round(amount)}`,
        subtitle: `${category} · ${expDate}`,
        amount,
        category,
        actionLabel: 'View Expense',
        expenseId: created.id,
      };
    } else if (aiResult.intent === 'set_budget' && aiResult.budget?.category && aiResult.budget?.limit >= 0) {
      const { category, limit } = aiResult.budget;
      await supabase
        .from('budgets')
        .upsert(
          { user_id: userId, category, limit_amount: limit, warning_threshold: 80, updated_at: new Date().toISOString() },
          { onConflict: 'user_id,category' },
        );
      card = {
        title: `${category} Budget`,
        subtitle: `New monthly limit: ₹${Math.round(limit)}`,
        amount: limit,
        category,
        actionLabel: 'View Category',
      };
    }
  } else {
    // 2. Deterministic fallback grounded in Supabase RAG data
    const budgetMatch = lower.match(/set\s+([a-z\s&]+?)\s+budget\s+(?:to\s+)?₹?(\d+(?:\.\d+)?)/i);
    const amountMatch = trimmed.match(/₹?\s*(\d+(?:\.\d+)?)/);

    if (budgetMatch) {
      const category = detectCategory(budgetMatch[1]);
      const limit = parseFloat(budgetMatch[2]);
      await supabase
        .from('budgets')
        .upsert(
          { user_id: userId, category, limit_amount: limit, warning_threshold: 80, updated_at: new Date().toISOString() },
          { onConflict: 'user_id,category' },
        );
      replyText = `Updated your monthly ${category} budget to ₹${Math.round(limit)}.`;
      card = { title: `${category} Budget`, subtitle: `New monthly limit: ₹${Math.round(limit)}`, amount: limit, category, actionLabel: 'View Category' };
    } else if (lower.startsWith('how much') || lower.includes('spend on') || lower.includes('spent on') || lower.endsWith('?')) {
      const isTotal = lower.includes('total') || lower.includes('everything') || lower.includes('all');
      const category = isTotal ? null : detectCategory(lower);
      const total = category ? (ragContext.spendByCategory[category] || 0) : ragContext.thisMonthTotal;
      replyText = `This month you've spent ₹${Math.round(total)} on ${category || 'all categories'}.`;
      card = { title: category || 'Monthly Total', subtitle: `₹${Math.round(total)} spent this month`, amount: total, category: category || undefined };
    } else if (amountMatch) {
      const amount = parseFloat(amountMatch[1]);
      const d = new Date();
      if (/\byesterday\b/i.test(lower)) d.setDate(d.getDate() - 1);
      const date = d.toISOString().split('T')[0];
      const atMatch = trimmed.match(/\bat\s+([A-Za-z0-9\s&'.-]+?)(?:\s+(?:yesterday|today))?$/i);
      const merchant = atMatch
        ? atMatch[1].trim()
        : trimmed.replace(amountMatch[0], '').replace(/\b(yesterday|today|add|spent|on|for)\b/gi, '').trim() || 'Quick Expense';
      const category = detectCategory(trimmed);

      const { data: created, error: expErr } = await supabase
        .from('expenses')
        .insert({
          user_id: userId,
          amount,
          category,
          merchant,
          date,
          note: 'Added via Ask Budgie',
          client_request_id: clientRequestId ? `exp-${clientRequestId}` : null,
        })
        .select('*')
        .single();

      if (expErr) throw expErr;
      await evaluateBudgetAlert(userId, category, date);
      replyText = `Logged ₹${Math.round(amount)} at ${merchant}.`;
      card = {
        title: `${merchant} · ₹${Math.round(amount)}`,
        subtitle: `${category} · ${date}`,
        amount,
        category,
        actionLabel: 'View Expense',
        expenseId: created.id,
      };
    }
  }

  const { data: replyMessage, error: replyErr } = await supabase
    .from('chat_messages')
    .insert({
      user_id: userId,
      sender: 'assistant',
      text: replyText,
      status: 'delivered',
      card,
    })
    .select('*')
    .single();

  if (replyErr) throw replyErr;
  return res.status(201).json({ userMessage, replyMessage });
});

// Express 5 global error handler
app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(500).json({ error: err.message || 'Internal server error' });
});

app.listen(PORT, () => {
  console.log(`Budgie Express 5 + Supabase backend running on http://localhost:${PORT}`);
});
