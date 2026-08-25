# SEARA CENTRAL V9 — Central ↔ Mídia

## Regra operacional
- O SEARA CENTRAL cria, agenda e prepara o culto.
- O MÍDIA SEARA inicia o culto e controla AGORA / PRÓXIMO / DEPOIS.
- O estado operacional é salvo em `seara_cultos`.
- Alterações feitas pela Mídia chegam ao Central em Realtime.
- Mídias compartilhadas ficam em `seara_culto_midias` e são visíveis nos dois aplicativos.
- O Central pode enviar mídia durante o culto; a Mídia recebe imediatamente.
- A Mídia pode enviar mídia durante o culto; o Central recebe imediatamente.

## Comunicação
O módulo Comunicação foi redesenhado como chat operacional:
- conversa bidirecional;
- mensagens em tempo real;
- respostas a mensagens;
- anexos por arquivo;
- emojis;
- confirmação de leitura;
- apagar mensagem própria;
- vínculo opcional ao culto;
- lista de conversas para Mídia, Sonoplastia e ministérios.

## Supabase
Execute `006_operacao_bidirecional_whatsapp.sql` depois das migrations anteriores.
A migration também cria o bucket público de desenvolvimento `seara-media` para os anexos.

## Fluxo de teste
1. Central: crie e salve um culto com oportunidades.
2. Mídia: abra o aplicativo e confirme que o culto aparece como `CULTO RECEBIDO`.
3. Mídia: clique `Iniciar culto`.
4. Mídia: avance para a próxima etapa.
5. Central: abra `Acompanhar Mídia` e confirme que `AGORA` mudou.
6. Central: envie uma mídia para o culto.
7. Mídia: confirme que a mídia apareceu em `Mídias compartilhadas`.
8. Mídia: envie uma mídia ou uma mensagem.
9. Central: confirme o recebimento em tempo real.
