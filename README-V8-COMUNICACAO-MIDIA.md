# SEARA CENTRAL V8 — Comunicação + integração Mídia

## O que esta versão corrige

1. Mantém o modo claro como padrão e preserva o modo escuro.
2. Adiciona o módulo **Comunicação** ao SEARA CENTRAL.
3. O Pastor pode iniciar conversas com Mídia, Sonoplastia, Banda AD Seara e ministérios cadastrados.
4. Mensagens são persistidas no Supabase em `seara_mensagens` e usam Realtime.
5. A integração Central → Mídia foi reforçada para não depender somente do barramento de eventos.
6. O aplicativo Mídia passa a escutar diretamente `seara_cultos` (INSERT/UPDATE/DELETE), além de `seara_culto_eventos`.
7. A Mídia também consulta os cultos existentes ao abrir o aplicativo, portanto não precisa estar aberta no momento em que o Pastor cria o culto.
8. O app Mídia tenta recuperar eventos recentes perdidos após uma desconexão.
9. O culto recebido mantém a logo específica cadastrada em `seara_culto_tipos`.

## Supabase

Execute:

- `supabase/migrations/005_seara_mensagens_hierarquia.sql`

A migration é incremental e não remove os dados dos cultos existentes.

## Fluxo atual

`SEARA CENTRAL → seara_cultos → MÍDIA SEARA`

O barramento `seara_culto_eventos` continua ativo como sinal operacional adicional.

## Comunicação

- Pastor → qualquer aplicativo/ministério: permitido.
- Mídia ↔ Pastor: permitido.
- Sonoplastia ↔ Pastor: permitido.
- Demais rotas entre ministérios serão controladas quando os aplicativos independentes forem refinados.
- Música AO VIVO → canal Grupo ↔ Banda será criado na etapa específica de integração da Banda.
