import { createClient } from "@supabase/supabase-js";

// The Supabase publishable/anon key is designed for browser use.
// Keep Row Level Security enabled. NEVER place a service_role key here.
const SUPABASE_URL =
  import.meta.env.VITE_SUPABASE_URL ||
  "https://bjcazcwwbppusgwkbrci.supabase.co";

const SUPABASE_PUBLISHABLE_KEY =
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
  "sb_publishable_CczzFUYQy3rx3TTIDKZroA_ob2PQm_N";

export const supabase = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY);

export const EDGE_BASE = `${SUPABASE_URL}/functions/v1`;