import { loadDB, updateDB, uid, nowISO } from '../core/store.js';
export function listarModelos(){ return loadDB().modelos; }
export function criarModelo(payload){ const m={id:uid('modelo'),createdAt:nowISO(),updatedAt:nowISO(),...payload}; updateDB(db=>db.modelos.push(m)); return m; }
export function atualizarModelo(id,patch){ let result=null; updateDB(db=>{const m=db.modelos.find(x=>x.id===id); if(!m)return; Object.assign(m,patch,{updatedAt:nowISO()}); result=m;}); return result; }
export function removerModelo(id){ updateDB(db=>db.modelos=db.modelos.filter(m=>m.id!==id)); }
