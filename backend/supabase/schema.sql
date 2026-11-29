-- Budgie Supabase PostgreSQL Schema
-- Run this in your Supabase SQL Editor

create extension if not exists "pgcrypto";

create table if not exists public.users (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  email text not null unique,
  password_hash text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.expenses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  amount numeric(12, 2) not null check (amount > 0),
  category text not null,
  merchant text not null,
  date date not null,
  note text,
  receipt_url text,
  receipt_status text not null default 'none',
  is_recurring boolean not null default false,
  is_anomaly boolean not null default false,
  client_request_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, client_request_id)
);

create index if not exists idx_expenses_user_date on public.expenses (user_id, date desc);

create table if not exists public.budgets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  category text not null,
  limit_amount numeric(12, 2) not null default 0 check (limit_amount >= 0),
  warning_threshold integer not null default 80 check (warning_threshold between 1 and 100),
  updated_at timestamptz not null default now(),
  unique (user_id, category)
);

create table if not exists public.alerts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  title text not null,
  body text not null,
  category text,
  type text not null,
  month_key text not null,
  read boolean not null default false,
  created_at timestamptz not null default now(),
  unique (user_id, month_key, category, type)
);

create index if not exists idx_alerts_user_created on public.alerts (user_id, created_at desc);

create table if not exists public.chat_messages (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  sender text not null check (sender in ('user', 'assistant')),
  text text not null,
  status text not null default 'delivered',
  card jsonb,
  client_request_id text,
  created_at timestamptz not null default now(),
  unique (user_id, client_request_id)
);

-- Storage bucket for receipt photos
insert into storage.buckets (id, name, public)
values ('receipts', 'receipts', true)
on conflict (id) do nothing;
