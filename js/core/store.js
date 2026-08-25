const KEY = 'seara-central-db-v1';

const DEFAULT_DB = {
  cultos: [],
  modelos: [],
  musicas: [],
  harpa: [],
  historico: [],
  grupos: [
    { id:'grupo-ad-seara-pastor', nome:'AD Seara Pastor', tipo:'grupo', ativo:true },
    { id:'grupo-ad-seara-midia', nome:'AD Seara Mídia', tipo:'equipe', ativo:true },
    { id:'grupo-ad-seara-sonoplastia', nome:'AD Seara Sonoplastia', tipo:'equipe', ativo:true },
    { id:'grupo-banda-ad-seara', nome:'Banda AD Seara', tipo:'grupo', ativo:true },
    { id:'grupo-ad-seara-jads', nome:'AD Seara JADS', tipo:'grupo', ativo:true },
    { id:'grupo-ad-seara-kids', nome:'AD Seara Kids', tipo:'grupo', ativo:true },
    { id:'grupo-ad-seara-umadese', nome:'AD Seara UMADESE', tipo:'grupo', ativo:true },
    { id:'grupo-ad-seara-circulo', nome:'AD Seara Comissão Círculo de Oração', tipo:'grupo', ativo:true },
    { id:'grupo-louvor', nome:'Grupo de Louvor', tipo:'grupo', ativo:true }
  ]
};

function clone(value){ return JSON.parse(JSON.stringify(value)); }

export function loadDB(){
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) { saveDB(DEFAULT_DB); return clone(DEFAULT_DB); }
    const parsed = JSON.parse(raw);
    return { ...clone(DEFAULT_DB), ...parsed };
  } catch { return clone(DEFAULT_DB); }
}

export function saveDB(db){ localStorage.setItem(KEY, JSON.stringify(db)); return db; }
export function updateDB(mutator){ const db = loadDB(); mutator(db); saveDB(db); return db; }
export function resetDB(){ saveDB(DEFAULT_DB); return clone(DEFAULT_DB); }
export function exportDB(){ return JSON.stringify(loadDB(), null, 2); }
export function importDB(json){ const data = JSON.parse(json); const db = { ...clone(DEFAULT_DB), ...data }; saveDB(db); return db; }
export function uid(prefix='id'){ return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2,8)}`; }
export function nowISO(){ return new Date().toISOString(); }
