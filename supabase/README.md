# Supabase — SEARA CENTRAL

Esta pasta receberá as migrations SQL do banco.

## Regra

Nenhuma tabela será apagada ou recriada destrutivamente sem autorização.

O primeiro passo de banco será definir e revisar o modelo de dados antes de executar qualquer migration.

## Segurança

Nunca colocar neste repositório:

- service_role key;
- senha;
- segredo;
- chave privada.

A chave pública/anon ou publishable key, quando utilizada no frontend, não substitui as regras de segurança do banco.
