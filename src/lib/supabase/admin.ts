import "server-only";
import { createClient } from "@supabase/supabase-js";
import { getSupabaseAdminEnv } from "@/lib/env";
import { getPublicEnv } from "@/lib/public-env";
import { createTimedFetch } from "./timed-fetch";

// Sunucu anahtarıyla çalışır ve RLS'yi atlar. Yalnızca kullanıcının oturumuyla yapılamayan işlemde,
// requireRole() çağrısından sonra kullanılır.
export function createSupabaseAdminClient() {
  return createClient(getPublicEnv().NEXT_PUBLIC_SUPABASE_URL, getSupabaseAdminEnv().SUPABASE_SERVICE_ROLE_KEY, {
    global: { fetch: createTimedFetch() },
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
}
