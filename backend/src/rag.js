import { supabase } from './supabase.js';

const CATEGORY_KEYWORDS = {
  food: ['food', 'coffee', 'starbucks', 'swiggy', 'zomato', 'dinner', 'lunch', 'grocer', 'cafe', 'drink'],
  transport: ['transport', 'uber', 'ola', 'metro', 'cab', 'bus', 'train', 'fuel', 'petrol'],
  shopping: ['shopping', 'amazon', 'flipkart', 'uniqlo', 'zara', 'clothes', 'shoes', 'myntra'],
  bills: ['bill', 'bills', 'rent', 'electric', 'wifi', 'internet', 'airtel', 'jio', 'recharge'],
  entertainment: ['entertainment', 'movie', 'netflix', 'spotify', 'pvr', 'game'],
  health: ['health', 'doctor', 'pharmacy', 'medicine', 'gym', 'cult'],
  education: ['education', 'course', 'udemy', 'book', 'tuition'],
  travel: ['travel', 'flight', 'hotel', 'indigo', 'airbnb', 'trip'],
  other: ['other'],
};

/**
 * Retrieves grounded user financial context from Supabase for RAG:
 * 1. Current & last month totals + per-category spend
 * 2. Budget limits, utilization %, and remaining amounts
 * 3. Query-matched relevant expenses + 12 most recent expenses
 * 4. Recent chat history for conversational continuity
 */
export async function retrieveUserRagContext(userId, userQuery) {
  const now = new Date();
  const currentYm = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  const prevDate = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  const prevYm = `${prevDate.getFullYear()}-${String(prevDate.getMonth() + 1).padStart(2, '0')}`;

  const [expRes, budRes, chatRes] = await Promise.all([
    supabase
      .from('expenses')
      .select('id, amount, category, merchant, date, note, is_recurring, is_anomaly')
      .eq('user_id', userId)
      .order('date', { ascending: false })
      .order('created_at', { ascending: false })
      .limit(120),
    supabase.from('budgets').select('category, limit_amount, warning_threshold').eq('user_id', userId),
    supabase
      .from('chat_messages')
      .select('sender, text, created_at')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(6),
  ]);

  const expenses = expRes.data || [];
  const budgets = budRes.data || [];
  const recentChat = (chatRes.data || []).reverse();

  const thisMonthExpenses = expenses.filter((e) => String(e.date).startsWith(currentYm));
  const lastMonthExpenses = expenses.filter((e) => String(e.date).startsWith(prevYm));

  const thisMonthTotal = thisMonthExpenses.reduce((s, e) => s + Number(e.amount), 0);
  const lastMonthTotal = lastMonthExpenses.reduce((s, e) => s + Number(e.amount), 0);

  const spendByCategory = {};
  for (const e of thisMonthExpenses) {
    spendByCategory[e.category] = (spendByCategory[e.category] || 0) + Number(e.amount);
  }

  const budgetSummary = budgets.map((b) => {
    const spent = spendByCategory[b.category] || 0;
    const limit = Number(b.limit_amount);
    return {
      category: b.category,
      spent: Math.round(spent),
      limit: Math.round(limit),
      remaining: Math.round(limit - spent),
      percentUsed: limit > 0 ? Math.round((spent / limit) * 100) : 0,
      warningThreshold: b.warning_threshold,
    };
  });

  // Score expenses by keyword / category relevance to userQuery
  const tokens = userQuery
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((t) => t.length >= 2);

  const matchedCategories = new Set();
  for (const [cat, kws] of Object.entries(CATEGORY_KEYWORDS)) {
    if (tokens.some((t) => kws.includes(t) || cat === t)) {
      matchedCategories.add(cat);
    }
  }

  const scoredExpenses = expenses
    .map((e) => {
      let score = 0;
      const hay = `${e.merchant} ${e.category} ${e.note || ''} ${e.date}`.toLowerCase();
      for (const t of tokens) {
        if (hay.includes(t)) score += 3;
      }
      if (matchedCategories.has(e.category)) score += 2;
      if (e.is_anomaly) score += 1;
      return { ...e, _score: score };
    })
    .sort((a, b) => b._score - a._score)
    .slice(0, 15)
    .map(({ _score, ...rest }) => rest);

  return {
    today: now.toISOString().split('T')[0],
    currentMonth: currentYm,
    thisMonthTotal: Math.round(thisMonthTotal),
    lastMonthTotal: Math.round(lastMonthTotal),
    spendByCategory,
    budgets: budgetSummary,
    relevantExpenses: scoredExpenses,
    anomaliesThisMonth: thisMonthExpenses.filter((e) => e.is_anomaly),
    recurringExpenses: expenses.filter((e) => e.is_recurring),
    recentChat,
  };
}
