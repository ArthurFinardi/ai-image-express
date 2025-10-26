-- Migration: Add optional profile fields to users
-- Safe to run multiple times (IF NOT EXISTS)

alter table if exists public.users
  add column if not exists cpf text;

alter table if exists public.users
  add column if not exists birth_date date;

alter table if exists public.users
  add column if not exists nationality text;

alter table if exists public.users
  add column if not exists birth_city text;

-- Optional: basic indexes for lookups (id already indexed). Adjust as needed.
-- create index if not exists users_cpf_idx on public.users (cpf);

