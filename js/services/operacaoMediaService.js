import { supabase } from '../config/supabase.js';

export async function buscarOperacaoCulto(mediaCultoId){
  if(!mediaCultoId) return null;
  const {data,error}=await supabase.from('seara_cultos').select('*, tipo:seara_culto_tipos(slug,nome,logo_path,cor_principal), midias:seara_culto_midias(*)').eq('id',mediaCultoId).single();
  if(error) throw error;
  return data;
}

export async function listarMidiasCulto(mediaCultoId){
  if(!mediaCultoId) return [];
  const {data,error}=await supabase.from('seara_culto_midias').select('*').eq('culto_id',mediaCultoId).eq('ativo',true).order('ordem',{ascending:true});
  if(error) throw error;
  return data||[];
}

export async function uploadMidiaCulto(mediaCultoId,file,{titulo='',observacao=''}={}){
  if(!mediaCultoId||!file) throw new Error('Culto e arquivo são obrigatórios.');
  const ext=(file.name.split('.').pop()||'bin').replace(/[^a-z0-9]/gi,'').toLowerCase()||'bin';
  const path=`cultos/${mediaCultoId}/${crypto.randomUUID()}.${ext}`;
  const {error:uploadError}=await supabase.storage.from('seara-media').upload(path,file,{upsert:false,contentType:file.type||'application/octet-stream'});
  if(uploadError) throw uploadError;
  const {data:urlData}=supabase.storage.from('seara-media').getPublicUrl(path);
  return salvarMidiaCulto(mediaCultoId,{titulo:titulo||file.name,tipo_midia:tipoMidia(file.type),url:urlData.publicUrl,observacao,metadados:{nome_original:file.name,tamanho:file.size,tipo:file.type,path}});
}

export async function salvarMidiaCulto(mediaCultoId,media){
  const payload={id:media.id||crypto.randomUUID(),culto_id:mediaCultoId,titulo:media.titulo||'Mídia',tipo_midia:media.tipo_midia||'outro',url:media.url||'',ordem:Number(media.ordem||1),ativo:media.ativo!==false,origem_app:'seara-central',observacao:media.observacao||'',metadados:media.metadados||{}};
  const {data,error}=await supabase.from('seara_culto_midias').upsert(payload,{onConflict:'id'}).select().single();
  if(error) throw error;
  await supabase.from('seara_culto_eventos').insert({culto_id:mediaCultoId,origem_app:'seara-central',destino_app:'seara-midia',tipo_evento:'midia_adicionada',dados:{media_id:data.id}});
  return data;
}

export async function removerMidiaCulto(mediaId,cultoId){
  const {error}=await supabase.from('seara_culto_midias').update({ativo:false}).eq('id',mediaId);
  if(error) throw error;
  if(cultoId) await supabase.from('seara_culto_eventos').insert({culto_id:cultoId,origem_app:'seara-central',destino_app:'seara-midia',tipo_evento:'midia_removida',dados:{media_id:mediaId}});
}

export function tipoMidia(mime=''){
  if(mime.startsWith('image/')) return 'imagem';
  if(mime.startsWith('video/')) return 'video';
  if(mime.startsWith('audio/')) return 'audio';
  if(mime.includes('pdf')||mime.includes('presentation')) return 'slide';
  return 'outro';
}

export function assinarOperacaoCultos(callback){
  const channel=supabase.channel('seara-central-operacao-v9')
    .on('postgres_changes',{event:'UPDATE',schema:'public',table:'seara_cultos'},payload=>callback?.(payload.new))
    .on('postgres_changes',{event:'INSERT',schema:'public',table:'seara_culto_midias'},payload=>callback?.({__midia:true,...payload.new}))
    .on('postgres_changes',{event:'UPDATE',schema:'public',table:'seara_culto_midias'},payload=>callback?.({__midia:true,...payload.new}))
    .subscribe();
  return ()=>supabase.removeChannel(channel);
}
