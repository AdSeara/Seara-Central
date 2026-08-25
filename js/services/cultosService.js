import { loadDB, updateDB, uid, nowISO } from '../core/store.js';

export function listarCultos(){ return loadDB().cultos.sort((a,b)=>new Date(a.dataInicio)-new Date(b.dataInicio)); }
export function buscarCulto(id){ return loadDB().cultos.find(c=>c.id===id) || null; }
export function criarCulto(payload){
  const culto = {
    id: uid('culto'), createdAt: nowISO(), updatedAt: nowISO(), status:'planejamento',
    ...payload,
    oportunidades: (payload.oportunidades || []).map((o,i)=>({ ...o, id:o.id||uid('op'), ordem:i+1, status:o.status||'aguardando' }))
  };
  updateDB(db=>db.cultos.push(culto)); return culto;
}
export function atualizarCulto(id, patch){
  let result=null; updateDB(db=>{ const c=db.cultos.find(x=>x.id===id); if(!c) return; Object.assign(c, patch, {updatedAt:nowISO()}); result=c; }); return result;
}
export function removerCulto(id){ updateDB(db=>{db.cultos=db.cultos.filter(c=>c.id!==id);}); }
export function salvarOportunidades(id, oportunidades){ return atualizarCulto(id,{oportunidades:oportunidades.map((o,i)=>({...o,ordem:i+1}))}); }
export function iniciarCulto(id){
  const c=buscarCulto(id); if(!c) return null;
  const ops=c.oportunidades||[]; const idx=ops.findIndex(o=>o.status==='aguardando');
  const next=ops.map((o,i)=>({...o,status:i===idx?'em_andamento':o.status}));
  return atualizarCulto(id,{status:'em_andamento',startedAt:nowISO(),currentIndex:idx<0?0:idx,oportunidades:next});
}
export function advanceCulto(id){
  const c=buscarCulto(id); if(!c) return null;
  const ops=c.oportunidades||[]; let idx=Number.isInteger(c.currentIndex)?c.currentIndex:0;
  if(ops[idx]) ops[idx].status='concluida';
  let next=idx+1; while(next<ops.length && ops[next].status==='cancelada') next++;
  if(next>=ops.length){ atualizarCulto(id,{status:'encerrado',endedAt:nowISO(),currentIndex:idx,oportunidades:ops}); return buscarCulto(id); }
  ops[next].status='em_andamento'; return atualizarCulto(id,{currentIndex:next,oportunidades:ops});
}
export function backCulto(id){
  const c=buscarCulto(id); if(!c) return null; const ops=c.oportunidades||[]; let idx=Number.isInteger(c.currentIndex)?c.currentIndex:0;
  if(ops[idx] && ops[idx].status==='em_andamento') ops[idx].status='aguardando';
  let prev=idx-1; while(prev>=0 && ops[prev].status==='cancelada') prev--;
  if(prev<0) prev=0; if(ops[prev]) ops[prev].status='em_andamento'; return atualizarCulto(id,{status:'em_andamento',currentIndex:prev,oportunidades:ops});
}
export function addOportunidade(id, oportunidade, insertAfterCurrent=true){
  const c=buscarCulto(id); if(!c) return null; const ops=[...(c.oportunidades||[])]; const item={id:uid('op'),status:'aguardando',createdAt:nowISO(),...oportunidade};
  const idx=Number.isInteger(c.currentIndex)?c.currentIndex:ops.length-1; const pos=insertAfterCurrent?Math.min(idx+1,ops.length):ops.length; ops.splice(pos,0,item);
  return atualizarCulto(id,{oportunidades:ops});
}
export function updateOportunidade(id, opId, patch){ const c=buscarCulto(id); if(!c) return null; const ops=(c.oportunidades||[]).map(o=>o.id===opId?{...o,...patch}:o); return atualizarCulto(id,{oportunidades:ops}); }
export function cancelOportunidade(id, opId){ return updateOportunidade(id,opId,{status:'cancelada',cancelledAt:nowISO()}); }
