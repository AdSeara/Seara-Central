import { loadDB, updateDB, uid, nowISO } from '../core/store.js';

export function listarGrupos(){ return loadDB().grupos.filter(g=>g.ativo); }
export function criarGrupo(payload){
  const grupo={id:uid('grupo'),nome:payload.nome.trim(),tipo:payload.tipo||'grupo',ativo:true,createdAt:nowISO(),updatedAt:nowISO()};
  updateDB(db=>db.grupos.push(grupo));
  return grupo;
}
export function atualizarGrupo(id,patch){
  let result=null;
  updateDB(db=>{const g=db.grupos.find(x=>x.id===id);if(!g)return;Object.assign(g,patch,{updatedAt:nowISO()});result=g;});
  return result;
}
