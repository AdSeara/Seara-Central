import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

export const SUPABASE_CONFIG = {
  url: 'https://tdfccdytrfremgvnktzt.supabase.co',
  publishableKey: 'sb_publishable_XHOBAgVWduUqZFKA-vQB5Q_93P4rkh2'
};

export const supabase = createClient(
  SUPABASE_CONFIG.url,
  SUPABASE_CONFIG.publishableKey,
  { auth: { persistSession: false, autoRefreshToken: false } }
);

export const supabaseEnabled = Boolean(
  SUPABASE_CONFIG.url && SUPABASE_CONFIG.publishableKey
);
