export const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  // Başka site, açtığı pencereyi denetleyemez ve yanıtlarımızı kendi sayfasına gömemez.
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
  { key: "Cross-Origin-Resource-Policy", value: "same-origin" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=(), payment=(), usb=(), browsing-topics=()",
  },
];

// Yalnızca HTTPS isteklerine eklenir. Alt alan adları kapsam dışı; alan adı Faz 16'da belli olacak.
export const hstsHeader = { key: "Strict-Transport-Security", value: "max-age=31536000" };

const localHost = /^(?:localhost|127\.0\.0\.1|\[::1\])(?::\d+)?$/;

// Üretimde HTTP ile gelen isteğin HTTPS adresini verir; yönlendirme gerekmiyorsa null döner.
export function getHttpsRedirect(headers: Headers, path: string) {
  const protocol = headers.get("x-forwarded-proto")?.split(",")[0].trim();
  const host = headers.get("host");
  if (protocol !== "http" || !host || localHost.test(host)) return null;
  return `https://${host}${path}`;
}

// Bu politika hiçbir ortamda unsafe-eval içermez. Geliştirmede yalnızca Next.js hata katmanının satır içi stiline izin verilir.
// supabaseUrl: fotoğraflar imzalı adresle buradan gelir. Girişten panele sayfa yenilenmeden geçildiği için her sayfaya eklenir.
export function buildCsp(nonce: string, { isDev = false, supabaseUrl = "" } = {}) {
  const photos = URL.canParse(supabaseUrl)
    ? ` ${new URL("/storage/v1/object/sign/request-photos/", supabaseUrl).href}`
    : "";
  return [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}'`,
    `style-src 'self'${isDev ? " 'unsafe-inline'" : ""}`,
    `img-src 'self'${photos}`,
    "object-src 'none'",
    "base-uri 'none'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ].join("; ");
}
