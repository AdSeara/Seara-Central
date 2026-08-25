# SEARA CENTRAL

Plataforma operacional da Assembleia de Deus Seara.

## Stack atual

- HTML
- CSS
- JavaScript ES Modules
- PWA
- Supabase/PostgreSQL (a conectar na próxima etapa)

## Princípios

- O sistema representa o fluxo real dos cultos.
- Não existem dados fictícios.
- O planejamento é diferente da execução.
- O histórico registra o que realmente aconteceu.
- Os aplicativos dos grupos/equipes serão repositórios independentes.
- A integração entre aplicativos será feita por uma camada de comunicação definida posteriormente.

## Estado desta versão

Fundação visual e estrutural inicial.

Ainda não estão implementados:

- autenticação;
- banco de produção;
- CRUD de cultos;
- modelos de liturgia;
- operação real do culto;
- histórico persistente;
- integrações externas.

## Como testar

Use um servidor HTTP local. Exemplo:

```bash
python -m http.server 8080
```

Depois abra:

http://localhost:8080

Para PWA/service worker, prefira também testar em HTTPS durante publicação.
