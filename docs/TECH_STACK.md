# Teknoloji ve Sürüm Politikası

Bu proje için hedeflenen kararlı sürüm tabanı (15.12.2026 kontrolü):

| Katman | Teknoloji | Sabit başlangıç sürümü / politika |
|---|---|---|
| Runtime | Node.js | 24 LTS; bilgisayarda ve CI'da 24.22.3, Vercel'de 24'ün en yeni sürümü (Vercel yalnızca ana sürüm seçtirir) |
| Paket yöneticisi | npm | 11.19.1; `package-lock.json` zorunlu |
| Framework | Next.js | 16.5.1 |
| UI runtime | React / React DOM | 19.3.1 |
| Dil | TypeScript | 6.0.3, `strict: true` |
| CSS | Tailwind CSS | 4.3.5 |
| Bileşenler | Kendi bileşenlerimiz (`src/components/ui`) | Ek paket yok; shadcn/ui planlanmıştı, kullanılmadı |
| İkon | Lucide React | Kararlı sürüm; lockfile ile sabitlenir |
| Backend | Supabase | PostgreSQL + Auth + Storage; `@supabase/supabase-js` 2.120.0 |
| Şema doğrulama | Zod | 4.x; tam patch lockfile'da |
| Birim test | Vitest | 5.1.2 |
| E2E test | Playwright | Kararlı 1.x; tam patch lockfile'da |
| Hosting | Vercel | Production ve Preview ortamları ayrı |

## Sürüm sabitleme kuralları
- `package.json` içinde sürümler tam sürüm olarak yazılır; `latest`, `*`, `^` veya `~` kullanılmaz.
- `package-lock.json` Git'e eklenir ve CI/kurulum `npm ci` kullanır.
- Kurulum günü Next.js/React/Node uyumluluğu resmi sürüm notları ve paket peer dependency bilgileriyle tekrar doğrulanır.
- Yukarıdaki taban sürümler uyumsuzluk gösterirse rastgele yükseltme yapılmaz: uyumlu kararlı sürüm çifti seçilir, bu dosya ve lockfile birlikte güncellenir.
- Canary, beta, rc ve nightly sürümleri production'a alınmaz.
- Güvenlik yamaları kontrollü olarak uygulanır; yükseltme sonrası tüm testler yeniden çalıştırılır.

## Mimari ilkeler
- Veri erişimi sunucu tarafında; tarayıcıda yalnızca Supabase anon/publishable anahtarı.
- `service_role` anahtarı yalnızca güvenilir sunucu ortamında ve zorunluysa kullanılır.
- Güvenlik iki katmanlıdır: uygulama yetkilendirmesi + PostgreSQL RLS.
- İş kuralları `src/lib` veya `src/features` içinde; UI bileşenleri sunum odaklı.
- Her DB değişikliği migration ile yapılır.
- Server Component varsayılandır; Client Component yalnızca etkileşim için.
- Kullanıcıya özel veri ortak cache'e alınmaz.
