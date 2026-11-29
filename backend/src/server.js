import express from 'express';
import cors from 'cors';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import multer from 'multer';
import path from 'node:path';
import { DEFAULT_BUDGETS, readDb, UPLOADS_DIR, writeDb } from './store.js';

const PORT = process.env.PORT || 4000;
const JWT_SECRET = process.env.JWT_SECRET || 'budgie-dev-secret-change-in-prod';

const app = express();
app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use('/uploads', express.static(UPLOADS_DIR));

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, UPLOADS_DIR),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname || '.jpg') || '.jpg';
    cb(null, `receipt-${Date.now()}-${Math.random().toString(36).slice(2, 7)}${ext}`);
  },
});
const upload = multer({ storage });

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

function authMiddleware(req, res, next) {
  const authHeader = req.headers.authorization || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : null;
  if (!token) {
    return res.status(401).json({ error: 'Session missing or expired. Please log in again.' });
  }
  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.user = decoded;
    return next();
  } catch {
    return res.status(401).json({ error: 'Session expired. Please log in again.' });
  }
}

app.get('/health', (_req, res) => {
  res.json({ ok: true, service: 'budgie-express-5' });
});

// Auth routes
app.post('/api/auth/signup', async (req, res) => {
  const { name, email, password } = req.body || {};
  if (!name?.trim() || !email?.includes('@') || !password || password.length < 6) {
    return res.status(400).json({ error: 'Provide a valid name, email, and 6+ character password.' });
  }

  const db = readDb();
  const normalizedEmail = email.trim().toLowerCase();
  if (db.users.some((u) => u.email === normalizedEmail)) {
    return res.status(409).json({ error: 'An account with this email already exists.' });
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const user = { id: `user-${Date.now()}`, name: name.trim(), email: normalizedEmail, passwordHash };
  db.users.push(user);
  db.expensesByUser[user.id] = [];
  db.budgetsByUser[user.id] = structuredClone(DEFAULT_BUDGETS);
  db.alertsByUser[user.id] = [];
  writeDb(db);

  const token = jwt.sign({ id: user.id, email: user.email, name: user.name }, JWT_SECRET, { expiresIn: '7d' });
  return res.status(201).json({ token, user: { id: user.id, name: user.name, email: user.email } });
});

app.post('/api/auth/login', async (req, res) => {
  const { email, password } = req.body || {};
  if (!email?.includes('@') || !password) {
    return res.status(400).json({ error: 'Email and password are required.' });
  }

  const db = readDb();
  const normalizedEmail = email.trim().toLowerCase();
  const user = db.users.find((u) => u.email === normalizedEmail);
  if (!user) {
    return res.status(401).json({ error: 'Incorrect email or password.' });
  }

  const valid = await bcrypt.compare(password, user.passwordHash);
  if (!valid) {
    return res.status(401).json({ error: 'Incorrect email or password.' });
  }

  const token = jwt.sign({ id: user.id, email: user.email, name: user.name }, JWT_SECRET, { expiresIn: '7d' });
  return res.json({ token, user: { id: user.id, name: user.name, email: user.email } });
});

// Live SSE stream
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

// Expenses
app.get('/api/expenses', authMiddleware, (req, res) => {
  const db = readDb();
  const list = db.expensesByUser[req.user.id] || [];
  return res.json({ expenses: list });
});

app.post('/api/expenses', authMiddleware, (req, res) => {
  const { amount, category, merchant, date, note, receiptUri, clientRequestId } = req.body || {};
  if (typeof amount !== 'number' || amount <= 0 || !merchant?.trim() || !category) {
    return res.status(400).json({ error: 'Invalid expense: positive amount, category, and merchant are required.' });
  }

  const db = readDb();
  const userId = req.user.id;
  if (!db.expensesByUser[userId]) db.expensesByUser[userId] = [];

  // Idempotency check prevents duplicate records on retry
  if (clientRequestId) {
    const existing = db.expensesByUser[userId].find((e) => e.clientRequestId === clientRequestId);
    if (existing) {
      return res.json({ expense: existing, deduplicated: true });
    }
  }

  const now = new Date().toISOString();
  const expense = {
    id: `exp-${Date.now()}`,
    amount,
    category,
    merchant: merchant.trim(),
    date: date || now.split('T')[0],
    note: note || undefined,
    receiptUri: receiptUri || undefined,
    receiptStatus: receiptUri ? 'saved' : 'none',
    syncStatus: 'synced',
    clientRequestId,
    createdAt: now,
    updatedAt: now,
  };

  db.expensesByUser[userId].unshift(expense);

  // Check budget threshold and emit live alert
  const budgets = db.budgetsByUser[userId] || DEFAULT_BUDGETS;
  const budget = budgets.find((b) => b.category === category);
  if (budget && budget.limit > 0) {
    const ym = expense.date.slice(0, 7);
    const catSpent = db.expensesByUser[userId]
      .filter((e) => e.category === category && e.date.startsWith(ym))
      .reduce((sum, e) => sum + e.amount, 0);
    const pct = (catSpent / budget.limit) * 100;
    if (pct >= budget.warningThreshold) {
      const alertType = pct >= 100 ? 'budget_exceeded' : 'budget_warning';
      const alert = {
        id: `alert-${Date.now()}`,
        title: pct >= 100 ? `${category} budget exceeded` : `${category} budget at ${budget.warningThreshold}%+`,
        body: `Spent ${Math.round(catSpent)} of ${budget.limit}.`,
        category,
        type: alertType,
        createdAt: now,
        read: false,
      };
      if (!db.alertsByUser[userId]) db.alertsByUser[userId] = [];
      db.alertsByUser[userId].push(alert);
      broadcastToUser(userId, 'alert', alert);
    }
  }

  writeDb(db);
  broadcastToUser(userId, 'expense_created', expense);
  return res.status(201).json({ expense });
});

app.put('/api/expenses/:id', authMiddleware, (req, res) => {
  const { id } = req.params;
  const { amount, category, merchant, date, note, receiptUri } = req.body || {};
  if (typeof amount !== 'number' || amount <= 0 || !merchant?.trim() || !category) {
    return res.status(400).json({ error: 'Invalid expense update payload.' });
  }

  const db = readDb();
  const list = db.expensesByUser[req.user.id] || [];
  const idx = list.findIndex((e) => e.id === id);
  if (idx === -1) return res.status(404).json({ error: 'Expense not found.' });

  const updated = {
    ...list[idx],
    amount,
    category,
    merchant: merchant.trim(),
    date: date || list[idx].date,
    note,
    receiptUri,
    receiptStatus: receiptUri ? 'saved' : 'none',
    syncStatus: 'synced',
    updatedAt: new Date().toISOString(),
  };
  list[idx] = updated;
  writeDb(db);
  return res.json({ expense: updated });
});

app.delete('/api/expenses/:id', authMiddleware, (req, res) => {
  const { id } = req.params;
  const db = readDb();
  const list = db.expensesByUser[req.user.id] || [];
  db.expensesByUser[req.user.id] = list.filter((e) => e.id !== id);
  writeDb(db);
  return res.json({ ok: true });
});

// Receipt upload
app.post('/api/receipts', authMiddleware, upload.single('receipt'), (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: 'No receipt file provided.' });
  }
  const url = `${req.protocol}://${req.get('host')}/uploads/${req.file.filename}`;
  return res.status(201).json({ url });
});

// Budgets
app.get('/api/budgets', authMiddleware, (req, res) => {
  const db = readDb();
  const budgets = db.budgetsByUser[req.user.id] || DEFAULT_BUDGETS;
  return res.json({ budgets });
});

app.put('/api/budgets', authMiddleware, (req, res) => {
  const { budgets } = req.body || {};
  if (!Array.isArray(budgets)) {
    return res.status(400).json({ error: 'budgets array is required.' });
  }
  const db = readDb();
  db.budgetsByUser[req.user.id] = budgets;
  writeDb(db);
  return res.json({ budgets });
});

// Missed alerts catch-up
app.get('/api/alerts/missed', authMiddleware, (req, res) => {
  const since = req.query.since ? new Date(String(req.query.since)).getTime() : 0;
  const db = readDb();
  const list = (db.alertsByUser[req.user.id] || []).filter(
    (a) => new Date(a.createdAt).getTime() > since,
  );
  return res.json({ alerts: list });
});

// Express 5 error handler
app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(500).json({ error: 'Internal server error' });
});

app.listen(PORT, () => {
  console.log(`Budgie Express 5 backend running on http://localhost:${PORT}`);
});
