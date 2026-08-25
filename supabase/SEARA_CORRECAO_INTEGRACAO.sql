-- SEARA: correção do chat + atualização do cache do PostgREST
-- Execute no SQL Editor do mesmo projeto Supabase.

alter table public.seara_mensagens
  add column if not exists reply_to_id uuid null,
  add column if not exists anexo_url text null,
  add column if not exists anexo_nome text null,
  add column if not exists anexo_tipo text null,
  add column if not exists anexo_tamanho bigint null,
  add column if not exists lida boolean not null default false,
  add column if not exists lida_em timestamptz null,
  add column if not exists apagada_em timestamptz null;

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname='seara_mensagens_reply_to_id_fkey'
  ) then
    alter table public.seara_mensagens
      add constraint seara_mensagens_reply_to_id_fkey
      foreign key (reply_to_id) references public.seara_mensagens(id)
      on delete set null;
  end if;
exception when others then
  raise notice 'FK reply_to_id não criada: %',sqlerrm;
end $$;

notify pgrst,'reload schema';

select column_name,data_type
from information_schema.columns
where table_schema='public' and table_name='seara_mensagens'
order by ordinal_position;
