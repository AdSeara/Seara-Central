-- SEARA V9 — operação bidirecional Central <-> Mídia + chat operacional

alter table public.seara_cultos add column if not exists current_index integer not null default 0;
alter table public.seara_cultos add column if not exists operacao_app text not null default 'seara-midia';
alter table public.seara_cultos add column if not exists operacao_atual text not null default '';
alter table public.seara_cultos add column if not exists operacao_atualizada_por text not null default '';
alter table public.seara_cultos add column if not exists operacao_atualizada_em timestamptz;
alter table public.seara_cultos add column if not exists operacao_estado jsonb not null default '{}'::jsonb;

alter table public.seara_mensagens add column if not exists reply_to_id uuid references public.seara_mensagens(id) on delete set null;
alter table public.seara_mensagens add column if not exists anexo_url text;
alter table public.seara_mensagens add column if not exists anexo_nome text;
alter table public.seara_mensagens add column if not exists anexo_tipo text;
alter table public.seara_mensagens add column if not exists anexo_tamanho bigint;
alter table public.seara_mensagens add column if not exists editado_em timestamptz;
alter table public.seara_mensagens add column if not exists apagada_em timestamptz;

create index if not exists idx_seara_mensagens_reply on public.seara_mensagens(reply_to_id);

-- Bucket compartilhado para imagens, vídeos, PDFs e arquivos usados na operação.
insert into storage.buckets (id,name,public)
values ('seara-media','seara-media',true)
on conflict (id) do update set public=true;

drop policy if exists "seara_media_public_read" on storage.objects;
create policy "seara_media_public_read" on storage.objects
for select to anon, authenticated using (bucket_id='seara-media');

drop policy if exists "seara_media_dev_insert" on storage.objects;
create policy "seara_media_dev_insert" on storage.objects
for insert to anon, authenticated with check (bucket_id='seara-media');

drop policy if exists "seara_media_dev_update" on storage.objects;
create policy "seara_media_dev_update" on storage.objects
for update to anon, authenticated using (bucket_id='seara-media') with check (bucket_id='seara-media');

drop policy if exists "seara_media_dev_delete" on storage.objects;
create policy "seara_media_dev_delete" on storage.objects
for delete to anon, authenticated using (bucket_id='seara-media');

alter table public.seara_cultos replica identity full;
alter table public.seara_mensagens replica identity full;

comment on column public.seara_cultos.current_index is 'Etapa atual controlada operacionalmente pelo aplicativo Mídia.';
comment on column public.seara_cultos.operacao_estado is 'Estado operacional compartilhado entre Mídia e Central.';
comment on table public.seara_mensagens is 'Chat operacional bidirecional entre SEARA CENTRAL, Mídia e demais aplicativos.';
