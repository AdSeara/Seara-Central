import { loadDB, updateDB, uid, nowISO } from '../core/store.js';
export function listarHistorico(){ return loadDB().historico.sort((a,b)=>new Date(b.endedAt||b.createdAt)-new Date(a.endedAt||a.createdAt)); }
export function registrarEncerramento(culto){
  const snapshot={id:uid('hist'),cultoId:culto.id,createdAt:nowISO(),endedAt:culto.endedAt||nowISO(),titulo:culto.titulo,tipo:culto.tipo,dataInicio:culto.dataInicio,status:'encerrado',oportunidades:(culto.oportunidades||[]).map(o=>({...o}))};
  updateDB(db=>{db.historico.unshift(snapshot);}); return snapshot;
}
