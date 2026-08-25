# SEARA CENTRAL — Core Integration 10.2

## Escopo

Esta versão corrige a integração operacional real entre SEARA CENTRAL e MÍDIA SEARA.

- Central planeja.
- Mídia opera.
- `seara_culto_operacao` é a fonte oficial do estado operacional.
- `seara_culto_eventos` é o barramento persistente de eventos.
- Realtime propaga alterações.
- `localStorage`/`seara_app_state` permanecem apenas como compatibilidade/cache do Central.

## Supabase

**Não execute nenhuma migration nova desta entrega.**

A tabela `seara_culto_operacao` e as RPCs `seara_ensure_culto_operacao()` e `seara_set_culto_operacao()` são consideradas já implantadas no projeto Supabase existente.

O frontend utiliza somente a publishable/anon key. Nenhuma `service_role` é usada.

## Arquivos principais

### Central

- `js/seara-central-media-bridge.js` — bridge único da integração Central ↔ Core.
- `js/app.js` — UI existente conectada ao bridge.
- `js/config/supabase.js` — configuração Supabase existente.
- `sw.js` — cache versionado para evitar servir os bridges antigos.

Os antigos `centralMediaService.js` e `operacaoMediaService.js` foram removidos para não manter duas implementações concorrentes da integração.

### Mídia

- `seara-core-bridge.js` — bridge único da operação e eventos.
- `app.js` — UI existente conectada ao bridge.
- `sw.js` — cache versionado incluindo o bridge.

Os SQLs antigos da Mídia que adicionavam `current_index`, `operacao_atual` e `operacao_estado` em `seara_cultos` não fazem parte do deploy desta versão.

## RPC operacional

O caminho primário de alteração é:

`seara_set_culto_operacao()`

com controle por `p_versao_esperada`.

Existe uma proteção de compatibilidade no bridge da Mídia: se o RPC não estiver exposto pelo PostgREST ou estiver com assinatura incompatível, o bridge usa atualização condicional por `culto_id + versao`, mantendo o mesmo optimistic concurrency control. Conflitos não são sobrescritos silenciosamente.

## Deploy GitHub Pages — Central

1. Substitua os arquivos do repositório pelos arquivos desta pasta.
2. Faça commit.
3. Faça push para a branch publicada pelo GitHub Pages.
4. Aguarde o deploy.
5. Abra o site e faça `Ctrl+Shift+R`.
6. Se o navegador continuar exibindo código antigo, abra DevTools → Application → Service Workers → Unregister e recarregue.

## Deploy GitHub Pages — Mídia

1. Substitua o conteúdo do repositório pelo conteúdo de `MIDIA-SEARA-V6`.
2. Faça commit.
3. Faça push para a branch publicada.
4. Aguarde o GitHub Pages.
5. Faça `Ctrl+Shift+R`.
6. Se necessário, remova o Service Worker antigo em DevTools → Application → Service Workers → Unregister.

## Storage

O código suporta anexos e mídias usando o bucket `seara-media`, mas **não cria bucket automaticamente**.

Se o bucket ainda não existir no Supabase, uploads de arquivos continuarão falhando até que o Storage seja configurado. URLs externas continuam funcionando para mídias adicionadas por URL.

## Teste funcional

1. Central: criar um culto.
2. Confirmar que `seara_cultos` recebeu o registro.
3. Confirmar que a Mídia recebeu o culto sem refresh manual.
4. Mídia: clicar `Iniciar culto`.
5. Confirmar `seara_culto_operacao.status = em_andamento`.
6. Confirmar `oportunidade_atual_id` preenchido.
7. Central: abrir acompanhamento e confirmar a etapa atual.
8. Mídia: avançar.
9. Confirmar alteração de `oportunidade_atual_id` e incremento de `versao`.
10. Mídia: voltar.
11. Confirmar propagação para o Central.
12. Mídia: encerrar.
13. Confirmar `status = encerrado`.
14. Confirmar eventos em `seara_culto_eventos`.
15. Adicionar uma mídia em um dos aplicativos e confirmar que aparece no outro.
16. Testar Comunicação nos dois sentidos.
17. Abrir dois dispositivos e testar conflito de versão.

## Divergência conhecida que precisa ser verificada no Supabase

Os ZIPs fornecidos não contêm o SQL exato da migration que criou `seara_culto_operacao` e as duas RPCs. O código foi implementado contra o contrato informado: `culto_id`, `status`, `oportunidade_atual_id`, `versao`, `p_versao_esperada` e as RPCs citadas.

Antes do primeiro teste de operação, confirme no Supabase a assinatura real das RPCs. O bridge exibirá o erro real se houver divergência.
