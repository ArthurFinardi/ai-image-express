-- Migration: Add optional address fields to users

alter table if exists public.users
  add column if not exists address_cep text;

alter table if exists public.users
  add column if not exists address_street text;

alter table if exists public.users
  add column if not exists address_number text;

alter table if exists public.users
  add column if not exists address_complement text;

alter table if exists public.users
  add column if not exists address_district text;

alter table if exists public.users
  add column if not exists address_city text;

alter table if exists public.users
  add column if not exists address_state text;

