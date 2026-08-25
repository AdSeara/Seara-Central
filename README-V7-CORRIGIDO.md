# SEARA CENTRAL — V7 corrigido

## Correção principal

O botão **Salvar culto** agora grava em três camadas, sem bloquear o usuário:

1. armazenamento local do Central;
2. `seara_app_state` do Supabase;
3. camada normalizada `seara_cultos`, com publicação de evento para `seara-midia`.

Se a camada Mídia estiver temporariamente indisponível, o culto continua salvo no Central e a tela informa a falha de integração.

## Integração visual

As oito logos ficam em `assets/logos-cultos/` e são associadas automaticamente ao tipo do culto. O catálogo é registrado em `seara_culto_tipos`.

## Supabase

Execute:

`supabase/migrations/004_seara_central_media_integration.sql`

Essa migration cria/atualiza:
- `seara_culto_tipos`
- `seara_cultos`
- `seara_culto_midias`
- `seara_culto_eventos`
- RLS/políticas de desenvolvimento
- Realtime

As migrations 001–003 do V6 continuam necessárias para o armazenamento existente do Central.

## Publicação

Envie todo o conteúdo desta pasta para o repositório `Seara-Central`.

Depois da publicação, faça um hard refresh (`Ctrl+Shift+R`). O Service Worker foi versionado para impedir que o navegador mantenha o `app.js` antigo em cache.

## Diagnóstico

O aviso `apple-mobile-web-app-capable is deprecated` foi removido/substituído por `mobile-web-app-capable`; ele não era a causa do problema de salvamento.
