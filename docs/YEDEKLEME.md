# Yedekleme ve geri dönme

Ücretsiz Supabase otomatik yedek almaz. Yedeği proje sahibi bu komutlarla alır.

## Ne, ne zaman

| Konu | Kural |
|---|---|
| Sıklık | Haftada bir; ayrıca her üretim migration'ından ve toplu işlemden hemen önce |
| İçerik | Hesaplar (parola özetiyle), talepler, yorumlar, bildirimler, denetim kaydı, fotoğraf dosyaları |
| İçermez | Tablo yapısı ve kurallar (Git'teki migration'lardan kurulur), Supabase panel ayarları, anahtarlar |
| Yer | Proje klasörünün dışında, şifreli disk veya şifreli arşiv. Git'e, e-postaya ve herkese açık buluta konmaz |
| Saklama | En çok 30 gün. Eskisini elle sil; aydınlatma metni bu süreyi söyler |
| En kötü durumda kayıp | Son yedekten sonra girilen veriler |

## Yedek alma

```powershell
npm run yedek -- D:/KampusFix-yedek
```

Komut `.env.local` dosyasındaki projeyi yedekler ve yalnızca okur. Supabase CLI'a giriş yapılmış olmalıdır. Sonunda tablo başına satır sayısını yazar; "dosyası bulunamayan fotoğraf" 0 olmalıdır.

Üretimi yedeklemek için değerler `.env.uretim.local` dosyasına yazılır (Git dışıdır):

```powershell
node --env-file=.env.uretim.local scripts/yedek.mjs al D:/KampusFix-yedek
```

## Yedeği deneme

Yedeği bellekteki boş veritabanına yükler ve satırları karşılaştırır; hiçbir projeye dokunmaz. Ayda bir yapılır.

```powershell
$env:YEDEK = "D:/KampusFix-yedek/KLASOR_ADI"; npx vitest run tests/db/backup.test.ts; Remove-Item Env:YEDEK
```

## Geri dönme

Dolu projenin üzerine yazılmaz; komut dolu veritabanında kendiliğinden durur. Yeni bir proje açılır:

1. Yeni Supabase projesi aç, migration'ları uygula ve panel ayarlarını yap (`docs/YAYIN.md`, "Supabase projesi").
2. `npm run yedek:geri -- D:/KampusFix-yedek/KLASOR_ADI` çalıştır. Klasöre `geri-yukle.sql` yazılır, veritabanına dokunulmaz.
3. `npx supabase@3.8.0 db query --remote=YENI_PROJE_KODU --file D:/KampusFix-yedek/KLASOR_ADI/geri-yukle.sql` çalıştır.
4. `fotograflar` klasöründeki dosyaları Supabase panelinde **Storage → request-photos** deposuna, adlarını değiştirmeden yükle.
5. Vercel'deki Supabase ayarlarını yeni projeninkilerle değiştir ve yeniden yayınla.
6. `docs/SMOKE_TEST.md` listesini uygula. Herkes yeniden giriş yapar; parolalar aynı kalır.
7. Yedekten sonra silinmesi istenen hesap olduysa yeniden sil.

## Denendi mi?

29 Aralık 2026: `kampusfix-dev` projesinin gerçek yedeği alındı ve bellekteki boş veritabanına geri yüklendi; bütün satırlar geldi. Yeni bir Supabase projesine geri yükleme denenmedi (3-5. adımlar), çünkü boş bir proje gerektirir. Üretim projesi veri girilmeden önce bunun için kullanılabilir.
