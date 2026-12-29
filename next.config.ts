import type { NextConfig } from "next";
import { checkDeployEnv } from "./deploy-env";
import { hstsHeader, securityHeaders } from "./src/lib/security-headers";

checkDeployEnv();

const nextConfig: NextConfig = {
  poweredByHeader: false,
  // next/image kullanılmıyor. Açık kalan /_next/image ucu, oturumsuz isteği proxy.ts denetlemeden uygulamanın içine iletirdi.
  images: { unoptimized: true },
  // Varsayılan 1 MB, 3 MB'lık fotoğrafa yetmez. Next.js bu sınırı sayfa bazında ayırmaz; Vercel'in kendi sınırı 4,5 MB'tır.
  experimental: { serverActions: { bodySizeLimit: "3.5mb" } },
  async headers() {
    return [
      { source: "/:path*", headers: securityHeaders },
      {
        source: "/:path*",
        has: [{ type: "header", key: "x-forwarded-proto", value: "https" }],
        headers: [hstsHeader],
      },
    ];
  },
};

export default nextConfig;
