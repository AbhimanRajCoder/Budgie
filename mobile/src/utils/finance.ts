import { CATEGORY_MAP, CATEGORIES } from '../data/mockData';
import { Budget, BudgetHealth, CategoryId, Expense } from '../types';

export function formatCurrency(amount: number, symbol = '₹'): string {
  const rounded = Math.round(amount);
  return `${symbol}${rounded.toLocaleString('en-IN')}`;
}

export function getCurrentMonthExpenses(expenses: Expense[]): Expense[] {
  const now = new Date();
  const ym = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  return expenses.filter((e) => e.date.startsWith(ym));
}

export function getMonthlyTotal(expenses: Expense[]): number {
  return getCurrentMonthExpenses(expenses).reduce((sum, e) => sum + e.amount, 0);
}

export function getMonthEndForecast(expenses: Expense[]): number {
  const now = new Date();
  const dayOfMonth = Math.max(now.getDate(), 1);
  const daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
  const spentSoFar = getMonthlyTotal(expenses);
  return Math.round((spentSoFar / dayOfMonth) * daysInMonth);
}

export function getCategorySpend(expenses: Expense[], category: CategoryId): number {
  return getCurrentMonthExpenses(expenses)
    .filter((e) => e.category === category)
    .reduce((sum, e) => sum + e.amount, 0);
}

export function getBudgetHealth(spent: number, budget: Budget): BudgetHealth {
  if (budget.limit <= 0) return 'on_track';
  const pct = (spent / budget.limit) * 100;
  if (pct >= 100) return 'over_budget';
  if (pct >= budget.warningThreshold) return 'close_to_limit';
  return 'on_track';
}

export function getAnomalies(expenses: Expense[]): Expense[] {
  const byCategory: Record<string, number[]> = {};
  for (const e of expenses) {
    if (!byCategory[e.category]) byCategory[e.category] = [];
    byCategory[e.category].push(e.amount);
  }
  return expenses.filter((e) => {
    if (e.isAnomaly) return true;
    const list = byCategory[e.category] || [];
    if (list.length < 2) return false;
    const avg = list.reduce((a, b) => a + b, 0) / list.length;
    return e.amount > avg * 2.2 && e.amount > 1000;
  });
}

export function getRecurringExpenses(expenses: Expense[]): Expense[] {
  return expenses.filter((e) => e.isRecurring);
}

export function detectCategoryFromText(text: string): CategoryId {
  const lower = text.toLowerCase();
  if (/coffee|starbucks|food|lunch|dinner|breakfast|swiggy|zomato|grocer|cafe|snack|pizza|burger/.test(lower)) {
    return 'food';
  }
  if (/uber|ola|metro|bus|train|auto|cab|fuel|petrol|transport|commute/.test(lower)) {
    return 'transport';
  }
  if (/shop|amazon|flipkart|uniqlo|zara|clothes|shoes|mall|myntra/.test(lower)) {
    return 'shopping';
  }
  if (/bill|rent|electric|internet|wifi|airtel|jio|recharge|water|gas/.test(lower)) {
    return 'bills';
  }
  if (/movie|netflix|spotify|pvr|game|concert|entertainment/.test(lower)) {
    return 'entertainment';
  }
  if (/doctor|pharmacy|medicine|gym|cult|health|hospital|clinic/.test(lower)) {
    return 'health';
  }
  if (/course|udemy|book|tuition|school|college|education/.test(lower)) {
    return 'education';
  }
  if (/flight|hotel|indigo|airbnb|trip|travel|vacation/.test(lower)) {
    return 'travel';
  }
  for (const cat of CATEGORIES) {
    if (lower.includes(cat.id) || lower.includes(cat.label.toLowerCase())) {
      return cat.id;
    }
  }
  return 'other';
}

export interface ParsedAssistantIntent {
  kind: 'add_expense' | 'query_spend' | 'set_budget' | 'unknown';
  amount?: number;
  merchant?: string;
  category?: CategoryId;
  date?: string;
  note?: string;
}

export function parseAssistantInput(raw: string): ParsedAssistantIntent {
  const text = raw.trim();
  const lower = text.toLowerCase();

  // 1. Command: "Set food budget 6000"
  const budgetMatch = lower.match(/set\s+([a-z\s&]+?)\s+budget\s+(?:to\s+)?₹?(\d+(?:\.\d+)?)/i);
  if (budgetMatch) {
    const category = detectCategoryFromText(budgetMatch[1]);
    return {
      kind: 'set_budget',
      category,
      amount: parseFloat(budgetMatch[2]),
    };
  }

  // 2. Question: "How much did I spend on food this month?"
  if (lower.startsWith('how much') || lower.includes('spend on') || lower.includes('spent on') || lower.endsWith('?')) {
    const category = lower.includes('total') || lower.includes('everything') || lower.includes('all')
      ? undefined
      : detectCategoryFromText(lower);
    return {
      kind: 'query_spend',
      category,
    };
  }

  // 3. Quick add: "coffee 120 at Starbucks", "uber 340 yesterday"
  const amountMatch = text.match(/₹?\s*(\d+(?:\.\d+)?)/);
  if (amountMatch) {
    const amount = parseFloat(amountMatch[1]);
    const isYesterday = /\byesterday\b/i.test(lower);
    const d = new Date();
    if (isYesterday) d.setDate(d.getDate() - 1);
    const date = d.toISOString().split('T')[0];

    const atMatch = text.match(/\bat\s+([A-Za-z0-9\s&'.-]+?)(?:\s+(?:yesterday|today))?$/i);
    let merchant = atMatch ? atMatch[1].trim() : '';
    if (!merchant) {
      const cleaned = text
        .replace(amountMatch[0], '')
        .replace(/\b(yesterday|today|add|spent|on|for)\b/gi, '')
        .trim();
      merchant = cleaned ? cleaned.charAt(0).toUpperCase() + cleaned.slice(1) : 'Quick Expense';
    }

    const category = detectCategoryFromText(text);
    return {
      kind: 'add_expense',
      amount,
      merchant,
      category,
      date,
      note: `Added via Ask Budgie (${CATEGORY_MAP[category].label})`,
    };
  }

  return { kind: 'unknown' };
}
