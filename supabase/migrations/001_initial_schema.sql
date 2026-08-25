-- SEARA CENTRAL — estrutura inicial do PostgreSQL/Supabase
-- O MVP atual funciona localmente para testes. Esta migração prepara o backend.

create extension if not exists pgcrypto;

do $$ begin
  create type public.culto_status as enum ('planejamento','preparacao','pronto','em_andamento','encerrado');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.oportunidade_status as enum ('aguardando','em_andamento','concluida','cancelada');
exception when duplicate_object then null; end $$;

create table if not exists public.grupos (
  id uuid primary key default gen_random_uuid(),
  nome text not null unique,
  tipo text not null check (tipo in ('grupo','equipe')),
  ativo boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.modelos_liturgia (
  id uuid primary key default gen_random_uuid(),
  nome text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.modelo_oportunidades (
  id uuid primary key default gen_random_uuid(),
  modelo_id uuid not null references public.modelos_liturgia(id) on delete cascade,
  ordem integer not null,
  titulo text not null,
  tipo text not null,
  numero text,
  created_at timestamptz not null default now()
);

create table if not exists public.cultos (
  id uuid primary key default gen_random_uuid(),
  titulo text not null,
  tipo text not null,
  data_inicio timestamptz not null,
  local text,
  modelo_id uuid references public.modelos_liturgia(id) on delete set null,
  status public.culto_status not null default 'planejamento',
  current_index integer not null default 0,
  started_at timestamptz,
  ended_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.culto_oportunidades (
  id uuid primary key default gen_random_uuid(),
  culto_id uuid not null references public.cultos(id) on delete cascade,
  ordem integer not null,
  titulo text not null,
  tipo text not null,
  numero text,
  status public.oportunidade_status not null default 'aguardando',
  inserida_durante_culto boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.musicas (
  id uuid primary key default gen_random_uuid(),
  nome text not null,
  interprete text,
  tom text,
  letra text,
  youtube text,
  cifra_club text,
  playback_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.harpa_hinos (
  id uuid primary key default gen_random_uuid(),
  numero integer not null unique,
  nome text not null,
  tom text,
  letra text,
  created_at timestamptz not null default now()
);

create table if not exists public.historico_cultos (
  id uuid primary key default gen_random_uuid(),
  culto_id uuid not null,
  titulo text not null,
  tipo text not null,
  data_inicio timestamptz not null,
  data_encerramento timestamptz not null,
  snapshot jsonb not null,
  created_at timestamptz not null default now()
);

insert into public.grupos (nome,tipo) values
('AD Seara Pastor','grupo'),
('AD Seara Mídia','equipe'),
('AD Seara Sonoplastia','equipe'),
('Banda AD Seara','grupo'),
('AD Seara JADS','grupo'),
('AD Seara Kids','grupo'),
('AD Seara UMADESE','grupo'),
('AD Seara Comissão Círculo de Oração','grupo'),
('Grupo de Louvor','grupo')
on conflict (nome) do nothing;

create index if not exists idx_cultos_data_inicio on public.cultos(data_inicio);
create index if not exists idx_cultos_status on public.cultos(status);
create index if not exists idx_culto_ops_culto_ordem on public.culto_oportunidades(culto_id, ordem);
