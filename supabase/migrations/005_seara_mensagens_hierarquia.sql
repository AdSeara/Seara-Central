-- SEARA ECOSYSTEM — comunicação hierárquica e canais operacionais
-- Desenvolvimento: workspace único sem autenticação.
-- Em produção, substituir políticas abertas por autenticação + RLS por usuário/equipe.

create extension if not exists pgcrypto;

create table if not exists public.seara_mensagens (
  id uuid primary key default gen_random_uuid(),
  origem_app text not null,
  destino_app text not null,
  remetente_tipo text not null default 'equipe',
  remetente_nome text not null default '',
  assunto text not null default '',
  mensagem text not null,
  tipo text not null default 'administrativa'
    check (tipo in ('administrativa','operacional','culto','urgente','musica')),
  culto_id uuid references public.seara_cultos(id) on delete set null,
  oportunidade_id text,
  lida boolean not null default false,
  lida_em timestamptz,
  criado_em timestamptz not null default now()
);

create index if not exists idx_seara_mensagens_destino on public.seara_mensagens(destino_app, criado_em desc);
create index if not exists idx_seara_mensagens_origem on public.seara_mensagens(origem_app, criado_em desc);
create index if not exists idx_seara_mensagens_culto on public.seara_mensagens(culto_id, criado_em desc);

alter table public.seara_mensagens enable row level security;

drop policy if exists "seara_mensagens_dev_all" on public.seara_mensagens;
create policy "seara_mensagens_dev_all"
on public.seara_mensagens for all
to anon, authenticated
using (true)
with check (true);

-- Realtime: permite que Central, Mídia e demais aplicativos recebam mensagens sem refresh.
do $$
begin
  alter publication supabase_realtime add table public.seara_mensagens;
exception
  when duplicate_object then null;
end $$;

comment on table public.seara_mensagens is
'Canal de comunicação entre Pastor/SEARA CENTRAL, Mídia, Sonoplastia e ministérios. A autorização de rotas será refinada com autenticação e RLS.';
