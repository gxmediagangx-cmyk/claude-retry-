import { createClient } from "@supabase/supabase-js";

// Server-only admin client. Bypasses RLS. NEVER import from browser code.
//
// IMPORTANT: On Cloudflare Workers, process.env bindings are only available
// at request time — NOT at module initialisation time. We must create the
// client lazily inside a function, not at the top level. Top-level reads
// always return undefined on Workers, causing silent 401/500 failures.

let _supabaseAdmin: ReturnType<typeof createClient> | null = null;

export function getSupabaseAdmin() {
  // Read env inside the function so it runs per-request on Workers.
  const url = process.env.ASTRA_SUPABASE_URL;
  const serviceRoleKey = process.env.ASTRA_SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !serviceRoleKey) {
    throw new Error(
      "Missing Cloudflare env vars: ASTRA_SUPABASE_URL and/or ASTRA_SUPABASE_SERVICE_ROLE_KEY. " +
      "Add them in the Cloudflare Pages dashboard under Settings → Environment variables.",
    );
  }

  // Re-use the instance within a single isolate lifetime to avoid
  // creating a new client on every server function call.
  if (!_supabaseAdmin) {
    _supabaseAdmin = createClient(url, serviceRoleKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
  }
  return _supabaseAdmin;
}

// Named export kept for backwards-compat with any code that does
// `import { supabaseAdmin } from "..."`. It now calls the lazy getter.
// All new code should prefer `getSupabaseAdmin()` directly.
export const supabaseAdmin = new Proxy({} as ReturnType<typeof createClient>, {
  get(_target, prop) {
    return (getSupabaseAdmin() as any)[prop];
  },
});
