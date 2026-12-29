# Yayın

## Ortamlar

| | Geliştirme | Staging (deneme sitesi) | Üretim (gerçek site) |
|---|---|---|---|
| Nerede | bu bilgisayar | Vercel, Preview, `staging` dalı | Vercel, Production, `main` dalı |
| Veritabanı | `kampusfix-dev` | `kampusfix-dev` | ayrı proje |
| İstek sayacı (Upstash) | bellekte | ücretsiz veritabanı | 16.10'da kararlaştırılacak |
| Kim açabilir | sen | yalnızca Vercel hesabın | herkes |
| Günlük bakım | elle | elle | Vercel, her gün |

Upstash'in ücretsiz planı tek veritabanı verir. Sayaçlar ortam adıyla ayrıldığı için ikisi aynı veritabanını kullansa da karışmaz; tam ayrım için ikinci, ücretli bir veritabanı gerekir.

Staging'e gerçek öğrenci verisi girilmez. Üretim anahtarı staging'e veya bu bilgisayardaki `.env.local` dosyasına yazılmaz.

## Ayarlar

Vercel'de **Settings → Environment Variables** altında, Preview ve Production için ayrı ayrı girilir. Eksik veya hatalı ayar varsa yayın durur, açık olan sürüm değişmez (`deploy-env.ts`). Ayar değişikliği ancak yeni yayında geçerli olur.

| Ad | Nereden | Gizli |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase → Project Settings → API | hayır |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | aynı yer, publishable/anon anahtar | hayır |
| `SUPABASE_SERVICE_ROLE_KEY` | aynı yer, secret/service_role anahtar | **evet** |
| `SITE_URL` | sitenin kendi adresi, `https://` ile | hayır |
| `UPSTASH_REDIS_REST_URL` | Upstash → veritabanı → REST API | hayır |
| `UPSTASH_REDIS_REST_TOKEN` | aynı yer | **evet** |
| `CRON_SECRET` | en az 32 rastgele karakter; staging ve üretimde farklı | **evet** |
| `DATA_CONTROLLER_NAME` | aydınlatma metnindeki ad | hayır, herkes görür |
| `CONTACT_EMAIL` | aydınlatma metnindeki başvuru adresi | hayır, herkes görür |

Kolay yol: `node scripts/vercel-ayarlari.mjs https://SITE_ADRESI` eksik değerleri sorar, dokuz ayarı panoya koyar; Vercel'de **Key** kutusuna tek seferde yapıştırılır. Üretimde ikinci değer olarak `.env.uretim.local` yazılır.

Gizli olanlar Vercel'de "Sensitive" işaretlenir. Rastgele değer üretmek için:

```powershell
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

## Supabase projesi

Yeni proje Frankfurt (`eu-central-1`) bölgesinde açılır. Ücretsiz planda aynı anda en çok iki etkin proje olabilir; proje bir hafta kullanılmazsa durdurulur ve panelden yeniden açılır.

1. Migration'ları ön denemeyle, sonra gerçekten uygula: `npx supabase@3.8.0 db push --remote=PROJE_KODU --dry-run`, sonra `--dry-run` olmadan.
2. **Authentication → URL Configuration:** Site URL = `SITE_URL`; Redirect URLs = `SITE_URL/kayit/onay` ve `SITE_URL/parola-yenile`. Joker (`*`) kullanılmaz.
3. **Authentication → Sign In / Providers → Email:** açık, e-posta onayı zorunlu, en kısa parola 10. Anonim giriş kapalı.
4. **Authentication → Emails → SMTP Settings:** kendi e-posta hizmetimiz. Hazır servis yalnızca proje ekibine, saatte 2 e-posta gönderir.
5. `npm run db:check` bütün denetimleri geçmeli (üretim için `node --env-file=.env.uretim.local node_modules/vitest/vitest.mjs run --config vitest.remote.config.ts`).

## Yayın adımları

Sıra atlanmaz. Bir adım kalırsa sonraki adıma geçilmez.

1. GitHub'da **Kontroller** ve **Secret taraması** yeşil.
2. Migration varsa önce `kampusfix-dev`: dry-run, uygulama, `npm run db:check`.
3. `main`'i `staging` dalına gönder; Vercel staging'i yayınlar.
4. Staging'de `docs/SMOKE_TEST.md`.
5. Migration varsa üretim yedeği al (`docs/YEDEKLEME.md`), sonra üretimde dry-run ve uygulama. Migration eski kodla da çalışmalı; koddan önce uygulanır.
6. Üretimi yayınla.
7. Üretimde `docs/SMOKE_TEST.md`.
8. Sürüm etiketi: `git tag -a vX.Y.Z -m "..."` ve `git push origin vX.Y.Z`.

Üretime `main` dalına gönderim otomatik çıkar. Test geçmeden çıkmaması için Vercel'de **Settings → Deployment Protection / Checks** altında GitHub'daki `kod` ve `tarayici` işleri zorunlu yapılır. Hesapta bu seçenek yoksa `main`'e yalnızca kontrolleri yeşil olmuş değişiklik gönderilir.

## Geri alma

| Sorun | Yapılacak | Süre |
|---|---|---|
| Yeni sürüm bozuk | Vercel → Deployments → önceki sürüm → **Instant Rollback**. Ücretsiz plan yalnızca bir önceki sürüme döner | bir dakikadan kısa |
| Ayar yanlış | Ayarı düzelt, **Redeploy** | birkaç dakika |
| Migration bozuk | Eski dosya değiştirilmez; düzelten yeni migration yazılır, 2-5. adımlar | |
| Veri kaybı veya bozulması | `docs/YEDEKLEME.md`, "Geri dönme" | |
| Anahtar sızdı | Supabase veya Upstash'te anahtarı yenile, Vercel'e yaz, yeniden yayınla, eskisini kapat | |

Geri alma sonrası Vercel yeni gönderimleri kendiliğinden canlıya almaz; düzeltme hazır olunca Vercel'de yeni sürüm elle canlıya alınır (**Promote**).

## İlk yönetici

1. Sitede normal bir öğrenci gibi kayıt ol ve e-postadaki bağlantıyla onayla.
2. Supabase panelinde **doğru projede** SQL Editor'ü aç, adresi değiştirip çalıştır:

```sql
update public.profiles set role = 'admin'
where id = (select id from auth.users where email = 'ADMIN_E_POSTASI' and email_confirmed_at is not null)
returning role;
```

3. Sonuçta tek satır `admin` görünmeli. Boşsa adres yanlış veya onaylanmamıştır.
4. Siteye yeniden gir; menüde **Kullanıcılar** ve **Denetim kaydı** görünür. Personeli buradan yetkilendir, bir daha SQL kullanma.
5. İkinci bir yönetici belirle; yönetici kendi rolünü değiştiremez ve tek hesap kaybolursa panele kimse giremez.

## Hesap silme isteği (KVKK)

1. İsteğin hesabın e-postasından geldiğini doğrula.
2. Yönetici, kişinin taleplerinde ad, telefon veya yüz görünen fotoğraf olup olmadığına bakar.
3. Supabase → Authentication → Users → kişi → **Delete user**. Profili ve bildirimleri silinir; talepleri kişiden kopar.
4. Metinde veya fotoğrafta kişisel bilgi varsa ayrıca silinir; bunun için ekran yoktur, SQL gerekir.
5. En geç 30 gün içinde yanıt ver. Yedekten geri dönülürse silme tekrarlanır.

## İzleme

- **Uptime:** Dış servis `https://ADRES/saglik` adresini 5 dakikada bir yoklar; 200 dışında bir yanıtta e-posta atar. Bu yoklama veritabanına da ulaştığı için ücretsiz projenin kullanılmadı diye durdurulmasını önlemesi beklenir; denenmedi.
- **Kayıtlar:** Vercel → Logs. Ücretsiz planda yalnızca son 1 saat görünür. Kullanıcının verdiği hata kodu `digest` olarak aranır.
- **Günlük bakım:** Vercel → Settings → Cron Jobs → `/bakim`. Başarılı çalışmada `photos.maintenance` satırı düşer.
- **Haftalık:** yedek al, Supabase kullanım sayfasına bak (500 MB veritabanı, 1 GB dosya).

## Bilinen sınırlar

- Ücretsiz planlarda otomatik yedek ve çalışma garantisi yoktur.
- Staging ile geliştirme aynı veritabanını kullanır.
- `/saglik` hesap servisini ve fotoğraf deposunu ayrıca denetlemez.
- Safari, Firefox, gerçek telefon ve ekran okuyucu otomatik denenmez.
