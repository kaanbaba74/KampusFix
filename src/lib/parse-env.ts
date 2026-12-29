import { z } from "zod";

// Zod'un hızlandırıcısı `new Function` dener; CSP bunu engellediği için kapalı.
z.config({ jitless: true });

// Hata yalnızca değişken adını ve nedeni içerir; değerin kendisi asla yazılmaz.
export function parseEnv<Shape extends z.ZodRawShape>(
  shape: Shape,
  values: Record<keyof Shape & string, string | undefined>,
) {
  const cleaned = Object.fromEntries(
    Object.entries<string | undefined>(values).map(([name, value]) => [name, value?.trim() || undefined]),
  );
  const result = z.object(shape).safeParse(cleaned);
  if (result.success) return result.data;

  const problems = result.error.issues.map((issue) => {
    const name = String(issue.path[0]);
    // İki nokta kullanılmaz: log maskeleyici "TOKEN: ..." biçimini gizli değer sayar.
    return `- ${name} (${cleaned[name] === undefined ? "eksik" : issue.message})`;
  });
  throw new Error(
    `Ortam değişkenleri hatalı:\n${problems.join("\n")}\n` +
      "Değerleri .env.local dosyasına, yayında Vercel ayarlarına yazıp yeniden başlat (örnek: .env.example).",
  );
}

export const httpsUrl = z.string().refine(
  (value) => {
    if (!URL.canParse(value)) return false;
    const { protocol, hostname } = new URL(value);
    // Yerel Supabase http kullanır.
    return protocol === "https:" || (protocol === "http:" && ["localhost", "127.0.0.1"].includes(hostname));
  },
  { error: "https:// ile başlayan geçerli bir adres olmalı" },
);
