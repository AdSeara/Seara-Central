import { loadDB, updateDB, uid, nowISO } from '../core/store.js';
export function listarMusicas(){ return loadDB().musicas; }
export function criarMusica(payload){ const m={id:uid('musica'),createdAt:nowISO(),updatedAt:nowISO(),...payload}; updateDB(db=>db.musicas.push(m)); return m; }
export function removerMusica(id){ updateDB(db=>db.musicas=db.musicas.filter(m=>m.id!==id)); }
