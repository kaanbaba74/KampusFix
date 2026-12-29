# 🔒 Güvenlik Planı (EN YÜKSEK ÖNCELİK)

Çelişki durumunda **güvenlik > doğruluk > UX > hız > hız/token tasarrufu**.

## 1. Korunan varlıklar
Kullanıcı hesapları · talep içerikleri (konum, açıklama) · yüklenen fotoğraflar · rol/yetki bilgisi · denetim kayıtları.

## 2. Tehdit modeli (özet)
| Tehdit | Önlem | Faz |
|---|---|---|
| Başkasının talebini görme/değiştirme (IDOR) | RLS + sahiplik kontrolü sunucuda | 2-3 |
| Yetki yükseltme (student→admin) | Rol sadece admin tarafından; DB trigger ile `role` kolonu korunur | 2 |
| SQL enjeksiyonu | Supabase istemcisi/parametreli sorgu, ham SQL yok | 2-3 |
| XSS | React kaçışlaması, `dangerouslySetInnerHTML` yasak, CSP | 1 |
| CSRF | Server Actions origin kontrolü, `SameSite` çerezler | 1-2 |
| Brute-force / spam | Rate limit (giriş, talep, yorum, yükleme) | 3 |
| Zararlı dosya yükleme | Tür + boyut + magic-byte kontrolü, özel bucket, imzalı URL | 3 |
| Sır sızıntısı | `.env.local` Git dışı, gitleaks, `service_role` yalnızca sunucuda ve minimum kullanım | 1-2 |
| Bilgi sızıntısı (hata mesajı) | Genel hata mesajı, ayrıntı yalnızca güvenli log | 2-3 |
| Zafiyetli bağımlılık | `npm audit`, minimum paket | 6 |
| İnkâr (kim ne yaptı?) | `audit_log` tablosu | 4 |

## 3. Zorunlu kontroller
**Kimlik doğrulama:** Supabase Auth · güçlü parola politikası · e-posta doğrulama · `httpOnly`+`secure` çerez · oturum süresi dolunca güvenli yönlendirme · giriş denemesinde rate limit · hesap varlığını belli etmeyen hata mesajı.

**Yetkilendirme:** Her Server Action ve Route Handler başında `requireRole()` · `middleware`/proxy yalnızca ilk filtre, asıl koruma sunucu + RLS · istemciden gelen `user_id`/`role`/`status` **asla** güvenilmez; kimlik `auth.getUser()` ile sunucuda alınır.

**Veritabanı:** Tüm tablolarda RLS **açık** · varsayılan reddet · en az ayrıcalık · `security definer` fonksiyonlarda `search_path` sabit · FK, `CHECK`, `NOT NULL`, enum kısıtları.

**Girdi/Çıktı:** Her girdi Zod ile sunucuda doğrulanır (uzunluk, tür, enum) · çıktı kaçışlı · yükleme: yalnızca `image/jpeg|png|webp`, ≤ 3 MB, rastgele dosya adı.

**İstek sınırları (15 dakikada en çok, `src/lib/rate-limit.ts`):**

| İşlem | IP | E-posta veya kullanıcı | IP + e-posta |
|---|---|---|---|
| Giriş | 100 | 50 | 10 |
| Kayıt | 60 | 5 | yok |
| Parola sıfırlama isteği | 60 | 5 | yok |
| Yeni parola kaydı | 60 | yok | yok |
| Talep açma | yok | 5 (ayrıca veritabanında günde 20) | yok |
| Fotoğraf yükleme | yok | 10 | yok |
| Yorum yazma | yok | 15 (ayrıca veritabanında öğrenciye günde 100) | yok |
| Rol değiştirirken parola doğrulama | yok | 10 | yok |

Sayaç servisi (Upstash) yoksa aynı sınırlar sunucu belleğinde sayılır; her sunucu kopyası ayrı sayar, bu yüzden toplam sınır gevşer. IP, `x-forwarded-for` başlığının son değeridir. Vercel bu başlığı kendisi yazar; başka bir barındırmada başlığı yazan güvenilir bir ara sunucu gerekir. Sınıra takılan form HTTP 429 değil, formdaki hata mesajıyla yanıt alır.

**Fotoğraflar:** Kurallar `src/features/requests/` içindeki `photo-rules.ts`, `process-photo.ts` ve `photo-storage.ts` dosyalarında, depo ve RLS `docs/DATABASE.md` içindedir.
- Yalnızca JPEG, PNG ve WebP, en çok 3 MB. Bildirilen tür ile dosyanın ilk baytları aynı olmalı; SVG ve çalıştırılabilir dosya bu yüzden geçemez.
- Görüntü açılıp WebP olarak yeniden yazılır. EXIF (konum, cihaz, tarih) ve dosyaya gizlenmiş içerik silinir, gönderilen dosyanın kendisi saklanmaz.
- Dosya adını veritabanı rastgele üretir; kullanıcının dosya adı hiçbir yere yazılmaz.
- Yüklemeyi sunucu anahtarı yapar, çünkü kullanıcının oturumuna yazma izni vermek denetimi atlatırdı. Anahtar yalnızca `requireRole("student")` ve dosya denetiminden sonra kullanılır.
- Fotoğraf `/panel/talepler/<id>/foto` adresinden açılır: rol ve sahiplik denetlenir, 60 saniyelik imzalı adrese yönlendirilir. Bu süre içinde imzalı adresi ele geçiren de fotoğrafı açabilir.
- Talebe bağlanamayan fotoğraf hemen, kesilen işlemden kalan dosya bir saat sonraki ilk yüklemede silinir. Talep kapandıktan 90 gün sonra fotoğrafı silinir (`docs/DATABASE.md`).

**Talep detayı, yorum ve geçmiş:** Kurallar `src/features/requests/` içindeki `request-detail.ts`, `comment-actions.ts` ve `change-request.ts` dosyalarında, veritabanı tarafı `docs/DATABASE.md` içindedir.
- Olmayan, başkasına ait ve kimliği bozuk talep aynı 404 yanıtını verir. Bu yüzden `loading.tsx` detay sayfasının üst klasörlerine konmaz; konursa kod 200 olur.
- Yorumun yazarı formdan alınmaz. Yorum düz metin gösterilir; HTML çalışmaz.
- Kapalı talebe yorum yazılamaz. Durumu yalnızca personel ve yönetici, yalnızca izinli geçişlerle değiştirir.
- Öğrenciye personelin adı veya kimlik numarası gönderilmez. `audit_log` tablosunu yalnızca yönetici okur; diğerleri kısıtlı geçmişi görür.

**Personel işlemleri:** Kurallar `src/features/requests/` içindeki `change-request.ts`, `team-actions.ts` ve `team-requests.ts` dosyalarındadır.
- Liste ve işlemler yalnızca personel ve yöneticiye açıktır; rol hem sunucuda hem veritabanında denetlenir. Öğrenci `/panel/personel` adresinde 404 alır, bu yüzden o klasöre de `loading.tsx` konmaz.
- Personel yalnızca durum, öncelik ve atanan kişiyi değiştirir. Formda başka alan varsa istek tümden reddedilir.
- Öğrenciye atamayı ve izinsiz durum geçişini veritabanı da reddeder. Aynı anda gelen iki değişiklikten ikincisi yazılmaz.
- Her değişiklik, işlemi yapanla birlikte `audit_log` tablosuna düşer.

**Bildirimler:** Kurallar `src/features/notifications/` ve `docs/DATABASE.md` içindedir.
- Bildirimi yalnızca veritabanı yazar; istemci de sunucu anahtarı da ekleyemez. Herkes yalnızca kendi bildirimini okur ve yalnızca okundu bilgisini değiştirir.
- Öğrenciye giden bildirimde personelin adı, kimlik numarası, öncelik veya atama bilgisi yoktur.

**Yönetim:** Kurallar `src/features/admin/` içindedir. Sayfalar `/panel/yonetim` altındadır; yönetici dışındaki 404 alır, bu yüzden bu klasörlere `loading.tsx` konmaz.
- Rol değiştirmek için yönetici parolasını yeniden yazar. Gerekçe: açık bırakılmış veya çalınmış bir oturum, parola bilinmeden kalıcı yönetici hesabı açamasın. Durum ve atama değişikliği geri alınabildiği için parola istemez.
- Doğrulama için açılan geçici oturum tarayıcıya yazılmaz ve hemen kapatılır. Parola loglanmaz, yanıtta geri gönderilmez.
- Yönetici kendi rolünü değiştiremez, onaylanmamış e-postaya yetki veremez, bu arada değişmiş rolün üzerine yazamaz; üçünü de veritabanı denetler.
- Denetim kaydı ekranı salt okunurdur; `audit_log` için değiştirme ve silme yetkisi uygulamanın hiçbir rolünde yoktur. Kayıtlarda ad, e-posta veya talep metni tutulmaz.

**HTTP başlıkları (Faz 1):** `Content-Security-Policy`, `Strict-Transport-Security`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy`, `X-Frame-Options: DENY` (veya `frame-ancestors 'none'`), `Cross-Origin-Opener-Policy` ve `Cross-Origin-Resource-Policy: same-origin`. Kullanılmayan `/_next/image` ucu kapalıdır.

**Gizlilik (KVKK):** Gereksiz kişisel veri toplama · fotoğraf yalnızca yetkili kişiye, kapanıştan 90 gün sonra silinir · aydınlatma metni `/aydinlatma` adresinde, veri sorumlusunun adı ve e-postası Vercel ayarından gelir. Saklama süresi, hizmet sağlayıcı veya toplanan bilgi değişirse metin de değiştirilir. Metin hukuki görüş değildir; yayından önce danışman onaylamalı, özellikle hukuki sebep ve yurt dışına aktarım bölümü. Hesap silme isteği elle karşılanır (`docs/YAYIN.md`).

**Kayıtlar ve kesinti:** Sunucu kaydının tek yolu `src/lib/log.ts` dosyasıdır; her satır JSON'dur.
- Yalnızca olay adı, hata kodu, süre ve sayfa yolu yazılır. Parola, token, anahtar, e-posta, ad, kimlik numarası ve talep metni yazılmaz; Next.js'in kendi satırları da maskelenir.
- Kullanıcının gördüğü hata kodu, `request.failed` satırındaki `digest` ile aranır.
- Supabase çağrıları süre sınırlıdır (`src/lib/supabase/time-limits.ts`). Supabase'e ulaşılamazsa yetki verilmez, oturum da silinmez.
- `/saglik` herkese açıktır; yalnızca "calisiyor" (200) veya "sorun-var" (503) der. Sonuç 10 saniye saklanır, bu yüzden Supabase'e istek yağdırmak için kullanılamaz.
- `/bakim` günlük temizliği yapar ve yalnızca `CRON_SECRET` parolasıyla açılır (`tests/auth/maintenance.test.ts`). Parola yoksa veya 32 karakterden kısaysa hiçbir çağrı kabul edilmez. Tekrar çağrılması zararsızdır.
- Kullanıcı verisi istekler arasında paylaşılan önbelleğe konmaz (`tests/auth/two-accounts.test.ts`).

## 4. OWASP Top 10 eşlemesi
A01 Erişim kontrolü → RLS + `requireRole` · A02 Kriptografi → HTTPS/HSTS, Supabase Auth · A03 Enjeksiyon → Zod + parametreli sorgu · A04 Güvensiz tasarım → bu tehdit modeli · A05 Yanlış yapılandırma → başlıklar, env kontrolü · A06 Eski bileşenler → `npm audit` · A07 Kimlik hataları → rate limit, oturum kuralları · A08 Bütünlük → lockfile, gitleaks · A09 Loglama → `audit_log` · A10 SSRF → kullanıcıdan URL alıp sunucuda çekme **yok**.

## 5. Teslim öncesi güvenlik kontrol listesi
Faz 15'te dolduruldu. Ayraç içindeki dosya maddeyi her çalıştırmada sınar (`docs/TEST.md`).
- [x] `npm audit` yüksek/kritik açık yok (29.12.2026, 0 açık; her gönderimde GitHub'da yeniden çalışır)
- [x] gitleaks temiz; repoda gerçek anahtar yok (29.12.2026, GitHub'da yeşil; her gönderimde yeniden çalışır)
- [x] `service_role` hiçbir `"use client"` dosyasında/pakette yok (`e2e/security.spec.ts`, `src/lib/client-bundle.test.ts`)
- [x] Tüm tablolarda RLS açık; student başkasının talebini okuyamıyor/değiştiremiyor (`tests/db`, `e2e/access.spec.ts`)
- [x] student kendi rolünü/durumunu değiştiremiyor (`tests/db/rls-profiles.test.ts`, `e2e/access.spec.ts`)
- [x] Giriş yapmadan `/panel` ve altındaki hiçbir sayfaya erişilemiyor (`e2e/access.spec.ts`)
- [x] Güvenlik başlıkları dönüyor (`e2e/security.spec.ts`)
- [x] Rate limit çalışıyor; form 429 yerine hata mesajı alır (`e2e/security.spec.ts`, `tests/auth/rate-limit.test.ts`)
- [x] Zararlı dosya (örn. `.exe`/`.svg` adı değiştirilmiş) reddediliyor (`e2e/security.spec.ts`)
- [x] Hata ekranlarında yığın izi / SQL / anahtar görünmüyor (`e2e/security.spec.ts`)
