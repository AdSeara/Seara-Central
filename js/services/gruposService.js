import { loadDB } from '../core/store.js';
export function listarGrupos(){ return loadDB().grupos.filter(g=>g.ativo); }
