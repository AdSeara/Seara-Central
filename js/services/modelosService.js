import { isSupabaseConfigured } from "../config/supabase.js";

export async function listarModelos() {
  if (!isSupabaseConfigured()) {
    return [];
  }

  return [];
}
