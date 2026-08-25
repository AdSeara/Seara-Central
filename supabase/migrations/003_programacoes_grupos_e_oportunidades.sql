-- SEARA CENTRAL — programações de grupos, roteamento operacional e envios
-- Não remove nem altera dados existentes.

create table if not exists public.programacoes_grupo (
  id uuid primary key default gen_random_uuid(),
  culto_id uuid not null references public.cultos(id) on delete cascade,
  grupo_id uuid references public.grupos(id) on delete set null,
  prazo_envio timestamptz not null,
  status text not null default 'pendente' check (status in ('pendente','aberto','recebido','encerrado')),
  programacao text,
  enviado_em timestamptz,
  origem text not null default 'central' check (origem in ('central','aplicativo_grupo')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.culto_oportunidade_detalhes (
  oportunidade_id uuid primary key references public.culto_oportunidades(id) on delete cascade,
  grupo_id uuid references public.grupos(id) on delete set null,
  setor_responsavel text,
  descricao text,
  musica_solicitada text,
  envio_musica_status text not null default 'nao_aplicavel' check (envio_musica_status in ('nao_aplicavel','pendente','recebida','aprovada')),
  prazo_envio_musica timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_programacoes_grupo_culto on public.programacoes_grupo(culto_id);
create index if not exists idx_programacoes_grupo_prazo on public.programacoes_grupo(prazo_envio);
create index if not exists idx_op_detalhes_grupo on public.culto_oportunidade_detalhes(grupo_id);
