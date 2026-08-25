import { supabase } from '../config/supabase.js';

export const MESSAGE_CHANNELS = [
  { appId:'seara-midia', nome:'Mídia Seara', tipo:'operacional', descricao:'Projeção, telas, vídeos, imagens e operação visual.' },
  { appId:'seara-sonoplastia', nome:'Sonoplastia Seara', tipo:'operacional', descricao:'Áudio, microfones, playback e necessidades técnicas.' },
  { appId:'banda-ad-seara', nome:'Banda AD Seara', tipo:'musical', descricao:'Músicas executadas ao vivo.' },
  { appId:'grupo-louvor', nome:'Grupo de Louvor', tipo:'ministerio', descricao:'Ministério de louvor.' },
  { appId:'jads', nome:'JADS', tipo:'ministerio', descricao:'Juventude AD Seara.' },
  { appId:'umadese', nome:'UMADESE', tipo:'ministerio', descricao:'Ministério feminino.' },
  { appId:'pai', nome:'P.A.I', tipo:'ministerio', descricao:'Programa de apoio ao idoso.' },
  { appId:'seara-kids', nome:'Seara Kids', tipo:'ministerio', descricao:'Ministério infantil.' }
];

export async function listarMensagens({ destinoApp=null, limite=200 }={}) {
  let q=supabase.from('seara_mensagens').select('*').order('criado_em',{ascending:true}).limit(limite);
  if(destinoApp) q=q.or(`origem_app.eq.${destinoApp},destino_app.eq.${destinoApp}`);
  const {data,error}=await q;
  if(error) throw error;
  return data||[];
}

export async function enviarMensagem({destinoApp, assunto='', mensagem, cultoId=null, oportunidadeId=null, tipo='operacional', replyToId=null, anexo=null}) {
  if(!destinoApp) throw new Error('Informe o destinatário.');
  if(!mensagem?.trim() && !anexo?.url) throw new Error('Digite uma mensagem ou anexe um arquivo.');
  const payload={
    origem_app:'seara-central', destino_app:destinoApp,
    remetente_tipo:'pastor', remetente_nome:'Pastor / SEARA CENTRAL',
    assunto:assunto?.trim()||'', mensagem:mensagem?.trim()||'', tipo,
    culto_id:cultoId||null, oportunidade_id:oportunidadeId||null,
    reply_to_id:replyToId||null,
    anexo_url:anexo?.url||null, anexo_nome:anexo?.nome||null,
    anexo_tipo:anexo?.tipo||null, anexo_tamanho:anexo?.tamanho||null
  };
  const {data,error}=await supabase.from('seara_mensagens').insert(payload).select().single();
  if(error) throw error;
  return data;
}

export async function uploadAnexo(file, pasta='chat/central') {
  if(!file) return null;
  const ext=(file.name.split('.').pop()||'bin').replace(/[^a-z0-9]/gi,'').toLowerCase()||'bin';
  const path=`${pasta}/${crypto.randomUUID()}.${ext}`;
  const {error}=await supabase.storage.from('seara-media').upload(path,file,{upsert:false,contentType:file.type||'application/octet-stream'});
  if(error) throw error;
  const {data}=supabase.storage.from('seara-media').getPublicUrl(path);
  return {url:data.publicUrl,nome:file.name,tipo:file.type||'application/octet-stream',tamanho:file.size||0,path};
}

export async function marcarMensagemLida(id){
  const {error}=await supabase.from('seara_mensagens').update({lida:true,lida_em:new Date().toISOString()}).eq('id',id);
  if(error) throw error;
}

export async function apagarMensagem(id){
  const {error}=await supabase.from('seara_mensagens').update({apagada_em:new Date().toISOString(),mensagem:'Mensagem apagada'}).eq('id',id).eq('origem_app','seara-central');
  if(error) throw error;
}

export function assinarMensagens(callback){
  const channel=supabase.channel('seara-central-mensagens-v9')
    .on('postgres_changes',{event:'INSERT',schema:'public',table:'seara_mensagens'},payload=>callback?.(payload.new))
    .on('postgres_changes',{event:'UPDATE',schema:'public',table:'seara_mensagens'},payload=>callback?.(payload.new))
    .subscribe();
  return ()=>supabase.removeChannel(channel);
}
