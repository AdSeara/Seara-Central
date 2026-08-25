import { supabase, supabaseEnabled } from '../config/supabase.js';

const KEY = 'seara-central-db-v2';
let remoteTimer = null;
let remoteReady = false;
let remoteSyncInFlight = false;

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
    if (!raw) { saveDB(DEFAULT_DB, false); return clone(DEFAULT_DB); }
    const parsed = JSON.parse(raw);
    return { ...clone(DEFAULT_DB), ...parsed };
  } catch { return clone(DEFAULT_DB); }
}

export function saveDB(db, syncRemote = true){
  localStorage.setItem(KEY, JSON.stringify(db));
  if (syncRemote) queueRemoteSync(db);
  return db;
}

export function updateDB(mutator){
  const db = loadDB();
  mutator(db);
  saveDB(db);
  return db;
}

export function resetDB(){
  const db = clone(DEFAULT_DB);
  saveDB(db);
  return db;
}

export function exportDB(){ return JSON.stringify(loadDB(), null, 2); }

export function importDB(json){
  const data = JSON.parse(json);
  const db = { ...clone(DEFAULT_DB), ...data };
  saveDB(db);
  return db;
}

export function uid(prefix='id'){ return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2,8)}`; }
export function nowISO(){ return new Date().toISOString(); }

export async function initRemote(){
  if (!supabaseEnabled) return { enabled:false, source:'local' };

  const { data, error } = await supabase
    .from('seara_app_state')
    .select('state')
    .eq('id', 1)
    .maybeSingle();

  if (error) {
    console.warn('SEARA CENTRAL: não foi possível carregar o estado remoto.', error);
    remoteReady = true;
    return { enabled:true, source:'local', error };
  }

  if (data?.state) {
    const remoteDB = { ...clone(DEFAULT_DB), ...data.state };
    saveDB(remoteDB, false);
    remoteReady = true;
    return { enabled:true, source:'remote' };
  }

  const localDB = loadDB();
  const { error: insertError } = await supabase
    .from('seara_app_state')
    .upsert({ id:1, state:localDB, updated_at:new Date().toISOString() });

  if (insertError) console.warn('SEARA CENTRAL: não foi possível criar o estado remoto.', insertError);
  remoteReady = true;
  return { enabled:true, source:'local-seeded', error:insertError || null };
}

function queueRemoteSync(db){
  if (!supabaseEnabled || !remoteReady) return;
  clearTimeout(remoteTimer);
  remoteTimer = setTimeout(() => syncRemote(db), 350);
}

async function syncRemote(db){
  if (remoteSyncInFlight) return;
  remoteSyncInFlight = true;
  try {
    const { error } = await supabase
      .from('seara_app_state')
      .upsert({ id:1, state:db, updated_at:new Date().toISOString() });
    if (error) console.warn('SEARA CENTRAL: falha ao sincronizar dados.', error);
  } finally {
    remoteSyncInFlight = false;
  }
}
