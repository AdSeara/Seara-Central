# SEARA CENTRAL V9.1 — Correção do erro de inicialização

Correção pontual da V9: removidas declarações duplicadas de `centralMessages` e `centralMessagesUnsub` em `js/app.js`, que causavam:

`Uncaught SyntaxError: Identifier 'centralMessages' has already been declared`

As declarações oficiais permanecem no topo do módulo. Nenhuma alteração de banco de dados é necessária para esta correção.

Após publicar no GitHub Pages, faça um hard refresh (Ctrl+Shift+R) para garantir que o navegador não esteja usando o `app.js` antigo em cache.
