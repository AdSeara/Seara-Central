import { loadDB, updateDB, uid } from '../core/store.js';
export function listarHarpa(){ return loadDB().harpa; }
export function cadastrarHino(payload){ const h={id:uid('harpa'),...payload}; updateDB(db=>db.harpa.push(h)); return h; }
export function buscarHino(numero){ return loadDB().harpa.find(h=>String(h.numero)===String(numero))||null; }
