-- SEARA V10 — contrato estrutural Central <-> Mídia
-- Idempotente. Execute depois das migrations 001..006 no mesmo projeto Supabase.

create extension if not exists pgcrypto;

-- Estado operacional compartilhado do culto.
alter table public.seara_cultos add column if not exists current_index integer not null default 0;
alter table public.seara_cultos add column if not exists operacao_app text not null default 'seara-midia';
alter table public.seara_cultos add column if not exists operacao_atual text not null default '';
alter table public.seara_cultos add column if not exists operacao_atualizada_por text not null default '';
alter table public.seara_cultos add column if not exists operacao_atualizada_em timestamptz;
alter table public.seara_cultos add column if not exists operacao_estado jsonb not null default '{}'::jsonb;

-- Índices usados pela leitura do aplicativo Mídia.
create index if not exists idx_seara_cultos_operacao on public.seara_cultos(status, data_inicio);
create index if not exists idx_seara_eventos_culto on public.seara_culto_eventos(culto_id, criado_em desc);
create index if not exists idx_seara_eventos_destino_tipo on public.seara_culto_eventos(destino_app, tipo_evento, criado_em desc);
create index if not exists idx_seara_midias_culto_ativo on public.seara_culto_midias(culto_id, ativo, ordem);

-- O barramento precisa enviar o registro completo no Realtime.
alter table public.seara_cultos replica identity full;
alter table public.seara_culto_midias replica identity full;
alter table public.seara_culto_eventos replica identity full;

-- Realtime: todos os aplicativos leem as mesmas tabelas.
do $$
begin
  alter publication supabase_realtime add table public.seara_cultos;
exception when duplicate_object then null;
end $$;

do $$
begin
  alter publication supabase_realtime add table public.seara_culto_midias;
exception when duplicate_object then null;
end $$;

do $$
begin
  alter publication supabase_realtime add table public.seara_culto_eventos;
exception when duplicate_object then null;
end $$;

-- Permissões do ambiente atual de desenvolvimento.
grant select, insert, update, delete on public.seara_cultos to anon, authenticated;
grant select, insert, update, delete on public.seara_culto_midias to anon, authenticated;
grant select, insert, update, delete on public.seara_culto_eventos to anon, authenticated;

-- Contrato semântico.
comment on table public.seara_cultos is 'Fonte compartilhada dos cultos. Central administra; Mídia opera o culto.';
comment on column public.seara_cultos.current_index is 'Índice da oportunidade atualmente operada pela Mídia.';
comment on column public.seara_cultos.operacao_estado is 'Estado operacional compartilhado em JSON entre Central e Mídia.';
comment on table public.seara_culto_midias is 'Fila/biblioteca de mídias do culto, visível para Central e Mídia.';
comment on table public.seara_culto_eventos is 'Barramento de eventos compartilhado entre os aplicativos Seara.';
