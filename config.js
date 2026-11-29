
const SUPABASE_URL = "https://aodhsssrdifmbobnjlax.supabase.co";

const SUPABASE_KEY = "sb_publishable_KYOzCCBkLFx51CDAwyh6EA_v5Ck0ert";

const supabaseClient = supabase.createClient(
  SUPABASE_URL,
  SUPABASE_KEY
);

// IMPORTANTE:
// Es seguro utilizar la clave pública.
// Nunca pongas aquí tu service_role.
