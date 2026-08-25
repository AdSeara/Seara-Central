import { isSupabaseConfigured } from "../config/supabase.js";

export async function listarMusicas() {
  if (!isSupabaseConfigured()) {
    return [];
  }

  return [];
}
