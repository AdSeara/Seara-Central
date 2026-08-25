# SEARA CENTRAL — V4 Núcleo Funcional

Aplicação PWA em HTML + CSS + JavaScript modular.

## O que esta versão já faz

- Modo claro como padrão de fábrica.
- Modo escuro preservando o mesmo design.
- Criação de cultos.
- Edição de cultos.
- Criação e reutilização de modelos de liturgia.
- Cópia do modelo para o culto sem alterar o original.
- Inclusão, edição e remoção de oportunidades no planejamento.
- Início do culto.
- Modo Culto com AGORA / PRÓXIMO / DEPOIS.
- Avançar e voltar durante a operação.
- Inserção de oportunidade imprevista durante o culto.
- Validação de hino da Harpa quando o catálogo local já possuir o número.
- Encerramento do culto.
- Histórico operacional do culto encerrado.
- Biblioteca musical sem dados fictícios.
- Catálogo da Harpa sem dados fictícios.
- Cadastro inicial dos grupos/equipes definidos no projeto.
- Exportação/importação dos dados locais.
- PWA instalável.
- Migração SQL inicial preparada para Supabase.

## Importante

O backend Supabase ainda não é conectado nesta versão. O núcleo funcional usa localStorage para permitir teste real do fluxo antes da conexão com o banco.

A próxima integração deverá substituir a camada local pelos services Supabase sem mudar as regras de negócio ou os componentes visuais.

## Publicação

Pode ser publicado como site estático/GitHub Pages.

## Teste principal

1. Criar um modelo.
2. Criar um culto e escolher o modelo.
3. Editar a programação.
4. Salvar.
5. Iniciar.
6. Abrir Modo Culto.
7. Inserir uma oportunidade imprevista.
8. Avançar e voltar.
9. Encerrar.
10. Abrir Histórico.

Nenhum culto, música, pessoa ou hino fictício é criado automaticamente.


## Supabase — V5

O MVP funcional agora está conectado ao projeto Supabase informado pelo responsável.
A chave utilizada no frontend é a **publishable key**, própria para aplicações públicas; não foi utilizada nenhuma secret/service-role key.

Antes de publicar, execute no SQL Editor do Supabase:

`supabase/migrations/001_initial_schema.sql`

`supabase/migrations/002_app_state.sql`

A migração `002_app_state.sql` cria uma ponte temporária de persistência do estado completo do MVP. A modelagem normalizada de cultos, oportunidades, músicas, Harpa e histórico já está preparada em `001_initial_schema.sql` e será ativada/refinada na próxima etapa.


## V6 — ajustes funcionais

- Correção do fluxo de salvamento do culto com confirmação local e tentativa explícita de sincronização com Supabase.
- Novos tipos de oportunidade solicitados pela AD Seara.
- Cada oportunidade pode indicar grupo/ministério, setor responsável, descrição e música solicitada.
- Prazo padrão de 72 horas antes do culto para envio de música/programação.
- Programação específica de grupos por culto.
- Cadastro de novos grupos/equipes pelo Central.
- Migration 003 preparada para a futura integração dos aplicativos independentes dos grupos.
