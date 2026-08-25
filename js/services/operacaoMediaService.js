import { supabase } from '../config/supabase.js';

export async function buscarOperacaoCulto(id){
 if(!id)return null;
 const {data,error}=await supabase.from('seara_cultos').select('*,tipo:seara_culto_tipos(slug,nome,logo_path,cor_principal),midias:seara_culto_midias(*)').eq('id',id).single();
 if(error)throw error; return data;
}
export async function listarMidiasCulto(id){
 if(!id)return [];
 const {data,error}=await supabase.from('seara_culto_midias').select('*').eq('culto_id',id).eq('ativo',true).order('ordem',{ascending:true});
 if(error)throw error; return data||[];
}
export async function uploadMidiaCulto(id,file,{titulo='',observacao=''}={}){
 if(!id||!file)throw new Error('Culto e arquivo são obrigatórios.');
 const ext=(file.name.split('.').pop()||'bin').replace(/[^a-z0-9]/gi,'').toLowerCase()||'bin';
 const path=`cultos/${id}/${crypto.randomUUID()}.${ext}`;
 const {error}=await supabase.storage.from('seara-media').upload(path,file,{upsert:false,contentType:file.type||'application/octet-stream'});
 if(error)throw error;
 const {data:u}=supabase.storage.from('seara-media').getPublicUrl(path);
 return salvarMidiaCulto(id,{titulo:titulo||file.name,tipo_midia:tipoMidia(file.type),url:u.publicUrl,observacao,metadados:{nome_original:file.name,tamanho:file.size,tipo:file.type,path}});
}
export async function salvarMidiaCulto(id,media){
 const payload={id:media.id||crypto.randomUUID(),culto_id:id,titulo:media.titulo||'Mídia',tipo_midia:media.tipo_midia||'outro',url:media.url||'',ordem:Number(media.ordem||1),ativo:media.ativo!==false,origem_app:'seara-central',observacao:media.observacao||'',metadados:media.metadados||{}};
 const {data,error}=await supabase.from('seara_culto_midias').upsert(payload,{onConflict:'id'}).select().single();
 if(error)throw error;
 const {error:ee}=await supabase.from('seara_culto_eventos').insert({culto_id:id,origem_app:'seara-central',destino_app:'seara-midia',tipo_evento:'midia_adicionada',dados:{media_id:data.id}});
 if(ee)throw ee; return data;
}
export async function removerMidiaCulto(mediaId,cultoId){
 const {error}=await supabase.from('seara_culto_midias').update({ativo:false}).eq('id',mediaId);
 if(error)throw error;
 if(cultoId){const {error:e}=await supabase.from('seara_culto_eventos').insert({culto_id:cultoId,origem_app:'seara-central',destino_app:'seara-midia',tipo_evento:'midia_removida',dados:{media_id:mediaId}});if(e)throw e;}
}
export async function atualizarOperacaoCulto(id,{status=null,operacaoAtual=null,operacaoEstado=null}={}){
 if(!id)throw new Error('Culto obrigatório.');
 const payload={operacao_atualizada_em:new Date().toISOString(),operacao_atualizada_por:'seara-midia'};
 if(status!==null)payload.status=status;
 if(operacaoAtual!==null)payload.operacao_atual=operacaoAtual;
 if(operacaoEstado!==null)payload.operacao_estado=operacaoEstado;
 const {data,error}=await supabase.from('seara_cultos').update(payload).eq('id',id).select().single();
 if(error)throw error; return data;
}
export function tipoMidia(mime=''){if(mime.startsWith('image/'))return'imagem';if(mime.startsWith('video/'))return'video';if(mime.startsWith('audio/'))return'audio';if(mime.includes('pdf')||mime.includes('presentation'))return'slide';return'outro';}
export function assinarOperacaoCultos(callback){
 const ch=supabase.channel('seara-central-operacao-v10')
 .on('postgres_changes',{event:'INSERT',schema:'public',table:'seara_cultos'},p=>callback?.(p.new))
 .on('postgres_changes',{event:'UPDATE',schema:'public',table:'seara_cultos'},p=>callback?.(p.new))
 .on('postgres_changes',{event:'INSERT',schema:'public',table:'seara_culto_midias'},p=>callback?.({__midia:true,...p.new}))
 .on('postgres_changes',{event:'UPDATE',schema:'public',table:'seara_culto_midias'},p=>callback?.({__midia:true,...p.new}))
 .subscribe();
 return()=>supabase.removeChannel(ch);
}
