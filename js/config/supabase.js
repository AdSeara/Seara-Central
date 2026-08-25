/*
 * SEARA CENTRAL — configuração do Supabase
 *
 * Não coloque service_role key, senha ou qualquer segredo neste arquivo.
 * No MVP sem autenticação, mantenha apenas a URL e a anon/publishable key
 * quando o projeto Supabase estiver pronto.
 */

export const SUPABASE_CONFIG = {
  url: "",
  anonKey: "",
};

export function isSupabaseConfigured() {
  return Boolean(SUPABASE_CONFIG.url && SUPABASE_CONFIG.anonKey);
}
