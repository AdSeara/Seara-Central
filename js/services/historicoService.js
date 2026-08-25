import { isSupabaseConfigured } from "../config/supabase.js";

export async function listarHistorico() {
  if (!isSupabaseConfigured()) {
    return [];
  }

  return [];
}
