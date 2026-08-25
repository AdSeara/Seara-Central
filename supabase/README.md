# Supabase — SEARA Core

Esta entrega de frontend não cria nem altera a estrutura operacional do Supabase.

A tabela `seara_culto_operacao` e as RPCs `seara_ensure_culto_operacao()` e `seara_set_culto_operacao()` são consideradas já implantadas no projeto existente.

Antes do primeiro teste operacional, pode-se executar o arquivo `verification/VERIFY_OPERATION_CONTRACT.sql`. Ele é somente leitura e confirma as colunas da tabela e a assinatura real das RPCs.

Não executar novamente migrations antigas que adicionam `current_index`, `operacao_atual` ou `operacao_estado` em `seara_cultos` como mecanismo operacional.
