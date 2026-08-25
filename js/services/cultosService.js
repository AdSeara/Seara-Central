import { isSupabaseConfigured } from "../config/supabase.js";

export async function listarCultos() {
  if (!isSupabaseConfigured()) {
    return [];
  }

  // A consulta ao Supabase será implementada após a estrutura do banco ser aprovada.
  return [];
}
