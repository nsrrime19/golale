import { createClient } from "@supabase/supabase-js";
// Publishable client key, not a service-role secret. Access is enforced by RLS + owner approval.
export const cloudUrl = "https://yylujpyczyyzguzoaznc.supabase.co";
export const cloud = createClient(
  cloudUrl,
  "sb_publishable__z_H5Dm_xgUjtMzRqHeUtQ_PhfiUFRa",
  {
    auth: {
      persistSession: false,
      autoRefreshToken: true,
      detectSessionInUrl: false,
    },
    global: {
      fetch: (url, options) =>
        fetch(url, {
          ...options,
          signal: options?.signal ?? AbortSignal.timeout(20000),
        }),
    },
  },
);
