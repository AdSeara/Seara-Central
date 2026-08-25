# SEARA CENTRAL V10 — integração estrutural com MÍDIA

## Arquitetura

O SEARA CENTRAL e o MÍDIA SEARA não fazem chamadas diretas entre si. Ambos usam o mesmo projeto Supabase como camada de dados e Realtime.

- SEARA CENTRAL: autoridade administrativa do Pastor.
- MÍDIA SEARA: autoridade operacional do Modo Culto.
- Supabase: banco, Storage e Realtime compartilhados.

## Correções desta versão

1. Removida a dependência de `window.supabase`.
2. O serviço `centralMediaService.js` recebe explicitamente o cliente já criado por `js/config/supabase.js`.
3. Adicionado health check real da tabela `seara_cultos` antes da integração ser considerada conectada.
4. Mantida a sincronização de culto, liturgia, estado operacional e mídias pelo Supabase.
5. Service Worker atualizado para V10 e com estratégia `network-first` para HTML/JS/CSS, evitando que uma versão antiga do PWA esconda correções novas.
6. O cache antigo é removido automaticamente na ativação do novo Service Worker.

## Supabase

Execute a migration:

`supabase/migrations/007_v10_integracao_central_midia.sql`

Ela é idempotente e reforça as estruturas necessárias para o ciclo Central ↔ Mídia.

## Teste mínimo

1. Publicar este repositório no GitHub Pages.
2. Abrir o SEARA CENTRAL e fazer Ctrl+Shift+R.
3. No console não pode aparecer `Supabase JS não carregado`.
4. O rodapé deve indicar `Supabase + Mídia conectados`.
5. Criar um culto.
6. Confirmar no Supabase a linha em `seara_cultos`.
7. Confirmar a linha correspondente em `seara_culto_eventos` com `destino_app = seara-midia`.
8. O aplicativo Mídia, quando atualizado para o mesmo contrato V10, deve escutar `seara_cultos`/`seara_culto_midias`/`seara_culto_eventos` e abrir o culto no Modo Culto.

## Importante

Esta versão do Central não tenta criar outro cliente Supabase nem acessar `window.supabase`. O único cliente é o exportado por `js/config/supabase.js`.
