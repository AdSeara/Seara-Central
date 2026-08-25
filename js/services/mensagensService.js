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

export async function listarMensagens({ destinoApp=null, cultoId=null, limite=100 }={}) {
  let q=supabase.from('seara_mensagens').select('*').order('criado_em',{ascending:false}).limit(limite);
  if(destinoApp) q=q.or(`origem_app.eq.${destinoApp},destino_app.eq.${destinoApp}`);
  if(cultoId) q=q.eq('culto_id',cultoId);
  const {data,error}=await q;
  if(error) throw error;
  return data||[];
}

export async function enviarMensagem({destinoApp, assunto='', mensagem, cultoId=null, oportunidadeId=null, tipo='administrativa'}) {
  if(!destinoApp) throw new Error('Informe o destinatário.');
  if(!mensagem?.trim()) throw new Error('Digite a mensagem.');
  const payload={
    origem_app:'seara-central',
    destino_app:destinoApp,
    remetente_tipo:'pastor',
    remetente_nome:'Pastor / SEARA CENTRAL',
    assunto:assunto.trim(),
    mensagem:mensagem.trim(),
    tipo,
    culto_id:cultoId,
    oportunidade_id:oportunidadeId
  };
  const {data,error}=await supabase.from('seara_mensagens').insert(payload).select().single();
  if(error) throw error;
  return data;
}

export async function marcarMensagemLida(id){
  const {error}=await supabase.from('seara_mensagens').update({lida:true,lida_em:new Date().toISOString()}).eq('id',id);
  if(error) throw error;
}

export function assinarMensagens(callback){
  const channel=supabase.channel('seara-central-mensagens')
    .on('postgres_changes',{event:'INSERT',schema:'public',table:'seara_mensagens'},payload=>callback?.(payload.new))
    .subscribe();
  return ()=>supabase.removeChannel(channel);
}
