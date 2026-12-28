import { z } from "zod";
import { httpsUrl, parseEnv } from "./parse-env";

// Yeni (sb_secret_) ve eski (JWT) biçimdeki gizli Supabase anahtarlarını tanır.
function isSecretKey(key: string) {
  if (key.startsWith("sb_secret_")) return true;
  try {
    const payload = key.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
    return JSON.parse(atob(payload)).role === "service_role";
  } catch {
    return false;
  }
}

// Tarayıcıya açık değerler. Next.js bunları derlemede yerleştirir; adlar tek tek yazılmalı.
export function getPublicEnv() {
  return parseEnv(
    {
      NEXT_PUBLIC_SUPABASE_URL: httpsUrl,
      NEXT_PUBLIC_SUPABASE_ANON_KEY: z.string().refine((key) => !isSecretKey(key), {
        error: "gizli (service_role) anahtar tarayıcıya açılamaz; anon/publishable anahtarı kullan",
      }),
    },
    {
      NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
      NEXT_PUBLIC_SUPABASE_ANON_KEY: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    },
  );
}
