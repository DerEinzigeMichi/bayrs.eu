import { createClient } from "@supabase/supabase-js";

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabasePublishableKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;

export const supabaseConfigMissing = !supabaseUrl || !supabasePublishableKey;
export const googleAuthEnabled = import.meta.env.VITE_GOOGLE_AUTH_ENABLED !== "false";
export const githubAuthEnabled = import.meta.env.VITE_GITHUB_AUTH_ENABLED === "true";

export const supabase = supabaseConfigMissing
  ? null
  : createClient(supabaseUrl, supabasePublishableKey, {
      auth: {
        flowType: "pkce",
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: true,
      },
    });
