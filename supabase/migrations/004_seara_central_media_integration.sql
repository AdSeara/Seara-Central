-- SEARA CENTRAL V7 — integração definitiva com MÍDIA SEARA
-- Execute depois das migrations 001, 002 e 003 do Central.
-- Projeto: tdfccdytrfremgvnktzt

-- SEARA CENTRAL → MÍDIA SEARA
-- Catálogo visual dos cultos + sincronização operacional.
-- Execute no Supabase SQL Editor do projeto:
-- https://tdfccdytrfremgvnktzt.supabase.co
--
-- Fase atual: integração estrutural/teste.
-- As políticas anon abaixo são abertas para o workspace único de desenvolvimento.
-- Antes da produção, substituir por autenticação + RLS por usuário/equipe.

create extension if not exists pgcrypto;

create table if not exists public.seara_culto_tipos (
  slug text primary key,
  nome text not null,
  logo_path text,
  cor_principal text,
  aliases text[] not null default '{}',
  app_origem text not null default 'seara-central',
  ativo boolean not null default true,
  ordem integer not null default 0,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);

create table if not exists public.seara_cultos (
  id uuid primary key default gen_random_uuid(),
  titulo text not null,
  tipo_slug text references public.seara_culto_tipos(slug),
  data_inicio timestamptz,
  status text not null default 'programado'
    check (status in ('rascunho','programado','em_andamento','encerrado','cancelado')),
  liturgia jsonb not null default '[]'::jsonb,
  observacoes text not null default '',
  logo_path text,
  origem_app text not null default 'seara-central',
  versao bigint not null default 1,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);

create table if not exists public.seara_culto_midias (
  id uuid primary key default gen_random_uuid(),
  culto_id uuid not null references public.seara_cultos(id) on delete cascade,
  titulo text not null,
  tipo_midia text not null default 'imagem'
    check (tipo_midia in ('imagem','video','audio','slide','texto','outro')),
  url text not null default '',
  ordem integer not null default 1,
  ativo boolean not null default true,
  origem_app text not null default 'seara-central',
  observacao text not null default '',
  metadados jsonb not null default '{}'::jsonb,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);

create table if not exists public.seara_culto_eventos (
  id uuid primary key default gen_random_uuid(),
  culto_id uuid not null references public.seara_cultos(id) on delete cascade,
  origem_app text not null,
  destino_app text not null,
  tipo_evento text not null,
  dados jsonb not null default '{}'::jsonb,
  criado_em timestamptz not null default now()
);

create index if not exists idx_seara_cultos_data_inicio
  on public.seara_cultos(data_inicio);

create index if not exists idx_seara_cultos_tipo
  on public.seara_cultos(tipo_slug);

create index if not exists idx_seara_midias_culto_ordem
  on public.seara_culto_midias(culto_id, ordem);

create index if not exists idx_seara_eventos_destino
  on public.seara_culto_eventos(destino_app, criado_em desc);

-- Atualização automática do timestamp.
create or replace function public.seara_touch_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.atualizado_em = now();
  return new;
end;
$$;

drop trigger if exists trg_seara_culto_tipos_touch on public.seara_culto_tipos;
create trigger trg_seara_culto_tipos_touch
before update on public.seara_culto_tipos
for each row execute function public.seara_touch_updated_at();

drop trigger if exists trg_seara_cultos_touch on public.seara_cultos;
create trigger trg_seara_cultos_touch
before update on public.seara_cultos
for each row execute function public.seara_touch_updated_at();

drop trigger if exists trg_seara_culto_midias_touch on public.seara_culto_midias;
create trigger trg_seara_culto_midias_touch
before update on public.seara_culto_midias
for each row execute function public.seara_touch_updated_at();

-- RLS
alter table public.seara_culto_tipos enable row level security;
alter table public.seara_cultos enable row level security;
alter table public.seara_culto_midias enable row level security;
alter table public.seara_culto_eventos enable row level security;

drop policy if exists "seara_culto_tipos_dev_all" on public.seara_culto_tipos;
create policy "seara_culto_tipos_dev_all"
on public.seara_culto_tipos for all
to anon, authenticated
using (true)
with check (true);

drop policy if exists "seara_cultos_dev_all" on public.seara_cultos;
create policy "seara_cultos_dev_all"
on public.seara_cultos for all
to anon, authenticated
using (true)
with check (true);

drop policy if exists "seara_culto_midias_dev_all" on public.seara_culto_midias;
create policy "seara_culto_midias_dev_all"
on public.seara_culto_midias for all
to anon, authenticated
using (true)
with check (true);

drop policy if exists "seara_culto_eventos_dev_all" on public.seara_culto_eventos;
create policy "seara_culto_eventos_dev_all"
on public.seara_culto_eventos for all
to anon, authenticated
using (true)
with check (true);

-- Realtime
do $$
begin
  alter publication supabase_realtime add table public.seara_culto_tipos;
exception
  when duplicate_object then null;
end $$;

do $$
begin
  alter publication supabase_realtime add table public.seara_cultos;
exception
  when duplicate_object then null;
end $$;

do $$
begin
  alter publication supabase_realtime add table public.seara_culto_midias;
exception
  when duplicate_object then null;
end $$;

do $$
begin
  alter publication supabase_realtime add table public.seara_culto_eventos;
exception
  when duplicate_object then null;
end $$;

-- Catálogo oficial inicial.
insert into public.seara_culto_tipos
(slug, nome, logo_path, cor_principal, aliases, app_origem, ativo, ordem)
values
('santa-ceia','Culto de Santa Ceia','./assets/logos-cultos/culto-santa-ceia.png','#8B1E2D',array['santa ceia','ceia'],'seara-central',true,1),
('ensino-biblico','Culto de Ensino Bíblico','./assets/logos-cultos/culto-ensino-biblico.png','#165DCC',array['ensino','ensino bíblico','culto de ensino'],'seara-central',true,2),
('adoracao','Culto de Adoração','./assets/logos-cultos/culto-adoracao.png','#D89B16',array['adoração','culto de adoração'],'seara-central',true,3),
('pai','Culto do P.A.I','./assets/logos-cultos/culto-pai.png','#5B6B3A',array['pai','p.a.i','culto do pai'],'seara-central',true,4),
('umadese','Culto da UMADESE','./assets/logos-cultos/culto-umadese.png','#C28B35',array['umadese','culto da umadese'],'seara-central',true,5),
('circulo-oracao','Círculo de Oração','./assets/logos-cultos/culto-circulo-oracao.png','#9D2935',array['círculo de oração','circulo de oração','oração'],'seara-central',true,6),
('jads','Culto da JADS','./assets/logos-cultos/culto-jads.png','#E05A00',array['jads','culto da jads'],'seara-central',true,7),
('seara-kids','Seara Kids','./assets/logos-cultos/culto-seara-kids.png','#1689E8',array['seara kids','kids','culto kids'],'seara-central',true,8)
on conflict (slug) do update set
  nome=excluded.nome,
  logo_path=excluded.logo_path,
  cor_principal=excluded.cor_principal,
  aliases=excluded.aliases,
  atualizado_em=now();

comment on table public.seara_culto_tipos is
'Catálogo oficial de tipos de culto e suas identidades visuais.';

comment on table public.seara_cultos is
'Cultos publicados pelo Seara Central e consumidos pelos aplicativos operacionais.';

comment on table public.seara_culto_midias is
'Mídias vinculadas a cada culto. Podem ser cadastradas pelo Central ou pela equipe Mídia.';

comment on table public.seara_culto_eventos is
'Barramento de eventos Central → Mídia para sincronização em tempo real.';


-- Permissões explícitas para o cliente web (publishable/anon).
grant select, insert, update, delete on public.seara_culto_tipos to anon, authenticated;
grant select, insert, update, delete on public.seara_cultos to anon, authenticated;
grant select, insert, update, delete on public.seara_culto_midias to anon, authenticated;
grant select, insert, update, delete on public.seara_culto_eventos to anon, authenticated;

-- Realtime precisa enxergar o registro completo do barramento.
alter table public.seara_culto_eventos replica identity full;
alter table public.seara_cultos replica identity full;
alter table public.seara_culto_midias replica identity full;
