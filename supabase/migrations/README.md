# Migrations históricas

As migrations 001–007 pertencem ao histórico do projeto.

**Não execute novamente 006 ou 007 como correção da integração atual.** Elas representam a geração anterior que utilizava `current_index`, `operacao_atual` e `operacao_estado` em `seara_cultos`.

A operação atual utiliza a tabela já implantada `seara_culto_operacao` e suas RPCs.

O arquivo `../verification/VERIFY_OPERATION_CONTRACT.sql` é somente leitura e serve para confirmar o contrato realmente implantado no Supabase.
