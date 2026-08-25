-- SEARA CENTRAL — ponte de persistência do MVP
-- O núcleo funcional atual mantém a mesma estrutura de estado do frontend
-- enquanto a modelagem normalizada é refinada nas próximas etapas.

create table if not exists public.seara_app_state (
  id integer primary key check (id = 1),
  state jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.seara_app_state enable row level security;

drop policy if exists "seara_app_state_select_anon" on public.seara_app_state;
drop policy if exists "seara_app_state_insert_anon" on public.seara_app_state;
drop policy if exists "seara_app_state_update_anon" on public.seara_app_state;

create policy "seara_app_state_select_anon"
on public.seara_app_state for select to anon using (true);

create policy "seara_app_state_insert_anon"
on public.seara_app_state for insert to anon with check (id = 1);

create policy "seara_app_state_update_anon"
on public.seara_app_state for update to anon
using (id = 1) with check (id = 1);

grant select, insert, update on public.seara_app_state to anon;
