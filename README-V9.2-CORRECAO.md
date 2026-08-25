# SEARA CENTRAL V9.2 — Correção da integração Supabase → Mídia

Correção aplicada após o console informar:
`Supabase JS não carregado. Carregue @supabase/supabase-js antes deste módulo.`

## Causa
O `app.js` inicializava `SearaCentralMediaBridge` sem fornecer o cliente Supabase, enquanto o restante da aplicação já utilizava o cliente ES Module de `js/config/supabase.js`.

## Correção
O `app.js` agora importa o cliente `supabase` de `js/config/supabase.js` e executa:
`SearaCentralMediaBridge.init(supabase)`.

Isso elimina a dependência incorreta de `window.supabase` e faz a ponte Central → Mídia usar o mesmo cliente Supabase da aplicação.
