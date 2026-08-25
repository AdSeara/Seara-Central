-- SOMENTE LEITURA.
-- Use para confirmar o contrato da migration operacional já executada.

SELECT
  table_schema,
  table_name,
  column_name,
  data_type,
  udt_name,
  is_nullable,
  column_default
FROM information_schema.columns
WHERE table_schema='public'
  AND table_name='seara_culto_operacao'
ORDER BY ordinal_position;

SELECT
  n.nspname AS schema_name,
  p.proname AS function_name,
  pg_get_function_identity_arguments(p.oid) AS arguments,
  pg_get_function_result(p.oid) AS return_type
FROM pg_proc p
JOIN pg_namespace n ON n.oid=p.pronamespace
WHERE n.nspname='public'
  AND p.proname IN ('seara_ensure_culto_operacao','seara_set_culto_operacao')
ORDER BY p.proname, arguments;
