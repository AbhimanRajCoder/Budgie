import 'dotenv/config';
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseKey) {
  throw new Error(
    'Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in backend/.env. Copy .env.example to .env and fill in your Supabase credentials.',
  );
}

export const supabase = createClient(supabaseUrl, supabaseKey, {
  auth: { persistSession: false, autoRefreshToken: false },
});

export const RECEIPTS_BUCKET = 'receipts';

export const DEFAULT_BUDGET_CATEGORIES = [
  { category: 'food', limit_amount: 6000, warning_threshold: 80 },
  { category: 'transport', limit_amount: 3000, warning_threshold: 80 },
  { category: 'shopping', limit_amount: 5000, warning_threshold: 80 },
  { category: 'bills', limit_amount: 4500, warning_threshold: 80 },
  { category: 'entertainment', limit_amount: 2000, warning_threshold: 80 },
  { category: 'health', limit_amount: 2500, warning_threshold: 80 },
  { category: 'education', limit_amount: 3000, warning_threshold: 80 },
  { category: 'travel', limit_amount: 4000, warning_threshold: 80 },
  { category: 'other', limit_amount: 1500, warning_threshold: 80 },
];
