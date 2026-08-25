/**
 * SEARA CENTRAL → MÍDIA SEARA
 * Integração de identidade visual e sincronização operacional dos cultos.
 *
 * Uso:
 *   const bridge = await SearaCentralMediaBridge.init(window.supabaseClient);
 *   const identidade = bridge.getCultoIdentity("JADS");
 *
 * Este módulo não substitui a interface existente do Central.
 * Ele fornece a camada de dados para o Central publicar cultos/mídias
 * e para o app Mídia receber as alterações em tempo real.
 */

const SEARA_MEDIA_CONFIG = {
  appId: "seara-central",
  targetAppId: "seara-midia",
  supabaseUrl: "https://tdfccdytrfremgvnktzt.supabase.co",
  supabasePublishableKey: "sb_publishable_XHOBAgVWduUqZFKA-vQB5Q_93P4rkh2"
};

const SEARA_CULTO_IDENTITIES = [
  {
    slug: "santa-ceia",
    nome: "Culto de Santa Ceia",
    aliases: ["santa ceia", "ceia", "culto de santa ceia"],
    logo: "./assets/logos-cultos/culto-santa-ceia.png",
    cor: "#8B1E2D"
  },
  {
    slug: "ensino-biblico",
    nome: "Culto de Ensino Bíblico",
    aliases: ["ensino", "ensino bíblico", "culto de ensino", "culto de ensino bíblico"],
    logo: "./assets/logos-cultos/culto-ensino-biblico.png",
    cor: "#165DCC"
  },
  {
    slug: "adoracao",
    nome: "Culto de Adoração",
    aliases: ["adoração", "culto de adoração"],
    logo: "./assets/logos-cultos/culto-adoracao.png",
    cor: "#D89B16"
  },
  {
    slug: "pai",
    nome: "Culto do P.A.I",
    aliases: ["pai", "p.a.i", "culto do pai", "culto do p.a.i", "culto do PAI"],
    logo: "./assets/logos-cultos/culto-pai.png",
    cor: "#5B6B3A"
  },
  {
    slug: "umadese",
    nome: "Culto da UMADESE",
    aliases: ["umadese", "culto da umadese", "culto da UMADESE"],
    logo: "./assets/logos-cultos/culto-umadese.png",
    cor: "#C28B35"
  },
  {
    slug: "circulo-oracao",
    nome: "Círculo de Oração",
    aliases: ["círculo de oração", "circulo de oração", "oração", "culto de círculo de oração"],
    logo: "./assets/logos-cultos/culto-circulo-oracao.png",
    cor: "#9D2935"
  },
  {
    slug: "jads",
    nome: "Culto da JADS",
    aliases: ["jads", "culto da jads", "culto da JADS", "oração da JADS"],
    logo: "./assets/logos-cultos/culto-jads.png",
    cor: "#E05A00"
  },
  {
    slug: "seara-kids",
    nome: "Seara Kids",
    aliases: ["seara kids", "kids", "culto kids", "culto seara kids"],
    logo: "./assets/logos-cultos/culto-seara-kids.png",
    cor: "#1689E8"
  }
];

function normalizeSearaText(value) {
  return String(value || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim()
    .toLowerCase();
}

function slugFromCultoType(value) {
  const normalized = normalizeSearaText(value);
  const found = SEARA_CULTO_IDENTITIES.find(item =>
    [item.slug, item.nome, ...(item.aliases || [])].some(
      alias => normalizeSearaText(alias) === normalized
    )
  );
  return found?.slug || null;
}

function getCultoIdentity(value) {
  const slug = slugFromCultoType(value);
  return (
    SEARA_CULTO_IDENTITIES.find(item => item.slug === slug) || {
      slug: "institucional",
      nome: String(value || "Culto"),
      logo: "./assets/logo-seara.png",
      cor: "#C9972B"
    }
  );
}

function makeId() {
  if (crypto?.randomUUID) return crypto.randomUUID();
  return `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

class SearaCentralMediaBridge {
  constructor(client) {
    this.client = client;
    this.channel = null;
  }

  static async init(client = null) {
    let supabaseClient = client;

    if (!supabaseClient) {
      if (!window.supabase?.createClient) {
        throw new Error(
          "Supabase JS não carregado. Carregue @supabase/supabase-js antes deste módulo."
        );
      }
      supabaseClient = window.supabase.createClient(
        SEARA_MEDIA_CONFIG.supabaseUrl,
        SEARA_MEDIA_CONFIG.supabasePublishableKey
      );
    }

    const bridge = new SearaCentralMediaBridge(supabaseClient);
    await bridge.seedCultoIdentities();
    return bridge;
  }

  getCultoIdentity(value) {
    return getCultoIdentity(value);
  }

  getCatalog() {
    return SEARA_CULTO_IDENTITIES.map(item => ({ ...item }));
  }

  async seedCultoIdentities() {
    const rows = SEARA_CULTO_IDENTITIES.map((item, index) => ({
      slug: item.slug,
      nome: item.nome,
      logo_path: item.logo,
      cor_principal: item.cor,
      aliases: item.aliases || [],
      app_origem: SEARA_MEDIA_CONFIG.appId,
      ativo: true,
      ordem: index + 1
    }));

    const { error } = await this.client
      .from("seara_culto_tipos")
      .upsert(rows, { onConflict: "slug" });

    if (error) throw error;
    return rows;
  }

  async getCulto(id) {
    const { data, error } = await this.client
      .from("seara_cultos")
      .select(`
        *,
        tipo:seara_culto_tipos(
          slug,
          nome,
          logo_path,
          cor_principal
        ),
        midias:seara_culto_midias(*)
      `)
      .eq("id", id)
      .single();

    if (error) throw error;
    return data;
  }

  async saveCulto(culto) {
    const identidade = getCultoIdentity(culto.tipo || culto.tipo_culto || culto.tipo_slug);

    const payload = {
      id: culto.id || makeId(),
      titulo: culto.titulo || identidade.nome,
      tipo_slug: identidade.slug,
      data_inicio: culto.data_inicio || culto.starts_at || null,
      status: culto.status || "programado",
      liturgia: Array.isArray(culto.liturgia) ? culto.liturgia : [],
      observacoes: culto.observacoes || "",
      logo_path: identidade.logo,
      origem_app: SEARA_MEDIA_CONFIG.appId,
      versao: Number(culto.versao || 0) + 1,
      atualizado_em: new Date().toISOString()
    };

    const { data, error } = await this.client
      .from("seara_cultos")
      .upsert(payload, { onConflict: "id" })
      .select()
      .single();

    if (error) throw error;

    await this.publishOperation(data.id, culto.id ? "culto_atualizado" : "culto_criado");
    return data;
  }

  async addMedia(cultoId, media) {
    const payload = {
      id: media.id || makeId(),
      culto_id: cultoId,
      titulo: media.titulo || "Mídia",
      tipo_midia: media.tipo_midia || media.tipo || "imagem",
      url: media.url || "",
      ordem: Number(media.ordem || 1),
      ativo: media.ativo !== false,
      origem_app: media.origem_app || SEARA_MEDIA_CONFIG.appId,
      observacao: media.observacao || "",
      metadados: media.metadados || {}
    };

    const { data, error } = await this.client
      .from("seara_culto_midias")
      .upsert(payload, { onConflict: "id" })
      .select()
      .single();

    if (error) throw error;

    await this.publishOperation(cultoId, "midia_adicionada", { media_id: data.id });
    return data;
  }

  async removeMedia(mediaId, cultoId) {
    const { error } = await this.client
      .from("seara_culto_midias")
      .update({ ativo: false })
      .eq("id", mediaId);

    if (error) throw error;

    if (cultoId) {
      await this.publishOperation(cultoId, "midia_removida", { media_id: mediaId });
    }
  }

  async publishOperation(cultoId, tipoEvento, dados = {}) {
    const { data, error } = await this.client
      .from("seara_culto_eventos")
      .insert({
        culto_id: cultoId,
        origem_app: SEARA_MEDIA_CONFIG.appId,
        destino_app: SEARA_MEDIA_CONFIG.targetAppId,
        tipo_evento: tipoEvento,
        dados
      })
      .select()
      .single();

    if (error) throw error;
    return data;
  }

  /**
   * Assina alterações que devem chegar ao app Mídia.
   *
   * onEvent recebe:
   *   { tipo, cultoId, payload }
   */
  subscribeForMedia(onEvent) {
    if (this.channel) {
      this.client.removeChannel(this.channel);
    }

    this.channel = this.client
      .channel("seara-central-to-midia")
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "seara_culto_eventos",
          filter: "destino_app=eq.seara-midia"
        },
        payload => {
          const row = payload.new;
          onEvent?.({
            tipo: row.tipo_evento,
            cultoId: row.culto_id,
            payload: row.dados || {},
            evento: row
          });
        }
      )
      .subscribe();

    return () => {
      if (this.channel) this.client.removeChannel(this.channel);
      this.channel = null;
    };
  }
}

export {
  SEARA_MEDIA_CONFIG,
  SEARA_CULTO_IDENTITIES,
  SearaCentralMediaBridge,
  getCultoIdentity,
  slugFromCultoType
};

if (typeof window !== "undefined") {
  window.SearaCentralMediaBridge = SearaCentralMediaBridge;
  window.SEARA_CULTO_IDENTITIES = SEARA_CULTO_IDENTITIES;
  window.getCultoIdentity = getCultoIdentity;
}
