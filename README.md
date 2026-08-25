# Integração Seara Central → Mídia Seara

## O que este pacote implementa

1. Catálogo oficial das identidades visuais dos cultos.
2. Associação automática da logo ao tipo de culto.
3. Tabelas Supabase para cultos, mídias e eventos.
4. Realtime do Supabase para avisar o app Mídia.
5. Permissão estrutural para Central e Mídia trabalharem sobre o mesmo culto.
6. Mídias vinculadas ao culto, sem obrigar a alterar a liturgia oficial.

## Arquivos

- `seara-central-media-bridge.js` — camada de integração do Central.
- `supabase/2026-08-25_seara_central_media.sql` — migração SQL.
- `assets/logos-cultos/` — 8 logos oficiais enviadas pelo usuário.

## Instalação

### 1. Supabase

Abra o SQL Editor do projeto e execute:

`supabase/2026-08-25_seara_central_media.sql`

O SQL cria:

- `seara_culto_tipos`
- `seara_cultos`
- `seara_culto_midias`
- `seara_culto_eventos`

E habilita Realtime.

### 2. Central

Carregue o Supabase JS antes do bridge:

```html
<script src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2"></script>
<script type="module" src="./js/seara-central-media-bridge.js"></script>
```

Ou copie o arquivo para o local equivalente do projeto.

Depois da inicialização:

```js
const bridge = await SearaCentralMediaBridge.init();

const identidade = bridge.getCultoIdentity("JADS");
console.log(identidade.logo);
```

Ao salvar um culto:

```js
await bridge.saveCulto({
  id: culto.id,
  titulo: culto.titulo,
  tipo: culto.tipo,
  data_inicio: culto.data_inicio,
  liturgia: culto.liturgia,
  observacoes: culto.observacoes
});
```

Para adicionar mídia:

```js
await bridge.addMedia(cultoId, {
  titulo: "Abertura",
  tipo_midia: "imagem",
  url: "/assets/midias/abertura.png",
  ordem: 1,
  observacao: "Exibir antes do início do culto."
});
```

## Mídia

O aplicativo Mídia deve usar o mesmo Supabase e escutar:

`seara_culto_eventos`

com destino:

`seara-midia`

Isso permitirá que o Modo Culto receba:

- novo culto;
- alteração da liturgia;
- nova mídia;
- remoção/desativação de mídia;
- alterações futuras sem destruir a programação oficial.

## Importante

A política SQL desta fase está aberta para `anon` e `authenticated` porque estamos estruturando e testando o ecossistema com um workspace único.

Antes de colocar em produção, vamos substituir por:

- autenticação;
- perfis;
- RLS por função;
- permissões Central/Mídia/Sonoplastia/Banda;
- auditoria de alterações.

Não coloque uma `service_role key` no navegador. O arquivo usa somente a chave publicável fornecida para o projeto.
