import { supabase } from './config/supabase.js';

export const SEARA_MEDIA_CONFIG = {
  appId: 'seara-central',
  targetAppId: 'seara-midia'
};

export const SEARA_CULTO_IDENTITIES = [
  { slug:'santa-ceia', nome:'Culto de Santa Ceia', aliases:['santa ceia','ceia','culto de santa ceia'], logo:'./assets/logos-cultos/culto-santa-ceia.png', cor:'#8B1E2D' },
  { slug:'ensino-biblico', nome:'Culto de Ensino Bíblico', aliases:['ensino','ensino bíblico','culto de ensino','culto de ensino bíblico'], logo:'./assets/logos-cultos/culto-ensino-biblico.png', cor:'#165DCC' },
  { slug:'adoracao', nome:'Culto de Adoração', aliases:['adoração','culto de adoração'], logo:'./assets/logos-cultos/culto-adoracao.png', cor:'#D89B16' },
  { slug:'pai', nome:'Culto do P.A.I', aliases:['pai','p.a.i','culto do pai','culto do p.a.i','culto do PAI'], logo:'./assets/logos-cultos/culto-pai.png', cor:'#5B6B3A' },
  { slug:'umadese', nome:'Culto da UMADESE', aliases:['umadese','culto da umadese','culto da UMADESE'], logo:'./assets/logos-cultos/culto-umadese.png', cor:'#C28B35' },
  { slug:'circulo-oracao', nome:'Círculo de Oração', aliases:['círculo de oração','circulo de oração','oração','culto de círculo de oração'], logo:'./assets/logos-cultos/culto-circulo-oracao.png', cor:'#9D2935' },
  { slug:'jads', nome:'Culto da JADS', aliases:['jads','culto da jads','culto da JADS','oração da JADS'], logo:'./assets/logos-cultos/culto-jads.png', cor:'#E05A00' },
  { slug:'seara-kids', nome:'Seara Kids', aliases:['seara kids','kids','culto kids','culto seara kids'], logo:'./assets/logos-cultos/culto-seara-kids.png', cor:'#1689E8' }
];

function normalize(value){
  return String(value || '').normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim().toLowerCase();
}

export function slugFromCultoType(value){
  const n=normalize(value);
  return SEARA_CULTO_IDENTITIES.find(x=>[x.slug,x.nome,...x.aliases].some(a=>normalize(a)===n))?.slug || null;
}

export function getCultoIdentity(value){
  const slug=slugFromCultoType(value);
  return SEARA_CULTO_IDENTITIES.find(x=>x.slug===slug) || {
    slug:'institucional',
    nome:String(value || 'Culto'),
    logo:'./assets/branding/logo-seara-oficial.jpg',
    cor:'#C9972B'
  };
}

function makeId(){
  return globalThis.crypto?.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function normalizeStatus(status){
  return { planejamento:'rascunho', preparacao:'programado', pronto:'programado', em_andamento:'em_andamento', encerrado:'encerrado', cancelado:'cancelado' }[status] || status || 'programado';
}

function normalizeLiturgia(culto){
  return Array.isArray(culto?.oportunidades) ? culto.oportunidades.map((o,i)=>({
    id:o.id || makeId(),
    ordem:i+1,
    titulo:o.titulo || o.tipo || 'Oportunidade',
    tipo:o.tipo || '',
    grupoId:o.grupoId || o.grupo || null,
    setorResponsavel:o.setorResponsavel || '',
    descricao:o.descricao || '',
    numero:o.numero || '',
    musicaSolicitada:o.musicaSolicitada || '',
    status:o.status || 'aguardando',
    inseridaDuranteCulto:Boolean(o.inseridaDuranteCulto)
  })) : [];
}

export class SearaCentralMediaBridge {
  constructor(client=supabase){
    this.client=client;
    this.channel=null;
  }

  static async init(client=supabase){
    if(!client) throw new Error('Cliente Supabase ausente.');
    const bridge=new SearaCentralMediaBridge(client);
    await bridge.healthCheck();
    await bridge.seedCultoIdentities();
    return bridge;
  }

  async healthCheck(){
    const {error}=await this.client.from('seara_cultos').select('id',{count:'exact',head:true});
    if(error) throw new Error(`Supabase inacessível para a integração Central → Mídia: ${error.message}`);
    return true;
  }

  async seedCultoIdentities(){
    const rows=SEARA_CULTO_IDENTITIES.map((x,i)=>({
      slug:x.slug,nome:x.nome,logo_path:x.logo,cor_principal:x.cor,aliases:x.aliases,
      app_origem:SEARA_MEDIA_CONFIG.appId,ativo:true,ordem:i+1
    }));
    const {error}=await this.client.from('seara_culto_tipos').upsert(rows,{onConflict:'slug'});
    if(error) throw error;
    return rows;
  }

  async saveCulto(culto){
    const identity=getCultoIdentity(culto.tipo || culto.tipo_culto || culto.tipo_slug);
    const payload={
      id:culto.id || makeId(),
      titulo:culto.titulo || identity.nome,
      tipo_slug:identity.slug,
      data_inicio:culto.data_inicio || culto.starts_at || null,
      status:normalizeStatus(culto.status),
      liturgia:Array.isArray(culto.liturgia) ? culto.liturgia : [],
      observacoes:culto.observacoes || '',
      logo_path:identity.logo,
      origem_app:SEARA_MEDIA_CONFIG.appId,
      versao:Number(culto.versao || 0)+1,
      atualizado_em:new Date().toISOString()
    };
    const {data,error}=await this.client.from('seara_cultos').upsert(payload,{onConflict:'id'}).select().single();
    if(error) throw error;
    await this.ensureOperation(data.id);
    await this.publishEvent(data.id,culto.id ? 'culto_atualizado' : 'culto_criado',{versao:data.versao});
    return data;
  }

  async getOperation(cultoId){
    if(!cultoId) return null;
    const {data,error}=await this.client.from('seara_culto_operacao').select('*').eq('culto_id',cultoId).maybeSingle();
    if(error) throw error;
    return data || null;
  }

  async ensureOperation(cultoId){
    if(!cultoId) throw new Error('Culto obrigatório para inicializar a operação.');
    const rpc=await this.client.rpc('seara_ensure_culto_operacao',{p_culto_id:cultoId});
    if(!rpc.error) return this.getOperation(cultoId);
    const msg=String(rpc.error.message||'').toLowerCase();
    const unavailable=['pgrst202','42883','could not find the function','function public.seara_ensure_culto_operacao'].some(x=>rpc.error.code===x || msg.includes(x));
    if(!unavailable) throw rpc.error;
    const existing=await this.getOperation(cultoId);
    if(existing)return existing;
    const insert=await this.client.from('seara_culto_operacao').insert({culto_id:cultoId,status:'aguardando',versao:1}).select().single();
    if(insert.error)throw insert.error;
    return insert.data;
  }

  async setOperation(cultoId,{status,oportunidadeAtualId=null,versaoEsperada,atualizadoPor='seara-central',iniciadoPor=null,encerradoPor=null}={}){
    if(!cultoId) throw new Error('Culto obrigatório.');
    if(!Number.isInteger(Number(versaoEsperada))) throw new Error('Versão esperada da operação é obrigatória.');
    const args={
      p_culto_id:cultoId,
      p_status:status,
      p_oportunidade_atual_id:oportunidadeAtualId,
      p_versao_esperada:Number(versaoEsperada),
      p_atualizado_por:atualizadoPor,
      p_iniciado_por:iniciadoPor,
      p_encerrado_por:encerradoPor
    };
    const {data,error}=await this.client.rpc('seara_set_culto_operacao',args);
    if(error) throw error;
    return data || this.getOperation(cultoId);
  }

  async publishEvent(cultoId,tipoEvento,dados={}){
    const {data,error}=await this.client.from('seara_culto_eventos').insert({
      culto_id:cultoId,
      origem_app:SEARA_MEDIA_CONFIG.appId,
      destino_app:SEARA_MEDIA_CONFIG.targetAppId,
      tipo_evento:tipoEvento,
      dados
    }).select().single();
    if(error) throw error;
    return data;
  }

  async getCultoSnapshot(cultoId){
    if(!cultoId) return null;
    const {data:row,error}=await this.client.from('seara_cultos').select('*').eq('id',cultoId).single();
    if(error) throw error;
    const [operation,mediaResult]=await Promise.all([
      this.getOperation(cultoId),
      this.client.from('seara_culto_midias').select('*').eq('culto_id',cultoId).eq('ativo',true).order('ordem',{ascending:true})
    ]);
    if(mediaResult.error) throw mediaResult.error;
    return {...row,operacao:operation,midias:mediaResult.data || []};
  }

  async buscarOperacaoCulto(cultoId){
    return this.getCultoSnapshot(cultoId);
  }

  async listarMidiasCulto(cultoId){
    if(!cultoId) return [];
    const {data,error}=await this.client.from('seara_culto_midias').select('*').eq('culto_id',cultoId).eq('ativo',true).order('ordem',{ascending:true});
    if(error) throw error;
    return data || [];
  }

  async uploadMidiaCulto(cultoId,file,{titulo='',observacao=''}={}){
    if(!cultoId || !file) throw new Error('Culto e arquivo são obrigatórios.');
    const ext=(file.name.split('.').pop() || 'bin').replace(/[^a-z0-9]/gi,'').toLowerCase() || 'bin';
    const path=`cultos/${cultoId}/${crypto.randomUUID()}.${ext}`;
    const {error}=await this.client.storage.from('seara-media').upload(path,file,{upsert:false,contentType:file.type || 'application/octet-stream'});
    if(error) throw error;
    const {data:urlData}=this.client.storage.from('seara-media').getPublicUrl(path);
    return this.salvarMidiaCulto(cultoId,{titulo:titulo || file.name,tipo_midia:this.tipoMidia(file.type),url:urlData.publicUrl,observacao,metadados:{nome_original:file.name,tamanho:file.size,tipo:file.type,path}});
  }

  async salvarMidiaCulto(cultoId,media){
    const payload={
      id:media.id || makeId(),culto_id:cultoId,titulo:media.titulo || 'Mídia',
      tipo_midia:media.tipo_midia || 'outro',url:media.url || '',ordem:Number(media.ordem || 1),
      ativo:media.ativo !== false,origem_app:media.origem_app || SEARA_MEDIA_CONFIG.appId,
      observacao:media.observacao || '',metadados:media.metadados || {}
    };
    const {data,error}=await this.client.from('seara_culto_midias').upsert(payload,{onConflict:'id'}).select().single();
    if(error) throw error;
    await this.publishEvent(cultoId,'midia_adicionada',{media_id:data.id});
    return data;
  }

  async removerMidiaCulto(mediaId,cultoId){
    const {error}=await this.client.from('seara_culto_midias').update({ativo:false}).eq('id',mediaId);
    if(error) throw error;
    if(cultoId) await this.publishEvent(cultoId,'midia_removida',{media_id:mediaId});
  }

  async updateCultoLiturgia(cultoId,liturgia,{origemApp='seara-midia',evento='liturgia_alterada'}={}){
    const {data,error}=await this.client.from('seara_cultos').update({
      liturgia:Array.isArray(liturgia) ? liturgia : [],
      origem_app:origemApp,
      atualizado_em:new Date().toISOString()
    }).eq('id',cultoId).select().single();
    if(error) throw error;
    await this.publishEvent(cultoId,evento,{origem_app:origemApp});
    return data;
  }

  tipoMidia(mime=''){
    if(mime.startsWith('image/')) return 'imagem';
    if(mime.startsWith('video/')) return 'video';
    if(mime.startsWith('audio/')) return 'audio';
    if(mime.includes('pdf') || mime.includes('presentation')) return 'slide';
    return 'outro';
  }

  subscribeOperation(cultoId,callback){
    if(this.channel) this.client.removeChannel(this.channel);
    const channelName=`seara-core-operacao-${cultoId || 'todos'}`;
    let channel=this.client.channel(channelName);
    channel=channel.on('postgres_changes',{event:'*',schema:'public',table:'seara_culto_operacao',...(cultoId ? {filter:`culto_id=eq.${cultoId}`} : {})},payload=>callback?.({kind:'operation',operation:payload.new,old:payload.old}));
    channel=channel.on('postgres_changes',{event:'*',schema:'public',table:'seara_culto_eventos',...(cultoId ? {filter:`culto_id=eq.${cultoId}`} : {})},payload=>callback?.({kind:'event',event:payload.new,old:payload.old}));
    channel=channel.on('postgres_changes',{event:'*',schema:'public',table:'seara_culto_midias',...(cultoId ? {filter:`culto_id=eq.${cultoId}`} : {})},payload=>callback?.({kind:'media',media:payload.new,old:payload.old}));
    this.channel=channel.subscribe();
    return ()=>{if(this.channel){this.client.removeChannel(this.channel);this.channel=null;}};
  }
}

export async function buscarOperacaoCulto(id){return new SearaCentralMediaBridge(supabase).buscarOperacaoCulto(id);}
export async function listarMidiasCulto(id){return new SearaCentralMediaBridge(supabase).listarMidiasCulto(id);}
export async function uploadMidiaCulto(id,file,options){return new SearaCentralMediaBridge(supabase).uploadMidiaCulto(id,file,options);}
export async function salvarMidiaCulto(id,media){return new SearaCentralMediaBridge(supabase).salvarMidiaCulto(id,media);}
export async function removerMidiaCulto(mediaId,cultoId){return new SearaCentralMediaBridge(supabase).removerMidiaCulto(mediaId,cultoId);}
export function assinarOperacaoCultos(callback){return new SearaCentralMediaBridge(supabase).subscribeOperation(null,callback);}

if(typeof window!=='undefined'){
  window.SearaCentralMediaBridge=SearaCentralMediaBridge;
  window.SEARA_CULTO_IDENTITIES=SEARA_CULTO_IDENTITIES;
  window.getCultoIdentity=getCultoIdentity;
}
