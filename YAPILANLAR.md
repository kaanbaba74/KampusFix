# KampüsFix — yapılanlar

## Faz 01 — tamam

Tarih: 15 Aralık 2026

- Node makinede yoktu. Winget ile Node.js 24.22.3 ve npm 11.19.1 kuruldu. Hedef 24.24.0 yayında olmadığı için `docs/TECH_STACK.md` bu sürüme çekildi.
- Next.js 16.5.1, React 19.3.1, TypeScript 6.0.3, Tailwind CSS 4.3.5, Supabase JS 2.120.0, Zod 4.6.7, Vitest 5.1.2, Playwright 1.66.0 kuruldu. `package.json` tam sürüm; `^`, `~`, `*` yok.
- `src/app` iskeleti açılıyor. shadcn bileşeni eklenmedi.
- `.env.local` yok. `.env.example` boş.

### Komut sonuçları

| Komut | Sonuç |
|---|---|
| `node -v` / `npm -v` | v24.22.3 / 11.19.1 |
| `npm run lint` | geçti |
| `npm run typecheck` | geçti |
| `npm test` | 1 test geçti |
| `npm run build` | geçti (Next.js 16.5.1) |
| `npm audit` | 0 açık |
| `http://127.0.0.1:3456` | 200, sayfada KampüsFix |
| `npm ci` | geçti, `package-lock.json` değişmedi |

### Açık

- Git kuruldu (2.56.1). Dosyalar stage edildi. Commit yapılmadı: `user.name` / `user.email` yok ve git config değiştirilmedi.
- Playwright tarayıcıları indirilmedi (`PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD=1`). E2E Faz 15.
- `eslint@9.39.5` npm tarafından deprecated uyarısı veriyor; audit temiz.
- Vitest, `vitest.config.ts` için ESM uyarısı yazıyor; test geçiyor.

Sonraki faz: onay olmadan başlanmadı.

## Alt faz 0.2: Faz 1 yeniden doğrulandı

Tarih: 28 Aralık 2026

Node.js bu bilgisayarda yoktu. Winget ile `OpenJS.NodeJS.24` paketinden 24.22.3 kuruldu.

| Komut | Sonuç |
|---|---|
| `node -v` / `npm -v` | v24.22.3 / 11.19.1 |
| `npm ci` | geçti, `package-lock.json` değişmedi |
| `npm run lint` | geçti |
| `npm test` | 1 test geçti |
| `npm run build` | geçti |
| `npm run typecheck` | geçti (build sonrası) |
| `npm audit` | 0 açık |
| `http://127.0.0.1:3456` | 200, sayfada KampüsFix |

Uygulama kodu değişmedi. ESLint 9 "deprecated" ve Vitest ESM uyarıları sürüyor. Git deposu bu kopyada yok, commit yapılmadı.

## Alt faz 2.1: Klasör yapısı ve `server-only` koruması

Tarih: 28 Aralık 2026

- Yerel Git deposu kuruldu. Faz 1 `main` branch'ine, alt faz 2.1 `phase/02-mimari-tasarim` branch'ine commit edildi. Git kimliği yalnızca bu depoda tanımlı; uzak depo yok.
- `src/components`, `src/features`, `src/types`, `supabase/migrations` klasörleri `.gitkeep` ile açıldı.
- `server-only` için paket eklenmedi; Next.js 16 bu importu derleyicide kendisi denetliyor.
- `src/lib/server-only.test.ts`: `src` altında gizli `process.env` okuyup `import "server-only"` içermeyen modül varsa test kalır. `NEXT_PUBLIC_*` ve `NODE_ENV` serbesttir.
- `vitest.config.ts`: `@` ve `server-only` için alias eklendi.

| Kontrol | Sonuç |
|---|---|
| Geçici deneme: `server-only` modülü Client Component'te | build beklendiği gibi hata verdi |
| Geçici deneme: aynı modül Server Component'te | build geçti |
| `npm ci` | geçti |
| `npm run lint` | geçti |
| `npm run build` | geçti |
| `npm run typecheck` | geçti |
| `npm test` | 4 test geçti |
| `npm audit` | 0 açık |

Deneme dosyaları silindi. Henüz gizli env okuyan modül yok; koruma Faz 3'teki `env.ts` ile fiilen kullanılacak. ESLint 9 "deprecated" ve Vitest ESM uyarıları sürüyor.

## Alt faz 2.2: Tasarım belirteçleri ve açık/koyu tema

Tarih: 28 Aralık 2026

- `src/app/globals.css`: renk (durum rozetleri dahil), boşluk, tipografi, yarıçap ve odak belirteçleri. Her renk `light-dark(açık, koyu)` ile tek satırda. Hazır Tailwind paleti kapatıldı; `text-neutral-600` gibi sınıflar artık renk üretmez.
- Yazı tipi: sistem fontu; indirilen font yok. `prefers-reduced-motion` destekleniyor.
- Tema varsayılan olarak sistemi izler. `ThemeSelect` ile Sistem / Açık / Koyu seçilir, `localStorage` içinde saklanır. 2.3'te navigasyona taşınacak.
- `public/theme-init.js` kayıtlı temayı ilk boyamadan önce uygular. Satır içi betik değil, Faz 3'teki CSP'de `'self'` yeterli olmalı.
- `src/app/design-tokens.test.ts`: iki temada metin (4.5) ve odak/kontrol kenarlığı (3) kontrastını denetler.
- Yeni paket eklenmedi.

| Kontrol | Sonuç |
|---|---|
| `npm run lint` | geçti |
| `npm run typecheck` | geçti |
| `npm test` | 54 test geçti |
| `npm run build` | geçti |
| `npm audit` | 0 açık |
| Tarayıcı, 360 px: sistem açık/koyu, elle seçim, yenileme sonrası kalıcılık | geçti |
| Tarayıcı, 360 px: taşma yok, seçim kutusu 44 px, klavye odağı görünür, konsol temiz | geçti |

`npm ci` tekrarlanmadı (bağımlılıklar değişmedi). Masaüstü genişliği 2.5'te denetlenecek.

## Alt faz 2.3, 2.4, 2.5: Faz 2 tamam

Tarih: 28 Aralık 2026

- 2.3: Ortak layout (`site-header`, ana içerik, alt bilgi, "İçeriğe geç" bağlantısı) ve ana sayfa. Menüde yalnızca var olan bölümler var; giriş ve talep bağlantıları o sayfalar yapılınca eklenecek. Durum rozeti `src/features/requests` altında.
- 2.4: `error.tsx`, `global-error.tsx`, `loading.tsx`, `not-found.tsx`. Hata ekranı ayrıntıyı göstermez, yalnızca sunucu loguyla eşleşen kodu verir.
- 2.5: Kabul testinde "İçeriğe geç" bağlantısının 24 px kaldığı görüldü, 44 px olarak düzeltildi.

| Kontrol | Sonuç |
|---|---|
| `npm ci` | geçti |
| `npm run lint` / `npm run typecheck` / `npm run build` | geçti |
| `npm test` | 54 test geçti |
| `npm audit` | 0 açık |
| 360 px ve 1280 px'te yatay taşma | yok |
| Klavye: menü sırası, görünür odak, içeriğe atlama | geçti |
| Olmayan adres | 404 sayfası, HTTP 404 |
| Geçici deneme: sunucu hatası, "Tekrar dene", yükleniyor iskeleti | geçti, hata metni sayfaya sızmadı |
| Geçici deneme: kök layout hatası | genel hata sayfası açıldı, koyu tema korundu |

Tarayıcı kontrolleri elle yapıldı; otomatik E2E Faz 15'te. Deneme dosyaları silindi. ESLint 9 "deprecated" ve Vitest ESM uyarıları sürüyor.
Not: `loading.tsx` yüzünden dinamik sayfalarda `notFound()` HTTP 200 dönebilir (Next.js davranışı); Faz 10'daki talep detayında dikkate alınmalı.

Faz 3 kullanıcı onayı bekliyor.

## Alt faz 3.1: Ortam değişkenlerinin doğrulanması

Tarih: 28 Aralık 2026

- Faz 2 yerel `main` branch'ine birleştirildi, `phase/03-env-guvenlik` açıldı.
- `src/lib/env.ts` (`server-only`): service role ve Upstash değerleri. `src/lib/public-env.ts`: tarayıcıya açık Supabase adresi ve anon anahtarı. Ortak doğrulama `src/lib/parse-env.ts` içinde, Zod ile.
- Doğrulama değer kullanılırken yapılır; hesaplar yokken build ve testler çalışır. Hata yalnızca değişken adını ve nedeni yazar, değeri yazmaz.
- `NEXT_PUBLIC_SUPABASE_ANON_KEY` alanına yanlışlıkla `service_role` / `sb_secret_` anahtarı konursa reddedilir.
- Zod'un `new Function` kullanan hızlandırıcısı `parse-env.ts` içinde kapatıldı (`jitless`). Bu modülü yüklemeden tarayıcıda Zod kullanan kod CSP uyarısı üretebilir; Faz 5 ve 8 formlarında dikkate alınmalı.

| Kontrol | Sonuç |
|---|---|
| `npm run lint` / `npm run typecheck` / `npm run build` | geçti (env değerleri yokken) |
| `npm test` | 59 test geçti |
| Geçici deneme: `env.ts` Client Component'te | build beklendiği gibi durdu |

## Alt faz 3.2: Sabit güvenlik başlıkları ve HTTPS

Tarih: 28 Aralık 2026

- `src/lib/security-headers.ts` ve `next.config.ts`: `X-Content-Type-Options`, `X-Frame-Options: DENY`, `Referrer-Policy`, `Permissions-Policy` tüm yanıtlarda. `poweredByHeader` kapalı.
- HSTS (1 yıl) yalnızca `x-forwarded-proto: https` olan isteklere eklenir. Alt alan adları ve preload, alan adı belli olunca Faz 16'da değerlendirilmeli.
- `src/proxy.ts`: üretimde HTTP ile gelen sayfa istekleri HTTPS'e 308 ile yönlenir; `localhost` ve `127.0.0.1` hariç. Uygulamanın önündeki sunucunun (Vercel) `x-forwarded-proto` göndermesi gerekir.

| Kontrol | Sonuç |
|---|---|
| `npm run lint` / `npm run typecheck` / `npm run build` | geçti |
| `npm test` | 62 test geçti |
| Üretim sunucusu, `curl`: ana sayfa, 404 ve `theme-init.js` | başlıklar var, `X-Powered-By` yok |
| `x-forwarded-proto` başlığı elle verilerek HSTS ve yönlendirme | geçti (gerçek HTTPS sunucusu Faz 16'da) |

## Alt faz 3.3: Nonce tabanlı CSP

Tarih: 28 Aralık 2026

- `src/proxy.ts` her istekte yeni nonce üretir; Next.js bunu kendi betiklerine ekler. Üretim politikasında `unsafe-inline`, `unsafe-eval` ve `*` yok.
- Nonce statik sayfaya eklenemediği için kök layout `connection()` çağırır; sayfalar artık istek anında üretilir ve CDN'de önbelleğe alınmaz.
- Geliştirmede yalnızca `style-src 'unsafe-inline'` eklenir. `unsafe-eval` orada da kapalı; bu yüzden `npm run dev` konsolunda React'in "eval() is not supported" bildirimi görünür, uygulama çalışır.
- Supabase adresi henüz izinli değil. Tarayıcıdan Supabase'e bağlanınca (`connect-src`) ve imzalı fotoğraf adreslerinde (`img-src`) yalnızca o proje adresi eklenmeli.

| Kontrol | Sonuç |
|---|---|
| `npm run lint` / `npm run typecheck` / `npm run build` | geçti |
| `npm test` | 64 test geçti |
| Tarayıcı, üretim derlemesi: ana sayfa, menü geçişi, 404 | CSP ihlali yok |
| Tarayıcı: koyu tema seçimi, yenileme sonrası kalıcılık | geçti |
| Geçici deneme: sayfa hatası, yükleniyor iskeleti, "Tekrar dene" | geçti |
| Geçici deneme: kök layout hatası | genel hata sayfası açıldı, koyu tema korundu |
| Sayfaya sonradan eklenen satır içi ve dış kaynaklı betik | ikisi de engellendi |

## Alt faz 3.4: Sunucu loglarında maskeleme

Tarih: 28 Aralık 2026

- Next.js yakalanmayan hatanın metnini olduğu gibi loga yazıyordu. `src/instrumentation.ts` üretimde sunucu başlarken `console` çıktısını `src/lib/redact.ts` üzerinden geçirir.
- Gizlenenler: gizli env değerleri, parola/token/anahtar alanları, `Authorization`, çerez, JWT, adres içi parola, e-posta, cep telefonu, T.C. kimlik no. Hata türü, yığın izi ve hata kodu kalır.
- Sınır: ad, öğrenci numarası ve serbest metin (talep açıklaması gibi) kalıpla tanınamaz; bunlar loga hiç verilmemeli. Geliştirme modunda maskeleme yok. `console` dışından yazılan çıktı kapsam dışı.

| Kontrol | Sonuç |
|---|---|
| `npm run lint` / `npm run typecheck` / `npm run build` | geçti |
| `npm test` | 78 test geçti |
| Geçici deneme, üretim sunucusu: hata metninde uydurma parola, e-posta ve env değeri | logda ve sayfada görünmedi |
| Geçici deneme, üretim sunucusu: eksik Upstash değerleri | logda değişken adlarıyla anlaşılır hata, sayfada genel mesaj |

## Alt faz 3.5: Kabul testi

Tarih: 28 Aralık 2026

| Kontrol | Sonuç |
|---|---|
| `npm ci --no-audit --prefer-offline` | geçti |
| `npm run lint` / `npm run typecheck` / `npm run build` | geçti (env değerleri yokken) |
| `npm test` | 78 test geçti |
| Tarayıcı, üretim derlemesi, 360 px: başlıklar, Açık/Sistem/Koyu tema, 404, taşma | geçti, CSP ihlali yok |
| Tarayıcı paketinde `SERVICE_ROLE` / `UPSTASH` adı | yok |
| Tüm Git geçmişinde anahtar kalıbı araması (`git log -p` + `grep`) | eşleşme yok; geçmişteki tek env dosyası `.env.example` |
| `npm audit` | çalıştırılmadı: paket listesini npm sunucusuna gönderir, kullanıcı onayı bekliyor. Bağımlılıklar Faz 2'den beri değişmedi |

- Geçmiş araması Gitleaks'in yerini tutmaz; "Secret taraması temiz" kriteri 3.6'ya kadar açık.
- 404 sayfasındaki "Ana sayfaya dön" tam sayfa yenileyerek açılıyor. Faz 3 öncesi sürümde de aynı; CSP ile ilgisi yok.

Kalan: 3.6, private GitHub deposu ve gönderim onayı bekliyor.

## Alt faz 3.6: CI'da Gitleaks, Faz 3 tamam

Tarih: 28 Aralık 2026

- `.github/workflows/secret-scan.yml`: her push ve pull request'te tüm Git geçmişini Gitleaks 8.30.1 ile tarar. İndirilen dosya SHA-256 ile doğrulanır, `actions/checkout` commit kimliğiyle sabittir, iş yalnızca okuma yetkisi alır.
- `main` ve `phase/03-env-guvenlik`, kullanıcı onayıyla private GitHub deposuna gönderildi. Gönderimden önce commit'lerdeki e-posta GitHub noreply adresiyle değiştirildi; commit kimlikleri bu yüzden değişti, içerik aynı kaldı.

| Kontrol | Sonuç |
|---|---|
| Gönderim öncesi deponun oturumsuz erişime kapalı olması | geçti |
| GitHub Actions: "Secret taraması" | yeşil (sonucu kullanıcı bildirdi) |
| `npm run lint` / `npm run typecheck` / `npm run build` / `npm test` | geçti, 78 test |

Faz 3 henüz `main`'e birleştirilmedi. Faz 4 kullanıcı onayını bekliyor.

## Alt faz 4.1: Veritabanı test altyapısı

Tarih: 28 Aralık 2026

- `phase/04-supabase-sema` branch'i `main`'den açıldı; çalışma alanı temizdi ve `main` GitHub ile aynıydı.
- `@electric-sql/pglite` 0.3.16 geliştirme bağımlılığı olarak kuruldu (gerekçe `CALISMA_PLANI.md` içinde). Daha yeni sürümler PostgreSQL 19 içeriyor; Supabase'e yakın olması için PostgreSQL 17.5 içeren son sürüm seçildi.
- `tests/db/test-db.ts`: boş veritabanı açar, Supabase'in hazır rollerini ve geniş varsayılan yetkilerini taklit eder, `supabase/migrations` altındaki dosyaları sırayla uygular.
- Sınır: Bu bir taklit. Auth, Data API ve Storage davranışı burada denenmez; gerçek proje 4.7'de denetlenecek.

Komut sonuçları 4.2 ile birlikte alındı.

## Alt faz 4.2: Enum'lar ve `profiles`

Tarih: 28 Aralık 2026

- İlk migration: rol, kategori, öncelik ve durum enum'ları, `updated_at` trigger'ı, `profiles` tablosu.
- `src/lib/db-enums.ts` enum'ların tek TypeScript karşılığı; durum rozeti de tipini buradan alır. Test, iki tarafın aynı olduğunu denetler.
- E-posta `profiles` içinde tekrarlanmaz. Ad boş bırakılabilir. Auth kullanıcısı silinince profil de silinir.
- RLS açık, politika yok. `anon` ve `authenticated` yetkileri ayrıca geri alındı; yalnızca `service_role` erişebilir. Yetkiler açık yazıldı, çünkü Supabase'in yeni tablolara verdiği varsayılan yetki projeye göre değişebiliyor.
- `tests/db/security.test.ts` tabloları kendisi bulur; RLS'siz veya yetkisi açık kalan yeni bir tablo eklenirse test kalır.

| Kontrol | Sonuç |
|---|---|
| `npm run lint` / `npm run typecheck` / `npm run build` | geçti (env değerleri yokken) |
| `npm test` | 93 test geçti |

## Alt faz 4.3: `requests`

Tarih: 28 Aralık 2026

- Başlık 5-120, açıklama 10-2000, konum 2-120 karakter; başta ve sonda boşluk kabul edilmez. Faz 8'deki Zod şeması aynı sınırları kullanmalı.
- Hesap silinince talep silinmez; `created_by` ve `assigned_to` boşalır. Bu yüzden `created_by` boş olabilir; talebin sahipsiz açılmasını Faz 6 politikası ve Faz 8 sunucu kodu engellemeli.
- Atanan kişinin personel olması henüz denetlenmiyor (Faz 11). Durum geçiş kuralları Faz 10'da.
- Dört liste sorgusu için dört indeks. Test, sorguların bu indeksleri kullanabildiğini denetler; gerçek veriyle hız ölçümü Faz 14'te.

| Kontrol | Sonuç |
|---|---|
| `npm run lint` / `npm run typecheck` / `npm run build` | geçti |
| `npm test` | 114 test geçti |

## Alt faz 4.4: `request_comments` ve `audit_log`

Tarih: 28 Aralık 2026

- Yorum 1-1000 karakter. Talep silinince yorumları da silinir; yazar silinince yorum kalır, yazar bilgisi boşalır. Düzenleme kapsamda olmadığı için yorumda `updated_at` yok.
- `audit_log` yalnızca eklenir: `service_role` bile güncelleyemez, silemez. Talep silinse de kaydı kalır.
- `audit_log.details` en fazla 2000 bayt; yalnızca değişen alanlar yazılmalı. Kişisel veri yazılmaması kod kuralıdır, veritabanı bunu tanıyamaz.
- Kayıtları yazan kod veya trigger henüz yok (Faz 11 ve 12).

| Kontrol | Sonuç |
|---|---|
| `npm run lint` / `npm run typecheck` / `npm run build` | geçti |
| `npm test` | 128 test geçti |

## Alt faz 4.5: `docs/DATABASE.md`

Tarih: 28 Aralık 2026

- Şema diyagramı, enum değerleri, metin sınırları, silme davranışı, erişim, indeksler ve yeni migration adımları yazıldı.
- Geliştirme ve üretim ayrı Supabase projeleri olacak; üretim projesi Faz 16'da açılacak.

Yalnızca belge değişti; kod komutları yeniden çalıştırılmadı.

## Alt faz 4.6: Uzak kontrol komutu ve yerel kabul testi

Tarih: 28 Aralık 2026

- `npm run db:check`: `.env.local` değerleriyle gerçek projeye bağlanır; tabloların varlığını, `anon` erişiminin reddini ve `audit_log`'un değiştirilemediğini denetler. Anahtar veya satır içeriği yazdırmaz, veri değiştirmez. `npm test` kapsamında değildir.
- `supabase/.temp` ve `supabase/.branches` Git dışında bırakıldı.
- CSP değişmedi: tarayıcı henüz Supabase'e bağlanmıyor.

| Kontrol | Sonuç |
|---|---|
| `npm ci` | geçti |
| `npm run lint` / `npm run typecheck` / `npm run build` | geçti (env değerleri yokken) |
| `npm test` | 128 test geçti; tüm migration'lar boş PostgreSQL 17.5'e sırayla uygulandı |
| `npm run db:check`, yerel sahte sunucu | doğru anahtarla geçti; yanlış anahtar ve eksik değerlerde beklendiği gibi kaldı |
| Tarayıcı paketinde `SERVICE_ROLE` / `pglite` | yok |
| Branch değişikliklerinde anahtar kalıbı araması | eşleşme yok |
| `npm audit` | çalıştırılmadı: paket listesini npm sunucusuna gönderir, kullanıcı onayı bekliyor. Bu fazda bir geliştirme paketi eklendi |

Kalan: 4.7. Gerçek Supabase projesine henüz bağlanılmadı.

## Alt faz 4.7: Supabase projesi, Faz 4 tamam

Tarih: 28 Aralık 2026

- Kullanıcının izniyle Supabase'de `KampusFix` organizasyonu açıldı; `kampusfix-dev` geliştirme projesi (Frankfurt, PostgreSQL 17) oluşturuldu. Veritabanı parolasını ve `.env.local` değerlerini kullanıcı girdi.
- Üç migration, kullanıcı onayıyla Supabase CLI 3.8.0 ile uygulandı. Bu sürümde `db push` varsayılan olarak yerel veritabanını hedefler; uzak proje için `--remote` gerekir.
- CLI, projeyi "production" diye etiketliyor; bu bizim geliştirme projemiz. Üretim projesi Faz 16'da ayrı açılacak.

| Kontrol | Sonuç |
|---|---|
| `db push --remote --dry-run`, uygulama sonrası | uygulanacak migration kalmadı |
| `migration list --remote` | üç migration yerelde ve uzakta aynı |
| `npm run db:check`, gerçek proje | 9 test geçti |
| Uzak yetki sorgusu (salt okunur) | `anon` ve `authenticated` yetkisiz; `service_role` için `audit_log` yalnızca okuma ve ekleme; RLS dört tabloda açık |
| `db advisors --remote` | uyarı veya hata yok, 12 bilgi notu |
| `npm run lint` / `npm run typecheck` / `npm run build` / `npm test` | geçti, 128 test |

Bilgi notları: 4 tabloda politika yok (bilerek, Faz 6'ya kadar), 6 indeks henüz kullanılmadı (tablolar boş), `request_comments.author_id` ve `audit_log.actor_id` indekssiz. Son ikisi yalnızca hesap silinirken aranıyor; gerekirse Faz 14'te ölçülüp eklenir.

Faz 4 `main`'e birleştirildi ve GitHub'a gönderildi (`main` ile `origin/main` aynı commit: `8996538`). Proje kalıcı klasöre taşındı: `C:\Users\kaan6\Projeler\KampusFix`. Scratch klasöründeki eski kopya artık kullanılmıyor.

Açık: `npm audit` kullanıcı onayı bekliyor.

## Alt faz 5.1: Supabase istemcisi ve oturum yenileme

Tarih: 28 Aralık 2026

- `main` temizdi ve GitHub ile aynıydı; `phase/05-auth` açıldı. `@supabase/ssr` 0.12.7 kuruldu (gerekçe `CALISMA_PLANI.md` içinde).
- `src/lib/supabase/server.ts`: Server Component ve Server Action için istemci. `refresh-session.ts`: `proxy.ts` içinde süresi dolan oturumu yeniler, yeni çerezi hem sayfaya hem tarayıcıya iletir.
- Oturum çerezi `httpOnly`, `SameSite=Lax`, üretimde `Secure`. Süresi 7 gün; her yenilemede uzar, yani 7 gün girilmezse oturum düşer.
- Tarayıcı Supabase'e bağlanmadığı için ayrı tarayıcı istemcisi yazılmadı, CSP değişmedi.
- Oturum çerezi olmayan ziyarette Supabase'e gidilmez; env değerleri boşken ana sayfa çalışır.
- `SITE_URL` değişkeni eklendi (`src/lib/env.ts`, `.env.example`). Yalnızca e-posta gönderen işlemlerde gerekir.
- `tests/auth/fake-supabase.ts`: Supabase Auth uçlarının yerel taklidi. Uygulama kodunu sınar, gerçek servisin davranışını kanıtlamaz.

| Kontrol | Sonuç |
|---|---|
| `npm run lint` / `npm run typecheck` / `npm run build` | geçti (env değerleri boşken) |
| `npm test` | 135 test geçti |

## Alt faz 5.2: Kayıt olunca profil açılması

Tarih: 28 Aralık 2026

- Yeni migration `20261228130000_create_profile_on_signup.sql`: `auth.users`'a satır eklenince `student` rolüyle profil açılır. İstekteki `role` ve ad okunmaz. Eski migration'lar değişmedi, RLS politikası eklenmedi.
- Fonksiyon `security definer`, `search_path` boş, çalıştırma yetkisi hiçbir role verilmedi.
- Migration'dan önce açılmış hesaplara da `student` profili eklenir; var olan profile dokunulmaz.
- Test yardımcısı artık profili elle açmıyor, trigger'ın açtığını güncelliyor.
- **Uzak projeye uygulanmadı**; 5.7'de kullanıcı onayıyla uygulanacak.

| Kontrol | Sonuç |
|---|---|
| `npm run lint` / `npm run typecheck` / `npm run build` | geçti (env değerleri boşken) |
| `npm test` | 139 test geçti |

## Alt faz 5.3: Kayıt

Tarih: 28 Aralık 2026

- `/kayit` ve `/kayit/onay`. Yalnızca e-posta ve parola istenir; istekteki başka alanlar (rol dahil) Supabase'e iletilmez.
- Parola 10 karakter ile 72 bayt arasında (üst sınır bcrypt'ten gelir). Doğrulama Zod ile sunucuda yapılır.
- Kayıtlı ve kayıtsız e-posta aynı yanıtı alır. "Hesap var", "e-posta gönderilemedi" ve "e-posta sınırı doldu" hataları da aynı yanıtı verir, çünkü bunlar hesabın varlığını belli edebilir. Loga yalnızca hata kodu yazılır.
- Onay bağlantısı oturum açmaz, giriş yapmaya yönlendirir. Böylece başkasının e-postasıyla açılan hesaba, e-posta sahibi farkında olmadan girmez.
- Sınır: Yanıt metni aynıdır, yanıt süresi eşitlenmedi. Süre farkından tahmin etmeyi rate limit (Faz 8) zorlaştıracak.

| Kontrol | Sonuç |
|---|---|
| `npm run lint` / `npm run typecheck` / `npm run build` | geçti (env değerleri boşken) |
| `npm test` | 155 test geçti |

## Alt faz 5.4: Giriş, çıkış ve korumalı sayfa

Tarih: 28 Aralık 2026

- `/giris`, menüde "Çıkış yap" ve korumalı `/panel`. Panel yalnızca hesabı gösterir, içeriği Faz 7'de.
- `src/lib/auth.ts`: `requireUser()` kimliği her istekte `supabase.auth.getUser()` ile doğrular. `proxy.ts` yalnızca ilk filtredir.
- Hesap yok, parola yanlış ve e-posta onaysız durumları aynı mesajı verir.
- Çıkış yalnızca o cihazdaki oturumu kapatır. Supabase'e ulaşılamasa da tarayıcıdaki çerez silinir.
- Supabase'e ulaşılamazsa kullanıcı çıkış yapmış sayılmaz; hata sayfası açılır.
- Uzaktan iptal edilen oturumda korumalı sayfa hemen kapanır, ama menüde "Panel" bağlantısı token'ın süresi dolana kadar kalabilir.

| Kontrol | Sonuç |
|---|---|
| `npm run lint` / `npm run typecheck` / `npm run build` | geçti (env değerleri boşken) |
| `npm test` | 168 test geçti: süresi dolan, iptal edilen ve içeriği değiştirilen oturum dahil |

## Alt faz 5.5: Parola sıfırlama

Tarih: 29 Aralık 2026

- `/parolami-unuttum` ve `/parola-yenile`. Kayıtlı ve kayıtsız e-posta aynı metni ve aynı çerezi alır.
- PKCE doğrulayıcısı kütüphanenin değil, uygulamanın `httpOnly` çerezinde (2 saat) durur. Kütüphane, e-posta sınırına takılan istekte çerezini siliyordu; bu yalnızca kayıtlı hesapta olduğu için hesabın varlığını belli ederdi.
- Sıfırlama oturumu yalnızca sunucuda, tek istek boyunca yaşar. Parola değişince bütün cihazlardaki oturumlar kapanır ve kullanıcı yeni parolayla giriş yapar.
- Kısıtlar: Bağlantı, istendiği tarayıcıda açılmalıdır. Açıldıktan sonra parolayı kaydetmek için yaklaşık 5 dakika vardır (Supabase kod süresi; gerçek projede denenmedi). Yanıt süresi 5.3'teki gibi eşitlenmedi.

| Kontrol | Sonuç |
|---|---|
| `npm run lint` / `npm run typecheck` / `npm run build` | geçti (env değerleri boşken) |
| `npm test` | 179 test geçti |

## Alt faz 5.6: Yerel kabul testi

Tarih: 29 Aralık 2026

- `npm run db:check` artık Auth ayarlarını (e-postayla kayıt açık, onay zorunlu, anonim giriş kapalı) ve her kullanıcının profili olduğunu da denetler. Veri değiştirmez, kullanıcı bilgisi yazdırmaz.

| Kontrol | Sonuç |
|---|---|
| `npm ci` | geçti |
| `npm run lint` / `npm run typecheck` / `npm run build` | geçti (env değerleri boşken) |
| `npm test` | 179 test geçti |
| `npm run db:check`, gerçek proje (salt okunur) | 11 test geçti. Projede henüz kullanıcı yoksa profil denetimi bir şey kanıtlamaz |
| Tarayıcı, üretim derlemesi, sahte Auth sunucusu: kayıt, onay, giriş, çıkış, parola sıfırlama | geçti, CSP ihlali ve konsol hatası yok |
| Tarayıcı: oturumsuz `/panel` | girişe yönlendi; `curl` ile HTTP 307 |
| 360 px: giriş, kayıt ve panelde yatay taşma | yok |
| Oturum çerezi `document.cookie` içinde | görünmüyor |
| Tarayıcı paketinde `SERVICE_ROLE` / `UPSTASH` / Supabase adresi | yok |
| Branch değişikliklerinde anahtar kalıbı araması | gerçek anahtar yok |
| `npm audit` | çalıştırılmadı, kullanıcı onayı bekliyor. Bu fazda `@supabase/ssr` ve bağımlılığı `cookie` eklendi |

Kalan: 5.7. Gerçek Supabase'de kayıt, e-posta ve trigger henüz denenmedi; migration uygulanmadı.

## Alt faz 5.7: Gerçek Supabase projesi, Faz 5 tamam

Tarih: 29 Aralık 2026

- `20261228130000_create_profile_on_signup.sql`, kullanıcı onayıyla `kampusfix-dev` projesine Supabase CLI 3.8.0 ile uygulandı.

| Kontrol | Sonuç |
|---|---|
| `db push --remote --dry-run`, uygulama öncesi | yalnızca bu migration bekliyordu |
| `migration list --remote` | dört migration yerelde ve uzakta aynı |
| Uzak trigger sorgusu (salt okunur) | trigger etkin, `search_path` boş, `anon` ve `authenticated` fonksiyonu çalıştıramıyor |
| `db advisors --remote` | sorun yok |
| `npm run db:check` | 11 test geçti (bir gerçek hesapla da) |
| Kullanıcı denemesi, üretim derlemesi, gerçek e-posta: kayıt, onay, giriş | geçti; hesap `student` rolüyle açıldı |
| Kullanıcı denemesi: parola sıfırlama ve yeni parolayla giriş | geçti; sonrasında tek açık oturum var, eskileri kapandı |

- Panelde Site URL ve Redirect URLs, `.env.local` içinde `SITE_URL` ayarlandı. En kısa parola (10) panelde kullanıcı tarafından ayarlandı, uzaktan denetlenmedi; uygulama bu kuralı kendisi de uygular.
- Oturum süresinin dolması gerçek projede beklenmedi; sahte sunucuyla otomatik test edildi.
- Hazır e-posta servisi yalnızca proje ekibine gönderir. Gerçek öğrenciler için Faz 16'dan önce kendi SMTP'miz gerekir.

Açık: `npm audit` kullanıcı onayı bekliyor. Faz 5, kullanıcı onayıyla `main`'e birleştirildi ve private GitHub deposuna gönderildi; öncesinde deponun oturumsuz erişime kapalı olduğu denetlendi. Faz 6 kullanıcı onayını bekliyor.

## Alt faz 6.1: `requireRole()`

Tarih: 29 Aralık 2026

- Çalışma alanı temizdi, `main` GitHub ile aynıydı; `phase/06-rol-rls` açıldı ve Faz 6 alt fazlara bölündü.
- `src/lib/auth.ts`: `requireRole("staff", "admin")` önce kimliği `getUser()` ile doğrular, sonra rolü `profiles` tablosundan okur. Token'daki veya istekteki rol bilgisine bakılmaz; alınan rol hemen geçersiz olur.
- Admin, personel yetkisini kendiliğinden almaz; izinli roller her yerde açıkça yazılır.
- Yetkisiz rol "bulunamadı" sayfasını görür. Rol okunamazsa yetki verilmez, hata sayfası açılır.
- Henüz hiçbir sayfa bunu kullanmıyor: rol okuma, 6.2'deki migration gerçek projeye uygulanana kadar çalışmaz. `/panel` şimdilik `requireUser()` ile açılır.

| Kontrol | Sonuç |
|---|---|
| `npm run lint` / `npm run typecheck` / `npm run build` | geçti (env değerleri boşken) |
| `npm test` | 188 test geçti |

## Alt faz 6.2: `profiles` politikaları

Tarih: 29 Aralık 2026

- Yeni migration `20261229100000_profiles_access.sql`. Eski migration'lar değişmedi.
- Öğrenci yalnızca kendi profilini, personel ayrıca çalışanları (atama için), admin herkesi görür. Personel öğrenci adlarını göremez; gerekirse Faz 11'de bilinçli olarak açılır.
- Herkes yalnızca kendi `full_name` alanını değiştirebilir. Rol alanına hiçbir kullanıcının yazma yetkisi yok; sunucu anahtarı (`service_role`) da profile doğrudan yazamaz.
- Rolü okuyan `private.current_user_role()`, Data API'ye kapalı `private` şemasındadır ve token'daki rol bilgisine bakmaz.
- `tests/db/security.test.ts` artık yetkilerin ve politikaların tam listesini denetler; fazladan verilen bir yetki testi düşürür.
- **Uzak projeye uygulanmadı**; 6.6'da kullanıcı onayıyla uygulanacak.

| Kontrol | Sonuç |
|---|---|
| `npm run lint` / `npm run typecheck` / `npm run build` | geçti (env değerleri boşken) |
| `npm test` | 223 test geçti |

## Alt faz 6.3: `requests` ve `request_comments` politikaları

Tarih: 29 Aralık 2026

- Yeni migration `20261229110000_requests_and_comments_access.sql`.
- Öğrenci yalnızca kendi talebini ve o talebin yorumlarını görür. Talebin sahibi ve yorumun yazarı istekten alınmaz, veritabanı oturumdan yazar.
- Öğrenci `status`, `assigned_to`, `created_by` gönderemez ve talebi güncelleyemez. Personel ve admin yalnızca durum, öncelik ve atamayı değiştirir; başlık, açıklama, konum, kategori ve sahip değişmez.
- Talep yalnızca personele veya admine atanabilir. Talep silme, yorum düzenleme ve yorum silme herkese kapalı.
- Senaryoya göre talebi yalnızca `student` açar; personel ve admin açamaz.
- Sınır: Durum geçiş sırası henüz denetlenmiyor (Faz 10), eşzamanlı güncelleme çakışması da (Faz 11). Rate limit uygulama katmanında olacak (Faz 8); kendi oturum anahtarını çıkaran bir öğrenci Data API'ye doğrudan talep yazarak onu atlayabilir. Faz 8'de veritabanı tarafında da sınır düşünülmeli.
- **Uzak projeye uygulanmadı.**

| Kontrol | Sonuç |
|---|---|
| `npm run lint` / `npm run typecheck` / `npm run build` | geçti (env değerleri boşken) |
| `npm test` | 273 test geçti |

## Alt faz 6.4: Denetim kaydı ve rol değiştirme

Tarih: 29 Aralık 2026

- Yeni migration `20261229120000_audit_and_role_change.sql`.
- `audit_log`'u yalnızca admin okur; hiçbir kullanıcı ekleyemez, değiştiremez, silemez. Durum, öncelik, atama ve rol değişikliklerini trigger yazar; kişi ve alanlar istekten alınmaz, talep metni yazılmaz.
- Rol değiştirmenin uygulamadaki tek yolu `change_user_role()`. Yalnızca sunucu anahtarı çağırabilir; işlemi yapanın admin olduğunu veritabanı yeniden denetler. Admin kendi rolünü değiştiremez, böylece sistem adminsiz kalmaz.
- `src/features/admin/change-user-role.ts`: `requireRole("admin")` ve Zod kontrolünden sonra bu fonksiyonu çağırır. Hiçbir adrese bağlı değil; ekranı Faz 12'de.
- `src/lib/supabase/admin.ts`: sunucu anahtarını kullanan tek istemci.
- Sınır: İki adminin aynı anda birbirinin yetkisini alması satır kilidiyle engellenir; test veritabanı tek bağlantılı olduğu için bu yarış denenemedi.

| Kontrol | Sonuç |
|---|---|
| `npm run lint` / `npm run typecheck` / `npm run build` | geçti (env değerleri boşken) |
| `npm test` | 315 test geçti |

## Alt faz 6.5: Belgeler ve yerel kabul testi

Tarih: 29 Aralık 2026

- `docs/DATABASE.md`: rol ve işlem bazında yetki tablosu, denetim kaydı, rol değiştirme ve ilk adminin atanması.
- `npm run db:check` artık sunucu anahtarının profile doğrudan yazamadığını ve rol değiştirme işleminin yetkisiz çağrılamadığını da denetler. Gerçek projedeki sonucu 6.6'da.

| Kontrol | Sonuç |
|---|---|
| `npm run lint` / `npm run typecheck` / `npm run build` | geçti (env değerleri boşken) |
| `npm test` | 315 test geçti; bunların 136'sı Faz 6'da eklendi. `anon`, `student`, `staff` ve `admin` için ret denemeleri var |
| Üretim derlemesi, env değerleri boşken | ana sayfa 200, oturumsuz `/panel` girişe yönlendi (HTTP 307) |
| CSP başlığı | `unsafe-eval` ve `*` yok |
| Tarayıcı paketinde `SERVICE_ROLE` / `UPSTASH` / `change_user_role` | yok |
| Branch değişikliklerinde anahtar kalıbı araması | eşleşme yok |
| Eski dört migration ve paket dosyaları | değişmedi |
| `npm ci` | çalıştırılmadı; paketler değişmedi |
| `npm audit` | çalıştırılmadı, kullanıcı onayı bekliyor |

Kalan: 6.6. Üç yeni migration gerçek Supabase projesine uygulanmadı, branch GitHub'a gönderilmedi.

## Alt faz 6.6: Gerçek Supabase projesi

Tarih: 29 Aralık 2026

- Üç yeni migration, kullanıcı onayıyla `kampusfix-dev` projesine Supabase CLI 3.8.0 ile uygulandı.

| Kontrol | Sonuç |
|---|---|
| `db push --remote --dry-run`, uygulama öncesi | yalnızca üç yeni migration bekliyordu |
| `migration list --remote` | yedi migration yerelde ve uzakta aynı |
| `npm run db:check` | 13 test geçti |
| Uzak yetki sorgusu (salt okunur) | politikalar ve yetkiler yerel testteki listeyle aynı; RLS'siz tablo yok, `anon` yetkisiz, trigger'lar etkin |
| `db advisors --remote` | 1 uyarı: sızdırılmış parola koruması kapalı (Supabase panel ayarı, bu migration'lardan bağımsız) |
| Gerçek öğrenci oturumuyla okuma ve yazma | denenmedi; CLI'ın salt okunur modu rol değiştirmeye izin vermiyor. Davranış yerel PostgreSQL'de test edildi |

- Aynı anda çalışan iki CLI komutu birbirinin geçici giriş parolasını geçersiz kılabiliyor; `db push` tek başına çalıştırılmalı.

Açık: ilk admin henüz atanmadı (adımı `docs/DATABASE.md` içinde), `npm audit` kullanıcı onayı bekliyor.

Faz 6, kullanıcı onayıyla `main`'e birleştirildi ve GitHub'a gönderildi; öncesinde deponun oturumsuz erişime kapalı olduğu denetlendi. Kullanıcı kararı (29.12.2026): sonraki fazlarda `kampusfix-dev` projesine migration uygulamak ve `main`'e birleştirip göndermek için ayrıca onay sorulmaz; testler ve private kontrolü önce geçmelidir.

## Alt faz 7.1: Öğrencinin talep sorguları

Tarih: 29 Aralık 2026

- `main` temizdi ve GitHub ile aynıydı; `phase/07-ogrenci-paneli` açıldı, Faz 7 alt fazlara bölündü. Yeni paket ve migration yok.
- `src/features/requests/own-requests.ts`: öğrencinin talep listesi (20'şerli) ve özeti. Fonksiyonlar kullanıcı kimliği almaz; `requireRole("student")` ile oturumdan okur ve sorguya sahip filtresi ekler.
- `request-filter.ts`: adresten yalnızca `durum` ve `sayfa` okunur, Zod ile denetlenir; geçersiz değer varsayılana döner.
- Sahte sunucu talep tablosunda RLS'yi bilerek taklit etmez. Uygulama sahip filtresini unutursa başkasının talebi döner ve test düşer. RLS'nin kendisi `tests/db` altında test edilir.

| Kontrol | Sonuç |
|---|---|
| `npm run lint` / `npm run typecheck` / `npm run build` | geçti (env değerleri boşken) |
| `npm test` | 336 test geçti |

## Alt faz 7.2: Öğrenci ana paneli

Tarih: 29 Aralık 2026

- `/panel`: açık talepler (son güncellenen 5 kayıt ve toplam sayı), son sonuçlananlar, "Yeni talep" ve bütün taleplere bağlantı. Personel ve admin kısa bir bilgi metni görür.
- Panel sayfalarının ortak menüsü eklendi. Menü yetki vermez; her sayfa `requireRole()` çağırır.
- Yükleniyor durumunda iskelet, boş durumda açıklama, hatada menü yerinde kalarak "Tekrar dene" gösterilir.
- `/panel/talepler/yeni` yalnızca formun yakında açılacağını söyler; form Faz 8'de.

| Kontrol | Sonuç |
|---|---|
| `npm run lint` / `npm run typecheck` / `npm run build` | geçti (env değerleri boşken) |
| `npm test` | 337 test geçti |

## Alt faz 7.3: Taleplerim

Tarih: 29 Aralık 2026

- `/panel/talepler`: durum süzgeci (Tümü, Yeni, Devam ediyor, Çözüldü, Kapandı) ve 20'şerli sayfalar. İkisi de adreste durur; bağlantılar JavaScript olmadan da çalışır.
- Süzgeç değişince birinci sayfaya dönülür. Boş liste, sonuçsuz süzgeç ve boş sayfa için ayrı metin var.
- `tests/auth/panel-access.test.ts`: panel sayfaları oturumsuz açılmaz; öğrenci sayfaları personele ve admine "bulunamadı" verir, adresteki rol bilgisi sonucu değiştirmez.

| Kontrol | Sonuç |
|---|---|
| `npm run lint` / `npm run typecheck` / `npm run build` | geçti (env değerleri boşken) |
| `npm test` | 345 test geçti |

## Alt faz 7.4: Profil

Tarih: 29 Aralık 2026

- `/panel/profil`: e-posta, hesap türü ve kayıt tarihi gösterilir; yalnızca ad soyad düzenlenir. Ad boş kaydedilirse silinir.
- `updateProfile` istekten tek alan okur. İstekle gelen rol, kimlik ve diğer alanlar veritabanına iletilmez; kolon yetkisi de aynı kuralı uygular (`tests/db/rls-profiles.test.ts`).
- Ad 2-100 karakterdir; satır sonu, görünmez ve yazı yönünü değiştiren karakterler reddedilir. Veritabanı hatasında genel mesaj gösterilir, loga yalnızca hata kodu yazılır.
- Etiketli giriş alanı `src/components/ui/text-field.tsx` dosyasına taşındı; giriş ve profil formları ortak kullanır.

| Kontrol | Sonuç |
|---|---|
| `npm run lint` / `npm run typecheck` / `npm run build` | geçti (env değerleri boşken) |
| `npm test` | 360 test geçti |

## Alt faz 7.5: Yerel kabul testi

Tarih: 29 Aralık 2026

Tarayıcı denemesi üretim derlemesi, sahte sunucu ve uydurma hesaplarla yapıldı; gerçek projeye bağlanılmadı.

| Kontrol | Sonuç |
|---|---|
| `npm run lint` / `npm run typecheck` / `npm run build` | geçti (env değerleri boşken) |
| `npm test` | 360 test geçti; 45'i Faz 7'de eklendi |
| 360 px: özet, liste, profil | yatay taşma ve 44 px'ten küçük düğme yok (liste sayfasında ölçüldü); 120 harflik boşluksuz başlık satıra bölünüyor |
| 1280 px: liste ve yeni talep sayfası | geçti |
| Süzgeç, sonraki sayfa, boş hesap, sonuçsuz süzgeç, olmayan sayfa | geçti |
| Adrese başka kullanıcı kimliği ve rol yazma | sonuç değişmedi, başkasının talebi görünmedi |
| Profil formuna gizli `role` ve `id` alanı ekleme | yalnızca ad değişti |
| Personel hesabıyla `/panel/talepler` | "Sayfa bulunamadı" |
| Talep okuması bozukken `/panel` | hata ekranı açıldı, menü yerinde kaldı, teknik ayrıntı görünmedi |
| Oturumsuz `/panel/profil` | girişe yönlendi (HTTP 307) |
| CSP başlığı | `unsafe-eval` ve `*` yok |
| Tarayıcı paketinde `SERVICE_ROLE` / `UPSTASH` / `change_user_role` | yok |
| Migration ve paket dosyaları | değişmedi |
| `npm audit` | çalıştırılmadı, kullanıcı onayı bekliyor |

## Alt faz 7.6: Gerçek proje denetimi, Faz 7 tamam

Tarih: 29 Aralık 2026

- Faz 7 yeni migration içermediği için gerçek projeye bir şey uygulanmadı.

| Kontrol | Sonuç |
|---|---|
| `db push --remote --dry-run` | `kampusfix-dev` güncel, bekleyen migration yok |
| `npm run db:check` | 13 test geçti |
| Deponun oturumsuz erişimi | kapalı (HTTP 404) |
| Yeni ekranların gerçek hesapla denenmesi | yapılmadı; ekranlar sahte sunucuyla, erişim kuralları yerel PostgreSQL'de test edildi |

Açık: ilk admin henüz atanmadı, `npm audit` kullanıcı onayı bekliyor.

Faz 7 `main`'e birleştirildi ve GitHub'a gönderildi (29.12.2026 tarihli kalıcı onayla).

## Alt faz 8.1: Doğrulama kuralları

Tarih: 29 Aralık 2026

- `main` temizdi ve GitHub ile aynıydı; `phase/08-talep-olusturma` açıldı, Faz 8 alt fazlara bölündü.
- `src/features/requests/schemas.ts`: kategori, konum, başlık, açıklama ve öncelik için tek Zod şeması. Tarayıcı ve sunucu aynı şemayı kullanacak.
- Uzunluklar veritabanıyla aynı. Yalnızca boşluk, görünmez karakter veya noktalama içeren metin ile denetim ve yazı yönü karakterleri reddedilir.
- Formda olmayan alan (`created_by`, `status`, `assigned_to` gibi) gelirse istek tümden reddedilir. HTML ve SQL metni değiştirilmez, düz veri olarak geçer.

| Kontrol | Sonuç |
|---|---|
| `npm run lint` / `npm run typecheck` / `npm run build` | geçti (env değerleri boşken) |
| `npm test` | 374 test geçti |

## Alt faz 8.2: Gönderim numarası ve günlük sınır

Tarih: 29 Aralık 2026

- Yeni migration: `20261229130000_request_submission_and_daily_limit.sql`. Eski migration'lar değişmedi, veri silinmiyor.
- `requests.submission_id`: aynı kullanıcı aynı numarayla ikinci talep açamaz.
- Günlük sınır: kullanıcı kendi oturumuyla 24 saatte en çok 20 talep açar. Uygulamayı atlayıp Supabase'e doğrudan yazan istek de bu sınıra takılır.
- Testler: ikinci gönderim, başka öğrencinin aynı numarası, yirmi birinci talep, toplu ekleme, 24 saatten eski talepler, HTML ve SQL metni.
- Test veritabanı tek bağlantılıdır; gerçekten aynı anda gelen iki eklemenin sıraya girmesi (kilit) yerelde sınanmadı.

| Kontrol | Sonuç |
|---|---|
| `npm run lint` / `npm run typecheck` / `npm run build` | geçti (env değerleri boşken) |
| `npm test` | 381 test geçti |

## Alt faz 8.3: İstek sınırlama

Tarih: 29 Aralık 2026

- `src/lib/rate-limit.ts`: 15 dakikalık ortak sayaç. Giriş, kayıt, parola sıfırlama isteği ve yeni parola kaydı sınırlı; talep sınırı 8.4'te bağlanacak. Sınırların tablosu `docs/SECURITY.md` içinde.
- Yeni paket yok: Upstash'in HTTP arayüzüne `fetch` ile bağlanılır, en çok 1 saniye beklenir.
- Servis yoksa, yanlış yanıt verirse veya geç kalırsa aynı sınırlar sunucu belleğinde sayılır ve loga 15 dakikada bir uyarı düşer. Gerekçesi `CALISMA_PLANI.md` Faz 8 kararlarında.
- Sınıra takılan istek Supabase'e gitmez. Yanıt, hesap olsa da olmasa da aynıdır. Servise IP ve e-posta açık yazılmaz.
- Testler sahte sayaç servisiyle yapıldı; gerçek Upstash hesabı henüz yok.

| Kontrol | Sonuç |
|---|---|
| `npm run lint` / `npm run typecheck` / `npm run build` | geçti (env değerleri boşken) |
| `npm test` | 399 test geçti |

## Alt faz 8.4: Talep kaydı

Tarih: 29 Aralık 2026

- `src/features/requests/actions.ts`: `createRequest` önce öğrenci rolünü denetler, sonra formu doğrular, sonra isteği sayar ve kaydeder. Sahip, durum ve atama istekten okunmaz.
- Formda olmayan alan (`created_by`, `status`, `assigned_to`, `role` gibi) gelirse istek reddedilir ve veritabanına ulaşmaz.
- Aynı form aynı anda veya art arda gönderilirse tek talep açılır, hepsi başarı görür. Aynı numarayla farklı içerik gelirse kullanıcı uyarılır ve yeni numarayla yeniden gönderebilir.
- 15 dakikada en çok 5 talep. Sınıra takılan, geçersiz veya hata alan gönderimde yazılanlar korunur. Loga talep içeriği yazılmaz.

| Kontrol | Sonuç |
|---|---|
| `npm run lint` / `npm run typecheck` / `npm run build` | geçti (env değerleri boşken) |
| `npm test` | 419 test geçti |

## Alt faz 8.5: Talep formu

Tarih: 29 Aralık 2026

- `/panel/talepler/yeni` artık talep formu: kategori, konum, başlık, açıklama, öncelik. Yanlış alanlar göndermeden önce tarayıcıda gösterilir; asıl denetim sunucudadır. Form JavaScript kapalıyken de çalışır.
- Hatada odak ilk hatalı alana, alana bağlı olmayan sorunda mesaja gider. Yazılanlar ve seçimler korunur. Gönderirken düğme kapanır.
- Talep açılınca `Taleplerim` sayfasında bildirim görünür ve odak ona gider.
- Etiketli çok satırlı alan ve seçim listesi `src/components/ui/text-field.tsx` dosyasına eklendi.

| Kontrol | Sonuç |
|---|---|
| `npm run lint` / `npm run typecheck` / `npm run build` | geçti (env değerleri boşken) |
| `npm test` | 419 test geçti |

## Alt faz 8.6: Yerel kabul testi

Tarih: 29 Aralık 2026

Deneme üretim derlemesi, sahte Supabase, sahte sayaç servisi ve uydurma hesaplarla yapıldı; gerçek projeye bağlanılmadı.

| Kontrol | Sonuç |
|---|---|
| `npm run lint` / `npm run typecheck` / `npm run build` | geçti (env değerleri boşken) |
| `npm test` | 419 test geçti; 59'u Faz 8'de eklendi |
| 360 px: boş form, hatalı form, başarı bildirimi | yatay taşma ve 44 px'ten küçük alan yok |
| 1280 px: talep formu | geçti |
| Art arda üç tıklama; JavaScript'siz aynı anda iki gönderim | tek talep açıldı |
| Gizli `status` ve `created_by` alanı ekleme | reddedildi, kayıt açılmadı |
| Veritabanı hatası | genel mesaj göründü; yazılanlar korundu, aynı formla yeniden gönderim tek talep açtı |
| HTML ve SQL metni | listede düz metin olarak göründü, çalışmadı |
| Sık talep; sayaç servisi bozukken sık talep | altıncı istek kaydedilmedi |
| Aynı hesaba art arda yanlış parola | on birinci deneme durduruldu |
| Personel, oturumsuz ve başka siteden gönderim | kayıt açılmadı (404, girişe yönlendirme, 500) |
| CSP | `unsafe-eval` ve `*` yok, formda ihlal oluşmadı |
| Tarayıcı paketinde `SERVICE_ROLE` / `UPSTASH` | yok |
| Paket dosyaları | değişmedi |
| `npm audit` | çalıştırılmadı, kullanıcı onayı bekliyor |

## Alt faz 8.7: Gerçek Supabase projesi, Faz 8 tamam

Tarih: 29 Aralık 2026

- Yeni migration, kalıcı onayla `kampusfix-dev` projesine Supabase CLI 3.8.0 ile uygulandı.

| Kontrol | Sonuç |
|---|---|
| `db push --remote --dry-run`, uygulama öncesi | yalnızca yeni migration bekliyordu |
| `migration list --remote` | sekiz migration yerelde ve uzakta aynı |
| `npm run db:check` | 14 test geçti (biri yeni kolon için) |
| Uzak yetki sorgusu (salt okunur) | öğrenci yalnızca beş form alanını ve `submission_id` yazabilir; günlük sınır trigger'ı ve benzersiz indeks etkin, `anon` yetkisiz |
| `npm run lint` / `npm run typecheck` / `npm run build` / `npm test` | geçti (env değerleri boşken, 419 test) |
| Deponun oturumsuz erişimi | kapalı (HTTP 404) |
| Gerçek hesapla talep açma | yapılmadı; form sahte sunucuyla, veritabanı kuralları yerel PostgreSQL'de test edildi |
| Gerçek Upstash servisi | denenmedi; hesap yok, bellek sayacı devrede |

Açık: Upstash hesabı (yayından önce gerekli), ilk admin ataması, `npm audit` onayı.

Faz 8 `main`'e birleştirildi ve GitHub'a gönderildi (29.12.2026 tarihli kalıcı onayla).

## Alt faz 9.1: Fotoğraf deposu ve kuralları

Tarih: 29 Aralık 2026

- `main` temizdi ve GitHub ile aynıydı; `phase/09-fotograf-yukleme` açıldı, Faz 9 alt fazlara bölündü.
- Yeni migration: `20261229140000_request_photos.sql`. Private `request-photos` deposu, `request_photos` tablosu ve `requests.photo_id`. Eski migration'lar değişmedi, veri silinmiyor.
- Fotoğrafı talebi görebilen görür. Kullanıcı oturumuyla depoya yazma, silme ve ad değiştirme kapalı; yalnızca sunucu yükler.
- Öğrenci başkasının fotoğrafını talebine bağlayamaz, aynı fotoğraf iki talepte kullanılamaz.
- Testler yerel PostgreSQL'de, Supabase depolama tablolarının taklidiyle yapıldı.

| Kontrol | Sonuç |
|---|---|
| `npm run lint` / `npm run typecheck` / `npm run build` | geçti (env değerleri boşken) |
| `npm test` | 438 test geçti |

## Alt faz 9.2: Fotoğraf denetimi

Tarih: 29 Aralık 2026

- `src/features/requests/photo-rules.ts`: izinli türler (JPEG, PNG, WebP), 3 MB sınırı ve dosya imzası. Tarayıcı ve sunucu ortak kullanır.
- `src/features/requests/process-photo.ts`: bildirilen tür ile imza aynı olmalı. Görüntü açılıp en çok 1600 px WebP olarak yeniden yazılır; EXIF (konum, cihaz) ve dosyanın sonuna eklenmiş içerik kalmaz.
- `sharp` 0.35.6 doğrudan bağımlılık oldu. Next.js ile zaten kuruluydu; aynı sürüm sabitlendi. Gerekçesi `CALISMA_PLANI.md` Faz 9 kararlarında.
- Testler: SVG, uzantısı değişmiş program ve HTML, GIF, boş, yarım, bozuk, 3 MB'ı bir bayt aşan ve açılınca aşırı büyüyen dosya reddedilir.

| Kontrol | Sonuç |
|---|---|
| `npm run lint` / `npm run typecheck` / `npm run build` | geçti (env değerleri boşken) |
| `npm test` | 457 test geçti |

## Alt faz 9.3: Yükleme akışı ve imzalı adres

Tarih: 29 Aralık 2026

- `createRequest` isteğe bağlı fotoğraf alır: önce öğrenci rolü, sonra form ve dosya denetimi, sonra sayaç, sonra depo ve talep kaydı. 15 dakikada en çok 10 fotoğraf.
- `src/features/requests/photo-storage.ts`: kayıt dosyadan önce açılır. Talep kaydedilemezse fotoğraf hemen silinir; işlem yarıda kesilirse dosya bir saat sonraki ilk yüklemede silinir.
- Talebin yanıtı kaybolursa fotoğrafa dokunulmaz, çünkü talep açılmış olabilir. Tekrar gönderim ikinci talep veya dosya bırakmaz.
- `/panel/talepler/<id>/foto`: sahibi, personel ve yönetici 60 saniyelik imzalı adrese yönlenir. Başkası "bulunamadı" görür.
- Testler sahte Supabase ile yapıldı: başkasının fotoğrafı, personel ve oturumsuz yükleme, büyük, yanlış, bozuk ve uzantısı değişmiş dosya, sınır, çift gönderim, depo ve veritabanı hatası.

| Kontrol | Sonuç |
|---|---|
| `npm run lint` / `npm run typecheck` / `npm run build` | geçti (env değerleri boşken) |
| `npm test` | 489 test geçti |

## Alt faz 9.4: Fotoğraf seçimi ve gösterimi

Tarih: 29 Aralık 2026

- Talep formunda isteğe bağlı fotoğraf alanı: tür, boyut ve gizlilik ipucu, kaldırma düğmesi, alana bağlı hata mesajı. Hatada seçilen fotoğraf korunur.
- Büyük fotoğraf tarayıcıda en çok 1600 px'e küçültülür; telefon fotoğrafları 3 MB sınırını çoğu zaman aşar. Asıl denetim yine sunucudadır.
- `Taleplerim` kartında "Fotoğraf" bölümü; açılmadan görsel indirilmez. Faz 10'da `RequestPhoto` talep detayında kullanılacak.
- CSP `img-src`: site ve Supabase'in yalnızca imzalı fotoğraf adresi. İstek gövdesi sınırı 1 MB'tan 3,5 MB'a çıktı; Next.js bunu bütün formlar için tek değer olarak tutar.

| Kontrol | Sonuç |
|---|---|
| `npm run lint` / `npm run typecheck` / `npm run build` | geçti (env değerleri boşken) |
| `npm test` | 490 test geçti |

## Alt faz 9.5: Yerel kabul testi

Tarih: 29 Aralık 2026

Deneme üretim derlemesi, sahte Supabase, sahte sayaç servisi, uydurma hesaplar ve sistemdeki Edge ile yapıldı; gerçek projeye bağlanılmadı.

| Tarayıcı denemesi | Sonuç |
|---|---|
| 360 px ve 1280 px: form, hata, liste, açılan fotoğraf | yatay taşma ve 44 px'ten küçük alan yok |
| 3,4 MB, 2400 px fotoğraf | tarayıcıda 1 MB'a küçüldü, 1600 px WebP olarak saklandı, EXIF yok |
| Eksik alan ve depo hatası | yazılanlar ve seçilen fotoğraf korundu; yeniden gönderim tek talep ve tek dosya açtı |
| Art arda üç tıklama | tek talep, tek dosya |
| Bozuk dosya, adı `.jpg` yapılmış program, 3,2 MB dosya (tarayıcı denetimi olmadan) | sunucu reddetti, talep açılmadı |
| 6 MB istek (tarayıcı denetimi olmadan) | Next.js reddetti; kullanıcı biçimsiz bir hata sayfası görür |
| Başka öğrenci, personel, oturumsuz: fotoğraf adresi | 404, açıldı, girişe yönlendirme |
| Personel, oturumsuz ve başka siteden fotoğraflı gönderim | talep, kayıt ve dosya oluşmadı |
| CSP | `unsafe-eval` ve `*` yok, ihlal oluşmadı |
| Tarayıcı paketinde gizli anahtar adı | yok |

JavaScript tamamen kapalıysa panel sayfaları yükleniyor iskeletinde kalır (`src/app/panel/loading.tsx`, Faz 7'den beri). Faz 8.5'teki "JavaScript kapalıyken de çalışır" notu yalnızca sunucuya giden istek için doğrudur; bu denemede gizli içerik elle açıldı.

| Kontrol | Sonuç |
|---|---|
| `npm run lint` / `npm run typecheck` / `npm run build` | geçti (env değerleri boşken) |
| `npm test` | 490 test geçti |

## Alt faz 9.6: Gerçek Supabase projesi, Faz 9 tamam

Tarih: 29 Aralık 2026

- Yeni migration, kalıcı onayla `kampusfix-dev` projesine Supabase CLI 3.8.0 ile uygulandı. Öncesinde depo ve talep tablosu boştu.

| Kontrol | Sonuç |
|---|---|
| `db push --remote --dry-run` | önce yalnızca yeni migration bekliyordu, sonra bekleyen kalmadı |
| `npm run db:check` | 19 test geçti (5'i yeni) |
| Uzak yetki sorgusu (salt okunur) | depo özel, 3 MB, yalnızca WebP; depoda tek kural okuma, kullanıcıya yazma kuralı yok; fotoğraf kayıtları `anon` ve kullanıcıya kapalı |
| `db advisors --remote` | 1 uyarı: sızdırılmış parola koruması kapalı (Faz 6'dan beri biliniyor) |
| `npm run lint` / `npm run typecheck` / `npm run build` / `npm test` | geçti (env değerleri boşken, 490 test) |
| Deponun oturumsuz erişimi | kapalı (HTTP 404) |
| Gerçek depoya dosya yükleme, silme ve imzalı adres | denenmedi; sahte sunucuyla ve kurallar yerel PostgreSQL'de sınandı |

Açık: gerçek hesapla fotoğraf denemesi, fotoğraf saklama süresi, Upstash hesabı, ilk admin ataması, `npm audit` onayı.

Faz 9 `main`'e birleştirildi ve GitHub'a gönderildi (29.12.2026 tarihli kalıcı onayla).

## Alt faz 10.1: Durum geçişleri, yorum kuralları ve kısıtlı okuma

Tarih: 29 Aralık 2026

- `main` temizdi ve GitHub ile aynıydı; `phase/10-talep-detayi` açıldı, Faz 10 alt fazlara bölündü.
- Yeni migration: `20261229150000_request_detail.sql`. Eski migration'lar değişmedi, veri silinmiyor. Gerekçesi dosyanın başında.
- Durum yalnızca izinli geçiş tablosuna göre değişir; kural sunucu anahtarı için de geçerlidir. Uygulamadaki liste (`status-transitions.ts`) testte veritabanıyla karşılaştırılır.
- Kapalı talebe yorum yazılamaz, aynı yorum iki kez kaydedilmez, öğrenci günde en çok 100 yorum yazar.
- Yorum ve geçmiş iki veritabanı fonksiyonundan sayfalı okunur; öğrenciye personelin adı veya kimlik numarası gelmez. `audit_log` yine yalnızca yöneticiye açık.
- `request_comments.author_id` ve `requests.assigned_to` artık kullanıcı oturumuyla okunamaz. Bunları okuyan 7 eski test yeni kurala göre düzeltildi.

| Kontrol | Sonuç |
|---|---|
| `npm run lint` / `npm run typecheck` / `npm run build` | geçti (env değerleri boşken) |
| `npm test` | 524 test geçti |

## Alt faz 10.2: Detay, yorum ve geçmiş okuma, durum değiştirme

Tarih: 29 Aralık 2026

- `request-detail.ts`: talebi sahibi, personel ve yönetici okur. Başkasının, olmayan ve bozuk kimlikli talep aynı "bulunamadı" sonucunu verir. Yorumlar 20'şer, geçmiş 10'ar kayıt gelir.
- `change-request-status.ts`: yalnızca personel ve yönetici, yalnızca izinli geçiş. Durum bu arada değiştiyse üzerine yazmaz. Düğmesi Faz 11'de; şimdilik hiçbir ekrana bağlı değil.
- Sahte Supabase'e yorum, geçmiş ve durum güncelleme eklendi.

| Kontrol | Sonuç |
|---|---|
| `npm run lint` / `npm run typecheck` / `npm run build` | geçti (env değerleri boşken) |
| `npm test` | 556 test geçti |

## Alt faz 10.3: Yorum ekleme

Tarih: 29 Aralık 2026

- `addComment`: önce oturum ve talebi görme yetkisi, sonra form denetimi, talebin durumu, istek sınırı ve kayıt. Yazar formdan alınmaz; formda olmayan bir alan gelirse istek reddedilir.
- Yorum 1-1000 karakter ve en az bir harf veya rakam. 15 dakikada en çok 15 yorum. HTML düz metin olarak saklanır.
- Aynı form tekrar gelirse ikinci yorum açılmaz. Yanıt kaybolduysa veya talep bu arada kapandıysa da kaydedilmiş yorumun tekrarı başarı sayılır.
- Testler: başkasının talebi, oturumsuz istek, sahte yazar, boş, uzun ve HTML yorum, kapalı talep, sınır, çift gönderim, veritabanı hatası.

| Kontrol | Sonuç |
|---|---|
| `npm run lint` / `npm run typecheck` / `npm run build` | geçti (env değerleri boşken) |
| `npm test` | 586 test geçti |

## Alt faz 10.4: Talep detayı ekranı

Tarih: 29 Aralık 2026

- `/panel/talepler/<id>`: talep bilgileri, fotoğraf, yorum formu, yorumlar ve durum geçmişi. Listedeki başlık buraya açılır; `RequestPhoto` listeden detaya taşındı.
- Kapalı talepte form yerine açıklama görünür. Personele, yorumunu talep sahibinin de gördüğü ve personele özel not olmadığı yazılır.
- Yorum ve geçmiş sayfaları birbirinden bağımsız ilerler; yorum formu ilk sayfadadır.
- Yükleniyor iskeleti üst klasörlerden sayfaların kendi klasörlerine taşındı. Üstteyken bulunamayan talep 404 sayfasını 200 koduyla açıyordu; şimdi kod da 404. Bunun için özet ve liste sayfaları `(ozet)` ve `(liste)` klasörlerine girdi, adresleri değişmedi.
- Bunun bedeli: listeden detaya geçerken iskelet görünmez, eski sayfa detay hazır olana kadar ekranda kalır.

| Kontrol | Sonuç |
|---|---|
| `npm run lint` / `npm run typecheck` / `npm run build` | geçti (env değerleri boşken) |
| `npm test` | 589 test geçti |

## Alt faz 10.5: Yerel kabul testi

Tarih: 29 Aralık 2026

Deneme üretim derlemesi, sahte Supabase, uydurma hesaplar ve sistemdeki Edge ile yapıldı; gerçek projeye bağlanılmadı.

| Tarayıcı denemesi | Sonuç |
|---|---|
| 360 px ve 1280 px: liste, detay, açılan fotoğraf (öğrenci); 360 px detay (personel, yönetici) | yatay taşma ve 44 px'ten küçük alan yok |
| Başkasının, olmayan ve bozuk kimlikli talep | aynı sayfa, HTTP 404 |
| Oturumsuz | girişe yönlendirme |
| Formdaki talep numarasını başkasınınkiyle değiştirme, sahte yazar ekleme | yorum yazılmadı |
| Boş yorum | sunucuya gitmedi, odak hatalı alana geldi |
| HTML içeren yorum | düz metin göründü |
| Art arda üç tıklama | tek yorum |
| Veritabanı hatası | yazılan metin korundu |
| 15 dakikada 16. yorum | reddedildi |
| Kapalı talep | form yok, açıklama var |
| Öğrencinin sayfa kaynağı | personelin adı ve numarası, öncelik değişikliği yok |
| Personel ve yönetici geçmişi | personel kısıtlı, yönetici adla ve öncelik değişikliğiyle görür |
| CSP | `unsafe-eval` ve `*` yok, ihlal oluşmadı |
| Tarayıcı paketinde gizli anahtar adı | yok |

Belgeler: `docs/DATABASE.md` (geçişler, okuma fonksiyonları, kişi numarası kuralı) ve `docs/SECURITY.md`. `npm run db:check` yeni kolon ve fonksiyonları da denetler.

| Kontrol | Sonuç |
|---|---|
| `npm run lint` / `npm run typecheck` / `npm run build` | geçti (env değerleri boşken) |
| `npm test` | 589 test geçti |

## Alt faz 10.6: Gerçek Supabase projesi, Faz 10 tamam

Tarih: 29 Aralık 2026

- Yeni migration, kalıcı onayla `kampusfix-dev` projesine Supabase CLI 3.8.0 ile uygulandı. Projede talep yoktu, veri silinmedi.

| Kontrol | Sonuç |
|---|---|
| `db push --remote --dry-run` | önce yalnızca yeni migration bekliyordu, sonra bekleyen kalmadı |
| `npm run db:check` | 22 test geçti (3'ü yeni) |
| Uzak yetki sorgusu (salt okunur) | 7 geçiş kayıtlı, iki yeni trigger etkin; `assigned_to` ve `author_id` kullanıcıya kapalı, okuma fonksiyonları `anon` rolüne kapalı |
| `db advisors --remote` | 3 uyarı: sızdırılmış parola koruması kapalı (Faz 6'dan beri) ve iki okuma fonksiyonu `security definer` |
| `npm run lint` / `npm run typecheck` / `npm run build` / `npm test` | geçti (env değerleri boşken, 589 test) |
| Deponun oturumsuz erişimi | kapalı (HTTP 404) |
| Gerçek hesapla yorum ve durum değişikliği | denenmedi; sahte sunucuyla ve kurallar yerel PostgreSQL'de sınandı |

İki `security definer` uyarısı bilerek bırakıldı: fonksiyonlar RLS'yi atlayıp yazar bilgisini kısıtlayarak verir, talebi görme kuralını kendileri denetler. Testleri `tests/db/request-detail.test.ts` içinde.

Açık: durum düğmeleri ve personel talep listesi (Faz 11), gerçek hesapla deneme, Upstash hesabı, ilk admin ataması, `npm audit` onayı.

Faz 10 `main`'e birleştirildi ve GitHub'a gönderildi (29.12.2026 tarihli kalıcı onayla).

## Alt faz 11.1: Personele özel okuma ve indeksler

Tarih: 29 Aralık 2026

- `main` temizdi ve GitHub ile aynıydı; `phase/11-personel-paneli` açıldı, Faz 11 alt fazlara bölündü.
- Yeni migration: `20261229160000_team_requests.sql`. Eski migration'lar, yetkiler ve politikalar değişmedi, veri silinmiyor. Gerekçesi dosyanın başında.
- `get_team_requests`: durum, kategori, öncelik ve atanan süzgeçli, sayfalı liste. `get_request_assignee`: talebin atandığı kişi. İkisi de rolü `profiles` tablosundan denetler, öğrenciye boş döner.
- Kategori, öncelik ve atanmamış talepler için üç indeks. Test, fonksiyonun kendi sorgusunun her süzgeçte doğru indeksi kullanabildiğini denetler.

| Kontrol | Sonuç |
|---|---|
| `npm run lint` / `npm run typecheck` / `npm run build` | geçti (env değerleri boşken) |
| `npm test` | 620 test geçti |

## Alt faz 11.2: Personel listesi, öncelik ve atama değiştirme

Tarih: 29 Aralık 2026

- `team-requests.ts`: süzgeçli ve 20'şer kayıtlı liste, atanabilecek çalışanlar, talebin atandığı kişi. "Bana atananlar" kimliği adresten değil oturumdan alır.
- `change-request-status.ts` dosyası `change-request.ts` oldu; öncelik ve atama değiştirme eklendi. Üçü de yalnızca personel ve yöneticiye açık, formda olmayan alanı reddeder.
- Çakışma: durum ve öncelik eski değerle, atama talebin son güncelleme zamanıyla karşılaştırılır. Uymazsa yazılmaz, ekran yenilenir.
- Durum değiştirme testleri yeni dosyaya taşındı ve üç alanı birden kapsar: yetkisiz çağrı, izinsiz geçiş, öğrenciye atama, sahte alan, aynı anda iki atama.

| Kontrol | Sonuç |
|---|---|
| `npm run lint` / `npm run typecheck` / `npm run build` | geçti (env değerleri boşken) |
| `npm test` | 651 test geçti |

## Alt faz 11.3: Personel listesi ekranı

Tarih: 29 Aralık 2026

- `/panel/personel`: durum, kategori, öncelik ve atanan süzgeci, 20'şer kayıtlı sayfalar. Süzgeç adreste durur. Başlık talebin detayına açılır; satırda öncelik ve atanan kişi de yazar.
- Öğrenci bu sayfada "bulunamadı" görür. Klasöre `loading.tsx` konmadı; konsaydı yanıt kodu 404 yerine 200 olurdu.
- Menüye personel ve yönetici için "Talepler", özet sayfasına "Bana atananlar", "Atanmamış yeni talepler" ve "Bütün talepler" bağlantıları eklendi.

| Kontrol | Sonuç |
|---|---|
| `npm run lint` / `npm run typecheck` / `npm run build` | geçti (env değerleri boşken) |
| `npm test` | 656 test geçti |

## Alt faz 11.4: Detayda personel işlemleri

Tarih: 29 Aralık 2026

- Talep detayına personel ve yönetici için "İşlemler" bölümü eklendi: durum düğmeleri, öncelik ve atama. Öğrencinin sayfası değişmedi.
- Yalnızca izinli geçişlerin düğmesi görünür. Kapatmadan önce onay penceresi açılır.
- Talep bu arada değiştiyse işlem yapılmaz, kullanıcıya söylenir ve ekran güncel hâli gösterir. Bağlantı hatasında seçim korunur.
- Çalışanlıktan çıkmış kişiye atalı talepte bu durum listede yazar.

| Kontrol | Sonuç |
|---|---|
| `npm run lint` / `npm run typecheck` / `npm run build` | geçti (env değerleri boşken) |
| `npm test` | 660 test geçti |

## Alt faz 11.5: Yerel kabul testi

Tarih: 29 Aralık 2026

Deneme üretim derlemesi, sahte Supabase, uydurma hesaplar ve sistemdeki Edge ile yapıldı; gerçek projeye bağlanılmadı.

| Tarayıcı denemesi | Sonuç |
|---|---|
| 360 px ve 1280 px: özet, liste, süzülmüş ve boş liste, detay, onay penceresi | yatay taşma ve 44 px'ten küçük alan yok |
| Süzgeç, sayfalama, başlıktan detaya geçiş | çalıştı; süzgeç JavaScript kapalıyken de çalışır |
| Atama, öncelik, işleme alma, kapatma | kaydedildi, dördü de geçmişe işlemi yapanla düştü |
| Durum düğmeleri | dört durumda da yalnızca izinli geçişler |
| Kapatmada "Vazgeç" ve Esc | talep açık kaldı |
| İki personel aynı talepte | ikinci işlem yazılmadı, uyarı çıktı, ekran güncel değere döndü |
| Öğrenci `/panel/personel` adresinde | HTTP 404; menüsünde ve detayında personel işlemi, ad veya kimlik yok |
| Personelin isteğini öğrenci ve oturumsuz olarak yeniden gönderme | talep değişmedi; aynı istek personelle geçti |
| Formda öğrenciye atama, izinsiz geçiş, ek alan | üçü de reddedildi |
| Veritabanı hatası | uyarı çıktı, seçim korundu |
| Art arda üç tıklama | tek kayıt |
| Öğrencinin geçmişi | yalnızca durum değişiklikleri |
| CSP | `unsafe-eval` ve `*` yok, ihlal oluşmadı |
| Tarayıcı paketinde gizli anahtar adı | yok |

Denemede bulunup düzeltilen: 360 px'te onay penceresi ekran kenarına yapışıyordu.

Belgeler: `docs/DATABASE.md` ve `docs/SECURITY.md`. `npm run db:check` yeni fonksiyonları da denetler.

| Kontrol | Sonuç |
|---|---|
| `npm run lint` / `npm run typecheck` / `npm run build` | geçti (env değerleri boşken) |
| `npm test` | 660 test geçti |

## Alt faz 11.6: Gerçek Supabase projesi, Faz 11 tamam

Tarih: 29 Aralık 2026

- Yeni migration, kalıcı onayla `kampusfix-dev` projesine Supabase CLI 3.8.0 ile uygulandı. Projede talep yoktu, veri silinmedi.
- `db advisors --remote` 5 uyarı verdi: sızdırılmış parola koruması kapalı (Faz 6'dan beri) ve dört okuma fonksiyonu `security definer` (ikisi yeni). Bunlar bilerek bırakıldı: rolü ve talebi görme kuralını kendileri denetler, testleri `tests/db/` içinde.
- Faz 11 `main`'e birleştirilip GitHub'a kalıcı onayla gönderilir.

Açık: gerçek hesapla deneme (ilk admin ve personel hesabı atanmadı), Upstash hesabı, `npm audit` onayı.

| Uzak denetim | Sonuç |
|---|---|
| `db push --remote --dry-run` | önce yalnızca yeni migration bekliyordu, sonra bekleyen kalmadı |
| `npm run db:check` | 23 test geçti (1'i yeni) |
| Uzak yetki sorgusu (salt okunur) | üç indeks var; yeni fonksiyonlar `anon` rolüne kapalı, `assigned_to` kullanıcıya kapalı |
| Deponun oturumsuz erişimi | kapalı (HTTP 404) |

| Kontrol | Sonuç |
|---|---|
| `npm run lint` / `npm run typecheck` / `npm run build` | geçti (env değerleri boşken) |
| `npm test` | 660 test geçti |

## Alt faz 12.1: Bildirim tablosu ve kuralları

Tarih: 29 Aralık 2026

- `main` GitHub ile aynıydı; `phase/12-bildirim-yonetim` açıldı, Faz 12 alt fazlara bölündü.
- Yeni migration: `20261229170000_notifications.sql`. Yalnızca ekler; eski migration'lar, yetkiler ve politikalar değişmedi, veri silinmiyor. Gerekçesi dosyanın başında.
- Bildirimi trigger yazar: durum değişince talebin sahibine, atama değişince yeni atanan kişiye. Kişi kendi işlemi için bildirim almaz. Alıcı istekten değil talepten alınır; istemci ve sunucu anahtarı bildirim ekleyemez.
- Bildirimde işlemi yapan kişi, öncelik veya atama bilgisi yok. Herkes yalnızca kendi bildirimini okur ve yalnızca okundu bilgisini değiştirir.
- Personellikten çıkan kişi eski atama bildirimlerini görmez.
- `Pager` bileşeni, bildirimler de kullanacağı için `src/components/ui/` klasörüne taşındı.

| Kontrol | Sonuç |
|---|---|
| `npm run lint` / `npm run typecheck` / `npm run build` | geçti (env değerleri boşken) |
| `npm test` | 697 test geçti |

## Alt faz 12.2: Bildirim ekranı ve menü sayacı

Tarih: 29 Aralık 2026

- `/panel/bildirimler`: yeniden eskiye, 20'şer bildirim. "Talebi aç" bildirimi okundu yapıp talebe götürür; tek tek veya topluca okundu sayılabilir.
- "Tümünü okundu say" yalnızca ekrandaki en yeni bildirime kadar olanları kapsar; o sırada gelen bildirim okunmamış kalır.
- Menüde okunmamış sayısı görünür. Menü gezinirken sunucuda yeniden çizilmediği için sayı, sayfa değiştikçe `/panel/bildirimler/sayi` adresinden yenilenir. Sayı okunamazsa sayfa bozulmaz.
- Formda bildirim numarası dışında alan varsa istek reddedilir. Gidilecek talep formdan değil bildirimden alınır.
- Personel formlarındaki ortak parçalar (`ChangeForm`, onay penceresinin biçimi, form alanı okuma) `src/components/ui/` ve `src/lib/` altına taşındı.

| Kontrol | Sonuç |
|---|---|
| `npm run lint` / `npm run typecheck` / `npm run build` | geçti (env değerleri boşken) |
| `npm test` | 709 test geçti |

## Alt faz 12.3: Yönetici okuması ve korumalı rol değiştirme

Tarih: 29 Aralık 2026

- Yeni migration: `20261229180000_admin_users_and_audit.sql`. Eski migration'lar, tablo yetkileri ve öğrencinin gördüğü geçmiş değişmedi, veri silinmiyor. Gerekçesi dosyanın başında.
- `get_users`: ad, e-posta, e-posta onayı, rol ve kayıt tarihi; yalnızca yöneticiye. `get_audit_log`: işlem, kişi ve gün süzgeçli kayıt; talep başlığı ve kişi adı kayda yazılmaz, okunurken bulunur.
- `change_user_role()` artık yöneticinin gördüğü rolü de alır; rol bu arada değiştiyse üzerine yazmaz. E-postası onaylanmamış hesaba yetki vermez. Korumasız eski sürüm kaldırıldı.
- `changeUserRole` yöneticinin parolasını yeniden ister. Bunun için açılan geçici oturum hemen kapanır; 15 dakikada en çok 10 deneme yapılır.
- Listeler ve süzgeçler için beş indeks.

| Kontrol | Sonuç |
|---|---|
| `npm run lint` / `npm run typecheck` / `npm run build` | geçti (env değerleri boşken) |
| `npm test` | 735 test geçti |

## Alt faz 12.4: Kullanıcı listesi ve rol değiştirme ekranı

Tarih: 29 Aralık 2026

- `/panel/yonetim/kullanicilar`: rol süzgeçli, 20'şer kayıtlı liste. Kişinin sayfasında ad, e-posta, rol ve kayıt tarihi var; başka bilgi gösterilmez. Menüde yalnızca yönetici "Kullanıcılar" bağlantısını görür.
- Rol değişmeden önce onay penceresi açılır: kişi, yeni rolün ne yapabileceği ve yöneticinin kendi parolası. Parola yanıtta geri gönderilmez.
- Yönetici kendi sayfasında düğme görmez. E-postası onaylanmamış kişi için yetki verme düğmesi çıkmaz; ikisini de veritabanı ayrıca reddeder.
- Öğrenci, personel ve oturumsuz istek bu adreslerde 404 veya girişe yönlendirme alır. Klasörlere `loading.tsx` konmadı.

| Kontrol | Sonuç |
|---|---|
| `npm run lint` / `npm run typecheck` / `npm run build` | geçti (env değerleri boşken) |
| `npm test` | 745 test geçti |

## Alt faz 12.5: Denetim kaydı ekranı

Tarih: 29 Aralık 2026

- `/panel/yonetim/denetim`: yalnızca yöneticiye açık, salt okunur. İşlem, işlemi yapan ve gün aralığı süzgeci; 20'şer kayıtlı sayfalar. Günler Türkiye saatine göredir.
- Her satırda ne değiştiği, zamanı, işlemi yapan ve ilgili talep veya kişi bağlantısı var. Silinmiş talep veya hesapta bu yazılır, bağlantı çıkmaz.
- Talep başlığı ve kişi adı kayıtta tutulmaz, okunurken bulunur. Değiştirme ve silme işlemi uygulamada da veritabanında da yok.
- Menüde yalnızca yönetici "Denetim kaydı" bağlantısını görür.

| Kontrol | Sonuç |
|---|---|
| `npm run lint` / `npm run typecheck` / `npm run build` | geçti (env değerleri boşken) |
| `npm test` | 751 test geçti |

## Alt faz 12.6: Yerel kabul testi

Tarih: 29 Aralık 2026

Deneme üretim derlemesi, sahte Supabase, uydurma hesaplar ve sistemdeki Edge ile yapıldı; gerçek projeye bağlanılmadı.

| Tarayıcı denemesi | Sonuç |
|---|---|
| 360 px ve 1280 px: bildirimler, kullanıcılar, kullanıcı sayfası, denetim kaydı; onay penceresi 360 px | yatay taşma ve 44 px'ten küçük alan yok |
| Durum ve atama değişince | bildirim talebin sahibine ve atanana gitti; işlemi yapana ve öncelik değişince kimseye gitmedi |
| Öğrencinin bildirim sayfası | personel adı, kimlik, öncelik veya atama yok |
| Menüdeki sayı | sayfa yenilenmeden güncellendi; okununca azaldı; okunamayınca sayfa yine açıldı |
| "Tümünü okundu say" | o sırada gelen bildirim okunmamış kaldı |
| Rol değiştirme: "Vazgeç", Esc, boş ve yanlış parola | rol değişmedi |
| Rol bu arada değişince | yazılmadı, uyarı çıktı |
| Yöneticinin rol isteğini oturumsuz, öğrenci ve personel olarak yeniden gönderme | rol değişmedi; aynı istek yöneticiyle geçti |
| Yönetim adresleri | öğrenci ve personel HTTP 404, oturumsuz girişe yönlendirme |
| Yöneticinin kendi sayfası, e-postası onaylanmamış kişi | yetki düğmesi yok |
| Denetim kaydı süzgeci | JavaScript kapalıyken de çalıştı; değiştirme veya silme düğmesi yok |
| CSP | `unsafe` ve `*` yok, ihlal oluşmadı |
| Tarayıcı paketi ve sunucu kaydı | gizli anahtar adı, parola veya e-posta yok |

Belgeler: `docs/DATABASE.md` ve `docs/SECURITY.md`. `npm run db:check` yeni tabloyu ve fonksiyonları da denetler.

| Kontrol | Sonuç |
|---|---|
| `npm run lint` / `npm run typecheck` / `npm run build` | geçti (env değerleri boşken) |
| `npm test` | 751 test geçti |

## Alt faz 12.7: Gerçek Supabase projesi, Faz 12 tamam

Tarih: 29 Aralık 2026

- İki yeni migration, kalıcı onayla `kampusfix-dev` projesine Supabase CLI 3.8.0 ile uygulandı. Veri silinmedi.
- `db advisors --remote` 6 uyarı verdi: sızdırılmış parola koruması kapalı (Faz 6'dan beri) ve beş okuma fonksiyonu `security definer` (biri yeni: `get_users`). Bunlar bilerek bırakıldı: rolü kendileri denetler, testleri `tests/db/` içinde.
- Faz 12 `main`'e birleştirilip GitHub'a kalıcı onayla gönderilir.

Açık: gerçek hesapla deneme (ilk admin ve personel hesabı atanmadı), Upstash hesabı, `npm audit` onayı, eski bildirimlerin saklama süresi, kullanıcı listesinde arama yok.

| Uzak denetim | Sonuç |
|---|---|
| `db push --remote --dry-run` | önce yalnızca iki yeni migration bekliyordu, sonra bekleyen kalmadı |
| `npm run db:check` | 25 test geçti (2'si yeni) |
| Uzak yetki sorgusu (salt okunur) | yedi indeks ve bildirim trigger'ı var; kullanıcı bildirim ekleyemez, silemez, alıcısını değiştiremez; `assigned_to` ve `author_id` kapalı |
| Deponun oturumsuz erişimi | kapalı (HTTP 404) |

| Kontrol | Sonuç |
|---|---|
| `npm run lint` / `npm run typecheck` / `npm run build` | geçti (env değerleri boşken) |
| `npm test` | 751 test geçti |

## Alt faz 13.1: Ölçüm ve sorun listesi

Tarih: 29 Aralık 2026

- 39 sayfa ve durum, beş hesap türüyle ölçüldü: 320, 360, 640, 768 ve 1280 px, açık ve koyu tema, iki kat büyük yazı. Ölçüm üretim derlemesi, sahte Supabase ve Edge ile yapıldı; erişilebilirlik denetimi için projede zaten kurulu olan axe-core kullanıldı, yeni paket eklenmedi.
- Bulunan yedi sorun ve sorun çıkmayan konular `CALISMA_PLANI.md` dosyasında. Yalnızca bulunan sorunlar düzeltilir.

## Alt faz 13.2: Telefonda sade menü

Tarih: 29 Aralık 2026

- 768 px'ten dar ekranda üst menü "Menü" düğmesine, panel menüsü "Panel menüsü: (bulunulan bölüm)" düğmesine toplandı. 360 px'te ikisinin yüksekliği 242 px'ten 105 px'e indi. Geniş ekranda menü eskisi gibi satır hâlinde.
- Açılıp kapanmayı tarayıcının kendi `details` öğesi yapar; JavaScript kapalıyken de çalışır. JavaScript açıkken sayfa değişince, Esc ile, dışarı dokununca ve sekme tuşuyla çıkınca kapanır.
- Alt sayfalarda da bölüm işaretlenir (örneğin talep detayında "Talepler"). Okunmamış sayısı kapalı menüde de görünür ve yine tek istekle yenilenir.
- JavaScript kapalıyken listelerin neden gelmediği panelde yazar.

## Alt faz 13.3: Formlarda gönderimden sonra odak

Tarih: 29 Aralık 2026

- Giriş, kayıt, parola ve profil formunda gönderimden sonra odak ilk hatalı alana, yoksa sonuç mesajına gider. Önceden sayfanın başına düşüyordu.
- Talep ve yorum formu aynı işi ayrı ayrı yapıyordu; hepsi ortak `useResultFocus` kullanıyor.
- Hata ekranında "Tekrar dene" denince odak sayfa içeriğinde kalır.

## Alt faz 13.4: Yükleniyor işaretleri ve küçük eksikler

Tarih: 29 Aralık 2026

- `loading.tsx` konamayan sayfalara giden bağlantılarda (Talepler, Kullanıcılar, Denetim kaydı, talep detayı, sayfa düğmeleri) sayfa gelene kadar küçük bir işaret yanıp söner; süzgeç düğmesi "Süzülüyor…" yazar. 404 kodları değişmedi.
- Bildirimler sayfasına `loading.tsx` eklendi: her role açık olduğu için 404 kodunu etkilemez.
- Ana sayfadaki "talep oluşturma yakında açılacak" yazısı kalktı; yerine kayıt, giriş veya panel düğmesi geldi.
- Tekrarlanan bildirim formları artık ekran okuyucuda ayrı bölge sayılmıyor. Kısa adlı bağlantıların dokunma alanı en az 44 px.

## Alt faz 13.5: Yerel kabul testi

Tarih: 29 Aralık 2026

Deneme üretim derlemesi, sahte Supabase, uydurma hesaplar ve sistemdeki Edge ile yapıldı; gerçek projeye bağlanılmadı.

| Tarayıcı denemesi | Sonuç |
|---|---|
| 39 sayfa ve durum; 320-1280 px, açık ve koyu tema | yatay taşma, 44 px'ten küçük alan ve bozuk başlık sırası yok |
| 1280 px'te %200 yakınlaştırmanın karşılığı (640 px) ve 360 px'te iki kat büyük yazı | yatay taşma yok; onay penceresi sığıyor ve kayıyor |
| axe-core (WCAG 2.2 A ve AA, iyi uygulamalar) | ihlal yok; yalnızca menüdeki süs oku elle bakılacak diye işaretlendi, ekran okuyucudan gizli |
| Yalnızca klavye: menüler, giriş, talep açma, yorum, kapatma ve rol penceresi | tamamlandı; pencere kapanınca odak düğmeye döndü |
| Hatalı alan | mesaj alana bağlı, odak alanda |
| JavaScript kapalı | iki menü de açılıp kapandı, bağlantılar çalıştı |
| Yavaş bağlantı | her geçişte işaret veya iskelet göründü |
| Veritabanı hatası (10 ayrı istek) | genel hata ekranı; tablo adı veya hata kodu sızmadı, "Tekrar dene" çalıştı |
| Yetkisiz adresler ve başkasının talebi | HTTP 404 |
| Hareket azaltma | animasyon çalışmadı |
| CSP | değişmedi, ihlal oluşmadı |

Sınır: Gerçek telefonda ve gerçek ekran okuyucuyla denenmedi.

| Kontrol | Sonuç |
|---|---|
| `npm run lint` / `npm run typecheck` / `npm run build` | geçti (env değerleri boşken) |
| `npm test` | 760 test geçti (9'u yeni) |

13.2, 13.3 ve 13.4 aynı çalışmada yazıldı; kontroller üçünün birleşik hâlinde çalıştırıldı, her commit'te ayrıca tekrarlanmadı.

## Alt faz 13.6: Birleştirme, Faz 13 tamam

Tarih: 29 Aralık 2026

- Bu fazda veritabanı değişmedi; migration yok. Yetki, RLS ve sunucu denetimleri de değişmedi. Yeni paket eklenmedi.
- Faz 13 `main`'e birleştirilip GitHub'a kalıcı onayla gönderilir.

Açık: gerçek telefon ve ekran okuyucuyla deneme, tarayıcı denemelerinin otomatik teste çevrilmesi (Faz 15), gerçek hesapla deneme, Upstash hesabı, `npm audit` onayı.

## Alt faz 13.7: Açık kalanların kapatılması

Tarih: 29 Aralık 2026

- **Düzeltme:** JavaScript kapalıyken yalnızca listeler değil, "Profil", "Yeni talep" gibi sayfaların içeriği de iskelette kalıyor. Faz 12'deki "süzgeç JavaScript kapalıyken de çalıştı" sonucu yalnızca formun gönderilmesi için doğru; sonuç listesi görünmez. Paneldeki açıklama ve koddaki notlar buna göre düzeltildi.
- İçeriği JavaScript'siz göstermek için `loading.tsx` ve `Suspense` iskeletlerini kaldırmak gerekir. Bu, sayfa geçişlerini herkes için yavaş hissettireceğinden bilerek yapılmadı. Menüler JavaScript'siz çalışır.

| Deneme | Sonuç |
|---|---|
| Dokunmatik telefon taklidi (390 px): menü, fotoğraflı talep, detay, durum, onay penceresi | geçti |
| Yan çevrilmiş telefon (740 x 360 px) | menünün tamamına ulaşıldı, taşma yok |
| Ekran okuyucunun okuduğu ağaç, 6 sayfa | adsız düğme, bağlantı veya alan yok |
| Menü, odak ve telefon denemeleri Chrome ile | geçti |
| lint, typecheck, build (env değerleri boşken), 760 test | geçti |

Açık: gerçek telefon, gerçek ekran okuyucu, Safari ve Firefox denenmedi.

`npm audit` (29 Aralık 2026, kullanıcı onayıyla): geliştirme paketleri dahil bilinen güvenlik açığı yok.

## Alt faz 14.1: Ölçüm

Tarih: 29 Aralık 2026

Üretim derlemesi, sahte Supabase (istek başına 40 ms gecikme) ve Edge ile 13 sayfa ölçüldü. Tarayıcıda yavaş ağ (1,6 Mbit/sn, 150 ms) ve 4 kat yavaş işlemci taklit edildi. Yerel ölçümdür; gerçek sunucu ve gerçek telefon değildir.

| Ölçüm | Sonuç | Hedef |
|---|---|---|
| LCP | en çok 0,81 sn | 2,5 sn |
| CLS | 0 | 0,1 |
| INP | en çok 48 ms | 200 ms |
| Sunucu süresi | 155-208 ms | |
| Sayfa başına Supabase isteği | 3-8, satır sayısıyla artmıyor (N+1 yok) | |
| JavaScript (sıkıştırılmış) | açık sayfalar 145 KB, panel 179-183 KB | |

Sorgu planları: 5.000 kişi, 50.000 talep, 100.000'den fazla yorum ve denetim kaydı, 2.000 talebi olan bir öğrenci. 21 sorgunun hepsi 10 ms'nin altında; en yavaşı listenin 500. sayfası (9,8 ms) ve 2.000 bildirimli kişinin bildirim sayfası (7,2 ms). Yeni indeks ve migration gerekmedi.

Bulunan beş sorun `CALISMA_PLANI.md` dosyasında.

## Alt faz 14.2: Gereksiz JavaScript ve art arda bekleyen istekler

Tarih: 29 Aralık 2026

- Menüdeki bildirim sayacı, sayfa adresini Zod kullanan bir dosyadan aldığı için 30 KB'lık kütüphane her panel sayfasına gidiyordu. Adres ayrı dosyaya taşındı. Zod artık yalnızca yeni talep ve yorum formunda yükleniyor; `src/lib/client-bundle.test.ts` bunu korur.
- Personel listesi ve denetim kaydında asıl liste, süzgeçteki çalışan listesini beklemeden istenir. İstek sayısı ve rol denetimi değişmedi.

| Ölçüm | Önce | Sonra |
|---|---|---|
| Panel sayfalarının JavaScript'i | 179-181 KB | 148-151 KB |
| Personel listesi, sunucu süresi | 207 ms | 156 ms |
| Denetim kaydı, sunucu süresi | 201 ms | 157 ms |

## Alt faz 14.3: Zaman aşımı

Tarih: 29 Aralık 2026

- Supabase'e giden her çağrı en çok 5 saniye bekler, fotoğraf yükleme 20 saniye. Süreler `src/lib/supabase/time-limits.ts` içinde.
- Oturum denetiminin bütün denemeleri birlikte 5 saniyeyle sınırlı. Kütüphane, süresi dolmuş oturumu 30 saniye boyunca yeniden deniyordu.
- Kesintide kullanıcı çıkış yapmış sayılmaz ve yetki verilmez; genel hata ekranı veya form mesajı çıkar. Formda yazılanlar durur, aynı numarayla tekrar gönderilebilir.
- Bütün Supabase çağrıları `no-store` ile gider; kullanıcı verisi ortak önbelleğe giremez.

| Üretim derlemesinde ölçüm | Önce | Sonra |
|---|---|---|
| Supabase yanıt vermiyor, `/panel` | açılmadı (45 sn'de kesildi) | 5,1 sn, hata ekranı |
| Bağlantı yok, süresi dolmuş oturum, ana sayfa | 25,6 sn | 5,1 sn, sayfa açılır |
| Bağlantı yok, süresi dolmuş oturum, `/panel` | 45 sn'den uzun | 10 sn, hata ekranı |
| Servis düzelince aynı oturum | | çıkış olmadan sürüyor |

## Alt faz 14.4: Kayıtlar ve hata kaydı

Tarih: 29 Aralık 2026

- Uygulama kayıtlarının her satırı bir JSON nesnesi: zaman, düzey, olay adı ve kod. Tek yol `src/lib/log.ts`; başka dosyada `console` kullanılırsa test düşer.
- Next.js'in ve kütüphanelerin yazdığı satırlar da aynı biçime çevrilir. Nesnelerin içeriği değil yalnızca alan adları yazılır.
- Yakalanmayan her hatada `request.failed` satırı düşer. Kullanıcının ekranda gördüğü hata kodunu sayfanın yoluyla eşleştirir; adresteki kimlik, süzgeç ve çerez yazılmaz.
- Yavaş (2 saniyeden uzun), zaman aşımına uğrayan ve başarısız Supabase çağrıları kısa adıyla yazılır.
- Dış hata izleme hesabı açılmadı. Next.js'in açılışta yazdığı birkaç satır, düzenleyici devreye girmeden çıktığı için düz metindir.

## Alt faz 14.5: Sağlık adresi

Tarih: 29 Aralık 2026

- `/saglik`: uygulama, Data API ve veritabanı çalışıyorsa 200, sorun varsa 503 döner. Neyin bozulduğunu, sürümü veya adresi söylemez; ayrıntı yalnızca kayıttadır.
- Denetim veri okumaz: veritabanının oturumsuz sorguyu reddetmesi çalıştığını gösterir. Auth servisini ve fotoğraf deposunu ayrıca denetlemez.
- Sonuç 10 saniye saklanır; aynı anda gelen 30 istek Supabase'e tek çağrı olarak gider.
- Adresi düzenli yoklayacak uptime servisi yayından sonra (Faz 16) bağlanır; hesap gerektirir.

## Alt faz 14.6: Sızıntı, kesinti ve yerel kabul testi

Tarih: 29 Aralık 2026

Üretim derlemesi, sahte Supabase, uydurma hesaplar ve Edge ile denendi.

| Deneme | Sonuç |
|---|---|
| İki hesap ve oturumsuz ziyaretçi, aynı anda 72 sayfa isteği | kimse başkasının verisini görmedi; yanıtlar `private, no-store` |
| Fotoğraf adresi | `private, no-store`; başkası 404 alır |
| Supabase yanıt vermiyor, bağlantı yok, HTTP 500 | süre sınırında genel hata; oturum silinmedi |
| Upstash yok, yanlış anahtar, hata, bozuk yanıt, yanıt vermiyor | aynı sınırlar bellekte sayıldı, en çok 1 sn beklendi |
| Kayıtlarda e-posta, ad, talep metni, parola, anahtar, token | yok |
| Faz 13 menü, klavye, odak ve telefon denemeleri | 64 denemenin hepsi geçti |
| CSP | değişmedi |

| Kontrol | Sonuç |
|---|---|
| `npm run lint` / `npm run typecheck` / `npm run build` | geçti (env değerleri boşken) |
| `npm test` | 780 test geçti (20'si yeni) |
| `npm run db:check` | 26 test geçti (sağlık denetimi gerçek geliştirme projesinde) |

Kontroller 14.3-14.6'nın birleşik hâlinde çalıştırıldı, her commit'te ayrıca tekrarlanmadı.

## Alt faz 14.7: Birleştirme, Faz 14 tamam

Tarih: 29 Aralık 2026

- Veritabanı değişmedi, migration yok. Yetki, RLS ve CSP değişmedi, yeni paket eklenmedi.
- Faz 14 `main`'e birleştirilip GitHub'a kalıcı onayla gönderilir.

Açık: gerçek sunucuda ölçüm ve uptime servisi (Faz 16), Upstash hesabı, ilk yönetici ile gerçek hesap denemesi, tarayıcı denemelerinin otomatik teste çevrilmesi (Faz 15).


## Alt faz 15.1: Eksik haritası

Tarih: 29 Aralık 2026

- 780 test okundu ve sayfa, işlem, rol, hata listesiyle karşılaştırıldı. RLS, doğrulama, çift gönderim ve kesinti testleri yeterli; bunlara ekleme yapılmadı.
- Bulunan altı eksik `CALISMA_PLANI.md` dosyasında.

## Alt faz 15.2: Tarayıcı testi altyapısı ve yetki matrisi

Tarih: 29 Aralık 2026

- `npm run test:e2e` boş port bulur, üretim derlemesini alır, sahte Supabase ve uydurma hesaplarla sistemdeki Edge üzerinde çalışır. Bütün ortam değişkenlerini kendisi verir; `.env.local` içindeki gerçek adres kullanılmaz. Yeni paket yok: Playwright Faz 1'den beri kurulu.
- `e2e/access.spec.ts`: oturumsuz, öğrenci, personel, yönetici ve rolü bilinmeyen kişi için 19 adres ve 15 işlem. İşlemler arayüz olmadan, kimlikleriyle doğrudan çağrılır; yetkisiz çağrının veriyi değiştirmediği denetlenir.
- Sayfa ve işlem listesi derlemeden okunur. Matrise yazılmayan yeni bir sayfa veya işlem testi düşürür.
- Bilinen durum: personel ve yönetici `/panel/talepler` ve `/panel/talepler/yeni` adresinde "Sayfa bulunamadı" görür ama kod 200'dür, çünkü bu iki klasörde `loading.tsx` var. Veri veya form gelmez. Başkasının talebi ve yönetim adresleri 404 verir.

## Alt faz 15.3: Güvenlik denetimi

Tarih: 29 Aralık 2026

Kritik, yüksek ve orta düzeyde bulgu yok.

| Önem | Bulgu | Sonuç |
|---|---|---|
| Düşük | Kullanılmayan `/_next/image` ucu herkese açıktı. Oturumsuz istek, `proxy.ts` denetlemeden uygulamanın içine iletiliyor ve istenen adres talep kimliğiyle birlikte kayda düşüyordu. Çerez taşınmadığı için veri sızmıyordu. | kapatıldı, 404 |
| Düşük | Başka sitenin pencereyi denetlemesini ve yanıtları gömmesini engelleyen iki başlık yoktu. | `Cross-Origin-Opener-Policy` ve `Cross-Origin-Resource-Policy` eklendi |
| Bilgi | Profil, bildirim ve personel işlemlerinde istek sınırı yok. Yalnızca girişli kişi çağırabilir, yeni kayıt birikmez (personel değişikliği denetim kaydına düşer). | değiştirilmedi |
| Bilgi | Site simgesi (`favicon.ico`) yok; tarayıcı her ziyarette 404 alır. | Faz 16 |

- `e2e/security.spec.ts` üretim derlemesinde sınar: başlıklar, nonce, HSTS, çerez, uydurma oturum, yabancı kökenden form, açık yönlendirme, XSS, zararlı dosya, giriş sınırı, hata ekranı, tarayıcıya giden dosyalar, kayıtlar.
- CSP gevşetilmedi. Yetki, RLS ve sunucu denetimi değişmedi.
- Sır taraması: bütün Git geçmişi (107 commit) 13 kalıpla arandı, gerçek anahtar yok; tek eşleşme maskeleme testindeki uydurma adres. Gitleaks bu bilgisayarda çalıştırılmadı, gönderimde GitHub üzerinde çalışır.

## Alt faz 15.4: Ana akışlar ve arayüz

Tarih: 29 Aralık 2026

- `e2e/auth.spec.ts`: kayıt, e-posta onayı, giriş, çıkış, parola sıfırlama, form doldururken biten oturum.
- `e2e/flows.spec.ts`: öğrenci (hatalı form, fotoğraflı talep, yorum, süzgeç, profil), personel (süzme, atama, öncelik, durum, kapatma, çakışma, öğrenciye bildirim), yönetici (rol, yanlış parola, denetim kaydı).
- `e2e/ui.spec.ts`: 23 sayfa ziyareti 320 ve 1280 px, açık ve koyu temada axe-core (WCAG 2.2 AA) ve yatay taşma ile; telefon menüsü, yalnızca klavyeyle giriş, onay penceresi odağı, tema seçimi. Yeni sorun çıkmadı.
- axe-core ayrıca eklenmedi; `eslint-config-next` ile gelen, lockfile'da sabit sürüm kullanılır.
- Yalnızca Edge ile denendi; gerçek telefon, ekran okuyucu, Safari ve Firefox denenmedi.

## Alt faz 15.5: Testlerin kanıtlanması ve kararlılık

Tarih: 29 Aralık 2026

Proje klasörünün `.env` içermeyen kopyalarında 27 koruma tek tek bozuldu; 27'sini de testler yakaladı. Asıl klasör bu denemede değişmedi.

| Nerede | Bozulan koruma |
|---|---|
| `npm test` (11) | rol denetimi, talep sahipliği, fotoğraf sahipliği, durum işleminde rol, rol değiştirirken parola, istek sınırı, dosya imzası, RLS politikası, kapalı RLS, rol kolonuna yazma, rol fonksiyonunun yetkisi |
| `npm run test:e2e` (16) | rol denetimi, talep sahipliği, listede olmayan yeni sayfa, detaya `loading.tsx`, satır içi betiğe izin veren CSP, JavaScript'e açık çerez, HTML basılan yorum, açık görsel ucu, yabancı kökene izin, açık yönlendirme, kayıtta e-posta, istek sınırı, ekranda hata ayrıntısı, 320 px taşma, etiketsiz alan, Esc ile kapanmayan menü |

- Kararlılık: 49 tarayıcı testi temiz kopyada üçer kez çalıştı, 147'si de geçti. Atlanan test yok; tekrar deneme kapalı, `test.only` yasak.
- Aynı kopyada yanlışlıkla üst üste başlatılan bir çalıştırma başarısız oldu. İki tarayıcı testi aynı klasörde birlikte çalıştırılamaz, çünkü ikisi de `.next` klasörüne yazar.

| Kontrol | Sonuç |
|---|---|
| `npm run lint` / `npm run typecheck` / `npm run build` | geçti (derleme env değerleri boşken) |
| `npm test` | 780 test geçti (yeni testler tarayıcı tarafında) |
| `npm run test:e2e` | 49 test geçti, derlemeyle yaklaşık 50 saniye |

## Alt faz 15.6: CI hazırlığı ve belgeler

Tarih: 29 Aralık 2026

- `docs/ci/kontroller.yml` hazır ama kapalı: `npm audit`, lint, typecheck, test, derleme, tarayıcı testi ve 7 gün saklanan rapor. Gizli değer kullanmaz. GitHub üzerinde denenmedi; açılması kullanıcının kararıdır. Kota etkisi `docs/TEST.md` içinde.
- `docs/SECURITY.md` kontrol listesi, maddeyi sınayan test dosyalarıyla dolduruldu.

## Alt faz 15.7: Birleştirme

Tarih: 29 Aralık 2026

- Veritabanı değişmedi, migration yok. Yetki, RLS ve CSP değişmedi, yeni paket eklenmedi.
- Dal `main`'e birleştirilip GitHub'a kalıcı onayla gönderilir.
- **Faz 15'in kabul koşulu "CI yeşil" henüz sağlanmadı**; bu yüzden `TODO.md` işaretlenmedi. Bunun için iki onay gerekir: `npm audit` ve CI'ın açılması.

Açık: Upstash hesabı, ilk yönetici ile gerçek hesap denemesi, gerçek telefon ve ekran okuyucu, site simgesi, fotoğraf saklama süresi (Faz 16).

## Alt faz 15.8: CI açıldı, Faz 15 tamam

Tarih: 29 Aralık 2026

- `npm audit`: 0 açık.
- `kontroller.yml` `.github/workflows/` klasörüne taşındı. **Kontroller** ve **Secret taraması** işlerinin yeşil olduğunu kullanıcı GitHub'da gördü ve bildirdi.

## Alt faz 16.1: Eksik haritası ve plan

Tarih: 29 Aralık 2026

- Yayın için altı eksik bulundu, Faz 16 on iki alt faza bölündü (`CALISMA_PLANI.md`).
- Staging ve üretimin ayrımı ile fotoğraf saklama süresi (90 gün) kararlaştırıldı.

## Alt faz 16.2: Site simgesi, yayın ayarlarının denetimi

Tarih: 29 Aralık 2026

- Simge `src/app/icon.svg`. Tarayıcı testindeki `favicon.ico` istisnası kaldırıldı; simge hatası artık testi düşürür.
- `deploy-env.ts`: Vercel'de derleme başlarken bütün ayarları denetler. Eksik veya hatalı ayar varsa yayın durur, önceki sürüm açık kalır. Yalnızca ayarın adı yazılır.
- `vercel.json`: sunucu Frankfurt'ta (veritabanıyla aynı yer), günlük bakım 01.00-01.59 UTC arasında.
- Kontrol: lint, typecheck, 795 test ve 49 tarayıcı testi geçti.

## Alt faz 16.3: Fotoğraf saklama süresi

Tarih: 29 Aralık 2026

- Kapanan talebin fotoğrafı 90 gün sonra kalıcı olarak silinir (kullanıcı kararı). Talep, yorumlar ve geçmiş kalır.
- Migration `20261229190000_photo_retention.sql`: fotoğrafı yalnızca sunucu anahtarı ayırabilir. Süre, son kapanıştan sayılır; yeniden açılan veya kapanış kaydı olmayan talebe dokunulmaz.
- `/bakim` adresini Vercel her gün çağırır. Parolasız çağrı 401 alır ve veritabanına ulaşmaz.
- Kontrol: lint, typecheck, 811 test ve 49 tarayıcı testi geçti. Aynı anda çok fazla test grubu başlatılınca bir sağlık testi zaman aşımına uğradı; tek başına ve sınırlı işçiyle tekrarlarda geçti.

## Alt faz 16.4: Aydınlatma metni

Tarih: 29 Aralık 2026

- `/aydinlatma` sayfası: işlenen bilgiler, amaç, kimlerin gördüğü, saklama süreleri, çerezler, haklar ve başvuru adresi. Alt bilgiden ve kayıt ekranından açılır.
- Veri sorumlusunun adı ve e-postası kodda değil ayarda durur; eksikse Vercel yayını durdurur.
- Kontrol: lint, typecheck, 815 test ve 49 tarayıcı testi geçti (320 px, koyu tema ve WCAG denetimi yeni sayfayı kapsar).

Açık: metin hukuki görüş değildir; danışman onayı gerekir.

## Alt faz 16.5: Yedekleme ve geri dönme

Tarih: 29 Aralık 2026

- Ücretsiz Supabase otomatik yedek almıyor, Supabase'in kendi yedek komutu da Docker istiyor. Bunun yerine `npm run yedek` yazıldı: veritabanını tek sorguda ve salt okunur okur, fotoğrafları indirir. Yeni paket yok.
- `npm run yedek:geri` yalnızca SQL dosyası üretir. Bu SQL dolu veritabanında kendiliğinden durur ve tek işlemdir.
- Deneme: `kampusfix-dev` yedeği (3 hesap, 2 talep, 2 yorum, 7 denetim kaydı, 1 fotoğraf) bellekteki boş veritabanına yüklendi; uygulama tablolarının hepsi birebir aynı, hesap sayısı aynı. Deneme yedeği silindi.
- Kontrol: lint, typecheck, 815 test ve 51 tarayıcı testi geçti.

Açık: yeni bir Supabase projesine geri yükleme denenmedi; boş proje gerekir (16.10). Trigger'ları geçici kapatma izninin Supabase'de çalıştığı da orada görülecek.

## Alt faz 16.6: Yayın belgeleri ve smoke komutu

Tarih: 29 Aralık 2026

- `docs/YAYIN.md`: ortamlar, ayarlar, yayın sırası, geri alma, ilk yönetici, hesap silme, izleme. `docs/SMOKE_TEST.md`: üç rolle elle yapılacak liste.
- `npm run smoke`: canlı adreste HTTPS, HSTS, başlıklar, CSP, `/saglik`, oturumsuz erişim, `/bakim` ve gizli dosyaları denetler. Tarayıcı testi hem sağlam hem korumasız sitede sonucunu sınar.

## Alt faz 16.7: Geliştirme projesi ve birleştirme

Tarih: 29 Aralık 2026

- `20261229190000_photo_retention.sql`, dry-run sonrası `kampusfix-dev` projesine uygulandı (14 migration).
- `npm run db:check`: 27 test geçti. Yetki, RLS ve CSP gevşetilmedi, yeni paket eklenmedi.
- Hesapsız işler `main`'e birleştirilip GitHub'a kalıcı onayla gönderilir. Faz 16 bitmedi; `TODO.md` işaretlenmedi.

Açık (kullanıcı ve hesap gerekir): Vercel, SMTP, Upstash, üretim Supabase projesi, uptime servisi, danışman onayı.

## Alt faz 16.8-16.9: Staging

Tarih: 29 Aralık 2026

- Kullanıcı projeyi Vercel'e bağladı. İlk yayın, beklendiği gibi eksik ayarlar yüzünden derlemede durdu; koruma gerçek Vercel'de çalıştı.
- Vercel yalnızca ana Node sürümünü seçtiriyor; `engines` 24.x oldu. Bilgisayarda ve CI'da 24.22.3 kalır.
- Upstash'in ücretsiz planı tek veritabanı veriyor. Sayaçlar ortam adıyla ayrıldı; üretimde ikinci veritabanı açılıp açılmayacağı 16.10'da kararlaştırılacak.
- Ayarlar önce yanlışlıkla Production ortamına girilmişti: `main` geliştirme veritabanıyla kısa süre herkese açık yayınlandı, `staging` ayar bulamayıp durdu. Gerçek site Vercel girişinin arkasına alındı (koruma: All Deployments), dokuz ayar yalnızca Preview ortamına taşındı, `staging` yayına girdi.
- Yayındaki deneme sitesinde bakıldı: `/saglik` çalışıyor, `/panel` girişe yönleniyor, `/bakim` anahtarsız 401, HSTS ve CSP geliyor; dışarıdan gelen Vercel girişine yönleniyor. Üç rol ve e-posta henüz denenmedi.
- Smoke denetimi, kapalı görsel küçültme için Vercel'in 400 yanıtını da kabul ediyor (Next.js sunucusu 404 verir).
- Kullanıcı deneme sitesinde parola yeniledi: hazır Supabase e-postasındaki bağlantı deneme sitesine döndü, yeni parolayla giriş yaptı. Supabase ekibi dışındaki adrese gönderim denenmedi; SMTP hizmeti alan adı kararını bekliyor.
- Kullanıcı deneme sitesinde öğrenci, personel ve yönetici akışlarını denedi, hepsi geçti. Veritabanında atama ve durum kayıtları oluştu, roller değişmedi; Vercel'in son 30 dakikalık çalışma kayıtlarında satır yok.
- Yayındaki otomatik maddeler, geçiş anahtarı açmadan Vercel'e girişli tarayıcıdan denendi: 30/30, ayrıca HTTP'den HTTPS'e yönlendirme. Var olmayan bir hesapla 11. yanlış parola "Çok fazla deneme" ile durdu. 375 piksel genişlikte giriş, kayıt, aydınlatma ve ana sayfada yatay kayma yok. İkinci öğrenci, sahte fotoğraf ve çerez testleri yerelde yeniden geçti (115 test).
- Kontrol: lint, typecheck, 816 test ve 51 tarayıcı testi geçti.

## Alt faz 16.12: Teslim hazırlığı

Tarih: 29 Aralık 2026

- Kullanıcı kapsamı daralttı: proje yalnızca hocaya gösterilecek. SMTP, alan adı ve ayrı üretim ortamı yapılmadı; site Vercel girişinin arkasındaki deneme ortamında kaldı.
- `docs/SUNUM.md` eklendi: özet, gösterim sırası, olası sorular, sınırlar. README ve TECH_STACK içindeki kullanılmayan shadcn/ui bilgisi düzeltildi.
- Teslim ZIP'i yalnızca Git'teki dosyalardan üretilir (`git archive`); `.env.local`, anahtar, kullanıcı verisi ve derleme çıktısı girmez.
- Kontrol: ZIP boş bir klasöre açıldı; `npm ci` temiz, `npm audit` 0 açık, lint ve typecheck temiz, 816 test ve 51 tarayıcı testi (üretim derlemesiyle) geçti.
- Açık kalan: danışman onayı ve sürüm etiketi.

## Yeni görünüm (`tasarim/yeni` dalı)

Tarih: 29 Aralık 2026

- Kullanıcının Gemini'ye hazırlattığı tasarımın görünümü uygulandı: çivit mavisi renkler, logo, yuvarlak kartlar, simgeli kategoriler, noktalı durum rozetleri, yapışkan üst menü, yeni ana sayfa. Metin, yetki, veritabanı ve CSP değişmedi.
- Tasarımın kodu alınmadı: dış yazı tipi, simge ve stil dosyaları CSP'ye takılırdı. Simgeler sitenin içinde çizildi (`src/components/ui/icon.tsx`), yeni paket yok.
- Alınmayanlar: herkesin talebini gösteren liste (gizlilik), harita, oylama, arama ve uydurma istatistikler.
- "Hareketi azalt" ayarında geçişler tamamen kapandı; kısaltılmış süre, tema değişince yazı rengini birkaç kare geciktiriyordu.
- Kullanıcı eski görünümü artık istemiyor; `eski-tasarim` etiketi silinebilir, kod `72e18a3` kaydında kalır. Kullanıcı yeni görünümü onayladı; deneme sitesine ve `main`e alındı. Yayında herkese açık sayfalar, giriş yönlendirmesi ve CSP denetlendi; girişli sayfalar yayında yeniden denenmedi.
- Kontrol: lint, typecheck, 818 test ve 51 tarayıcı testi geçti.
- Kullanıcı yayındaki paneli gördü ve beğendi. İsteğiyle yarım duran yerler genişletildi: yeni talep formu iki sütun, yorum kutusu tam genişlik, bir veya iki talep varken kartlar satırı doldurur. Kontrol: lint, typecheck, 818 test, 51 tarayıcı testi.
- Profil sayfası iki kart yan yana, kullanıcı detayı tam genişlik oldu (kullanıcı isteği). Kontrol: lint, typecheck, 818 test, 51 tarayıcı testi.

## Ana sayfadan arıza bildirme (`tasarim/hizli-bildirim` dalı)

Tarih: 29 Aralık 2026

- Oturumsuz ziyaretçi ana sayfada kategori, konum, başlık ve açıklamayı yazar; "Devam et" girişe götürür. Öğrenci girişten sonra dolu gelen yeni talep formuna gider, önceliği ve isterse fotoğrafı ekleyip gönderir. Diğer roller panele gider.
- Yazılanlar girişten önce sunucuya gönderilmez; yalnızca o sekmenin `sessionStorage` alanında durur. Talep açılınca ve çıkışta silinir. Veritabanı, RLS, CSP ve `createRequest` değişmedi.
- Girişteki `devam` alanı adres taşımaz; yalnızca sabit yeni talep sayfasını seçer (açık yönlendirme yok).
- "Nasıl çalışır?" ve durum açıklamaları `/nasil-calisir` sayfasına taşındı.
- Sayfa geçişleri 300 ms'lik yumuşak bir belirmeyle açılır; "hareketi azalt" ayarında animasyon görünmez.
- Sınır: e-posta onayı başka sekmede açılırsa taslak oraya taşınmaz; ilk sekmeye dönüp giriş yapmak gerekir.
- Kontrol: lint, typecheck, 826 test ve 53 tarayıcı testi geçti (tarayıcı testleri Edge yerine Chromium ile).
- "Giriş yap" düğmeleri (üst menü, giriş formu, e-posta onayı sayfası) yeşil oldu (kullanıcı isteği); renk `globals.css` içindeki `--sign-in` belirtecinden gelir. Kontrol: lint, typecheck, 828 test ve 53 tarayıcı testi (Chromium) geçti.

## Kullanım kılavuzu

Tarih: 29 Aralık 2026

- `README.md` kullanıcı isteğiyle kullanım kılavuzu oldu: roller, talep durumları, adım adım kullanım, sık sorunlar, kurulum. Ödev ölçütleri README'den çıktı; ilgili belgeler `docs/` içinde duruyor.
- Ekran görüntüleri (`docs/gorseller/`) sahte Supabase ve uydurma hesaplarla alındı. Kod değişmedi.

## Ara sıra düşen tarayıcı testi

Tarih: 29 Aralık 2026

- "personel: süzme, atama…" testi GitHub'da iki kez, tarayıcı konsolundaki 404 satırı yüzünden düştü; testin adımları tamamlanmıştı. Yerelde Chromium ile 76 denemede tekrarlanmadı, nedeni bulunamadı.
- Test artık hatalı isteğin adresini de yazar (`e2e/app.ts`); tekrar düşerse neden buradan görülür. Denetim gevşetilmedi.
