import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.join(__dirname, '..', 'data');
const DB_PATH = path.join(DATA_DIR, 'db.json');
export const UPLOADS_DIR = path.join(__dirname, '..', 'uploads');

fs.mkdirSync(DATA_DIR, { recursive: true });
fs.mkdirSync(UPLOADS_DIR, { recursive: true });

const INITIAL_DB = {
  users: [],
  expensesByUser: {},
  budgetsByUser: {},
  alertsByUser: {},
};

export function readDb() {
  if (!fs.existsSync(DB_PATH)) {
    fs.writeFileSync(DB_PATH, JSON.stringify(INITIAL_DB, null, 2));
    return structuredClone(INITIAL_DB);
  }
  try {
    return JSON.parse(fs.readFileSync(DB_PATH, 'utf8'));
  } catch {
    return structuredClone(INITIAL_DB);
  }
}

export function writeDb(db) {
  fs.writeFileSync(DB_PATH, JSON.stringify(db, null, 2));
}

export const DEFAULT_BUDGETS = [
  { category: 'food', limit: 6000, warningThreshold: 80 },
  { category: 'transport', limit: 3000, warningThreshold: 80 },
  { category: 'shopping', limit: 5000, warningThreshold: 80 },
  { category: 'bills', limit: 4500, warningThreshold: 80 },
  { category: 'entertainment', limit: 2000, warningThreshold: 80 },
  { category: 'health', limit: 2500, warningThreshold: 80 },
  { category: 'education', limit: 3000, warningThreshold: 80 },
  { category: 'travel', limit: 4000, warningThreshold: 80 },
  { category: 'other', limit: 1500, warningThreshold: 80 },
];
