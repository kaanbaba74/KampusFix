# Çalışma Planı: alt fazlar

Kural: Alt fazlar arasında sorulmadan devam edilir ve her alt faz ayrı commit edilir. Yeni bir ana faza gelince durulur ve kullanıcıya haber verilir (28.12.2026 kullanıcı kararı).
Ana liste `TODO.md`, faz ayrıntıları `faz/`, yapılan işin kaydı `YAPILANLAR.md` dosyasındadır.

## Hazırlık
- [x] 0.1 Zip incelendi, proje kopyalandı, bu plan yazıldı (28.12.2026)
- [x] 0.2 Node.js 24.22.3 + npm 11.19.1 kuruldu, `npm ci` ve Faz 1 kontrolleri geçti (28.12.2026)

## Faz 2: Mimari, klasörler ve tasarım temeli
- [x] 2.1 Klasör yapısı (`components`, `features`, `types`, `supabase/migrations`) ve `server-only` koruması (28.12.2026)
- [x] 2.2 Tasarım belirteçleri: renk, boşluk, tipografi, odak; açık/koyu tema (28.12.2026)
- [x] 2.3 Ortak layout, mobil öncelikli navigasyon, ana sayfa (28.12.2026)
- [x] 2.4 Hata, yükleniyor ve 404 sayfaları (28.12.2026)
- [x] 2.5 Kabul testi: 360 px ve masaüstünde taşma, klavye kullanımı, lint, typecheck, test, build (28.12.2026)

## Faz 3: Ortam değişkenleri ve güvenlik başlıkları
Branch: `phase/03-env-guvenlik`. Yeni paket gerekmiyor.
- [x] 3.1 Zod ile env doğrulama; sunucu ve tarayıcı değişkenlerinin ayrılması (28.12.2026)
- [x] 3.2 Sabit güvenlik başlıkları, HSTS ve HTTPS yönlendirmesi, `poweredByHeader` kapalı (28.12.2026)
- [x] 3.3 Nonce tabanlı CSP; üretim derlemesinde tarayıcı denemesi (28.12.2026)
- [x] 3.4 Sunucu loglarında gizli değer ve kişisel veri maskeleme (28.12.2026)
- [x] 3.5 Kabul testi: tüm komutlar, başlıklar, tema ve hata sayfaları, yerel secret kontrolü (28.12.2026)
- [x] 3.6 Gitleaks'i CI'a ekleme, private GitHub deposuna ilk gönderim (28.12.2026)

## Faz 4: Supabase projesi ve veritabanı şeması
Branch: `phase/04-supabase-sema`. 4.1-4.6 Supabase hesabı gerektirmez.
- [x] 4.1 Test altyapısı: migration'ları boş PostgreSQL'e uygulayan Vitest yardımcısı (28.12.2026)
- [x] 4.2 Enum'lar (rol, kategori, öncelik, durum), TypeScript karşılıkları, `profiles`, `updated_at` trigger'ı (28.12.2026)
- [x] 4.3 `requests` tablosu: kısıtlar, silme davranışı, indeksler (28.12.2026)
- [x] 4.4 `request_comments` ve `audit_log` tabloları (28.12.2026)
- [x] 4.5 `docs/DATABASE.md`: tablo açıklaması, şema diyagramı, silme davranışları (28.12.2026)
- [x] 4.6 Uzak veritabanı kontrol komutu ve yerel kabul testi (28.12.2026)
- [x] 4.7 **Kullanıcı:** Supabase projesi, `.env.local`, migration'ların uygulanması; ardından uzak kontrol (28.12.2026)

Kapsam: Bu fazda RLS açık ve politika yok, yani `anon` ve `authenticated` hiçbir satıra erişemez. İzin veren politikalar Faz 6'da, profil oluşturan trigger Faz 5'te yazılır.

Araç gerekçeleri:
- `@electric-sql/pglite` (yalnızca geliştirme): Bu bilgisayarda Docker ve PostgreSQL yok. PGlite, PostgreSQL'i Node içinde çalıştırır; kısıtlar ve RLS hesap olmadan gerçekten denenir. Apache-2.0, bağımlılığı yok, uygulama paketine girmez.
- Supabase CLI (4.7, `npx` ile sabit sürüm, `package.json`'a eklenmez): Migration'ları geçmiş kaydıyla uygular. SQL Editor'e yapıştırmak bu kaydı tutmaz.

## Faz 5: Kayıt, giriş ve oturum
Branch: `phase/05-auth`. 5.1-5.6 Supabase panelinde işlem gerektirmez.
- [x] 5.1 `@supabase/ssr` ile sunucu istemcisi, çerez ayarları, `proxy.ts` içinde oturum yenileme (28.12.2026)
- [x] 5.2 Migration: yeni auth kullanıcısına daima `student` rolüyle profil açan trigger (28.12.2026)
- [x] 5.3 Kayıt ve e-posta onay sayfaları, form doğrulama, hesap varlığını belli etmeyen mesajlar (28.12.2026)
- [x] 5.4 Giriş, çıkış, `requireUser()`, korumalı `/panel` sayfası, menü (28.12.2026)
- [x] 5.5 Parola sıfırlama (29.12.2026)
- [x] 5.6 Uzak kontrol komutunun genişletilmesi ve yerel kabul testi (29.12.2026)
- [x] 5.7 **Kullanıcı:** Supabase panel ayarları, `.env.local` içine `SITE_URL`, migration onayı; ardından gerçek projede deneme (29.12.2026)

Kararlar:
- Bütün auth işlemleri sunucuda yapılır ve oturum çerezi `httpOnly` olur. Tarayıcı Supabase'e bağlanmadığı için ayrı bir tarayıcı istemcisi yazılmaz ve CSP değişmez.
- Ücretsiz planda 3 Haziran 2026'dan sonra açılan projeler, kendi SMTP'si olmadan e-posta şablonunu değiştiremiyor ([duyuru](https://supabase.com/changelog/46599-changes-to-email-template-customisation-on-free-tier)). Bu yüzden hazır şablonla çalışan PKCE akışı kullanılır. Sonucu: parola sıfırlama bağlantısı, istendiği tarayıcıda açılmalıdır.
- E-postadaki dönüş adresi istek başlığından değil, yeni `SITE_URL` değişkeninden üretilir.
- Kayıtta yalnızca e-posta ve parola istenir. Ad, Faz 7'deki profil sayfasında girilir.
- Upstash ile rate limit planlandığı gibi Faz 8'dedir; o zamana kadar yalnızca Supabase'in kendi sınırları vardır.

Paket gerekçesi, `@supabase/ssr` 0.12.7: Supabase'in çerez tabanlı oturum için resmi paketi. Parçalı çerez, PKCE ve oturum yenilemeyi elle yazmak hataya açık olur. MIT, kurulu `supabase-js` 2.120.0 ile uyumlu (`^2.114.0` ister), tek bağımlılığı `cookie`.

## Faz 6: Rol yetkilendirme ve RLS
Branch: `phase/06-rol-rls`. 6.1-6.5 Supabase'e dokunmaz; her şey yerel PostgreSQL ve sahte sunucuyla denenir. Yeni paket gerekmiyor.
- [x] 6.1 `requireRole()`: rol her istekte sunucuda veritabanından okunur (29.12.2026)
- [x] 6.2 Migration: rol okuyan veritabanı fonksiyonu, `profiles` politikaları (29.12.2026)
- [x] 6.3 Migration: `requests` ve `request_comments` politikaları (29.12.2026)
- [x] 6.4 Migration: `audit_log` politikası, otomatik denetim kaydı, rol değiştirme işlemi (29.12.2026)
- [x] 6.5 `docs/DATABASE.md` yetki tablosu, uzak kontrol komutunun genişletilmesi, yerel kabul testi (29.12.2026)
- [x] 6.6 **Kullanıcı:** migration onayı, gerçek projede denetim, GitHub'a gönderme onayı (29.12.2026)

Kararlar:
- Rol, oturum anahtarının (JWT) içinden değil `profiles` tablosundan okunur. Böylece rolü alınan kişinin yetkisi, anahtarının süresi dolmadan hemen biter.
- Politikası olmayan işlem reddedilir. Bilerek kapalı olan işlemler `docs/DATABASE.md` içindeki yetki tablosunda yazılır ve test edilir.
- Hangi satır sorusunu RLS, hangi alan sorusunu kolon yetkisi yanıtlar. Örneğin öğrenci `role`, `status`, `assigned_to` ve `created_by` alanlarını hiç gönderemez.
- Rol değişikliği yalnızca sunucunun çağırabildiği tek bir veritabanı fonksiyonuyla yapılır. Yönetim ekranı Faz 12'dedir.
- Denetim kaydını trigger yazar. Personelin yazma yetkisi bu fazda açıldığı için kayıt Faz 11-12'ye bırakılmadı.
- Durum geçiş kuralları Faz 10'da, çakışma kontrolü Faz 11'de kalır.

## Faz 7: Öğrenci paneli ve profil
Branch: `phase/07-ogrenci-paneli`. Yeni paket ve yeni migration gerekmiyor: gereken politika, yetki ve indeksler Faz 4 ve 6'da kuruldu.
- [x] 7.1 Veri katmanı: yalnızca oturum sahibinin taleplerini okuyan sunucu sorguları, filtre ve sayfa parametresinin doğrulanması (29.12.2026)
- [x] 7.2 Öğrenci ana paneli: açık ve sonuçlanan talepler, yeni talep bağlantısı, panel menüsü, boş/yükleniyor/hata durumları (29.12.2026)
- [x] 7.3 `Taleplerim`: durum filtresi ve sayfalama (29.12.2026)
- [x] 7.4 Profil: bilgileri gösterme, yalnızca ad soyad düzenleme (29.12.2026)
- [x] 7.5 Yerel kabul testi: 360 px ve masaüstü, üretim derlemesi, belgeler (29.12.2026)
- [x] 7.6 Gerçek geliştirme projesinde denetim, `main`'e birleştirme, GitHub'a gönderme (29.12.2026)

Kararlar:
- Sorgular kullanıcı kimliğini parametre olarak almaz, oturumdan kendileri okur. Sahiplik hem sorguda hem RLS'de denetlenir.
- `/panel` ve `/panel/profil` her role açık, `Taleplerim` yalnızca öğrenciye. Personel paneli Faz 11'de gelene kadar personel kısa bir bilgi görür.
- Talep formu Faz 8'de, talep detayı Faz 10'da. "Yeni talep" bağlantısı şimdilik bunu söyleyen bir sayfaya gider; listedeki talepler tıklanmaz.
- Sayfalama toplam sayıyı hesaplamaz; bir kayıt fazla okuyup sonraki sayfanın olup olmadığına bakar.
- Ad soyad isteğe bağlıdır; kullanıcı sonradan silebilir.

## Faz 8: Talep oluşturma ve girdi doğrulama
Branch: `phase/08-talep-olusturma`. Yeni paket gerekmiyor: sayaç servisine `fetch` ile bağlanılır.
- [x] 8.1 Doğrulama kuralları: form alanlarının tek Zod şeması ve testleri (29.12.2026)
- [x] 8.2 Veritabanı: çift gönderimi engelleyen gönderim numarası ve günlük talep sınırı (yeni migration) (29.12.2026)
- [x] 8.3 İstek sınırlama: ortak sayaç, servis yoksa yedek davranış; giriş, kayıt ve parola sıfırlamaya uygulama (29.12.2026)
- [x] 8.4 Talep kaydı: sunucuda rol, alan ve sınır denetimi; çift gönderimde tek talep (29.12.2026)
- [x] 8.5 Talep formu: istemci doğrulaması, erişilebilir hata ve başarı bildirimi (29.12.2026)
- [x] 8.6 Yerel kabul testi: 360 px ve masaüstü, üretim derlemesi, belgeler (29.12.2026)
- [x] 8.7 Gerçek geliştirme projesine migration, `main`'e birleştirme, GitHub'a gönderme (29.12.2026)

Kararlar:
- Sayaç servisi (Upstash) yoksa veya yanıt vermezse istekler ne sınırsız kalır ne de tümden durur: aynı sınırlar sunucunun belleğinde sayılır. Tümden durdurmak küçük bir arızada herkesi dışarıda bırakırdı. Bellek sayacı her sunucu kopyasında ayrıdır; talepte asıl güvence veritabanındaki günlük sınırdır, girişte Supabase'in kendi sınırlarıdır.
- Günlük sınır veritabanındadır, çünkü öğrenci kendi oturumuyla uygulamayı atlayıp Supabase'e doğrudan istek atabilir.
- Aynı form iki kez gönderilirse ikinci istek yeni kayıt açmaz ve başarı sayılır. Aynı numarayla farklı içerik gelirse kullanıcıya sorulur.
- Formda olmayan bir alan gönderilirse istek tümden reddedilir.

## Faz 9: Fotoğraf yükleme ve depolama
Branch: `phase/09-fotograf-yukleme`.
- [x] 9.1 Veritabanı ve depolama: private bucket, fotoğraf kaydı, erişim kuralları (yeni migration) (29.12.2026)
- [x] 9.2 Fotoğraf denetimi: boyut, tür, dosya imzası, bozuk dosya, EXIF temizliği (29.12.2026)
- [x] 9.3 Sunucu akışı: yükleme, istek sınırı, yarım kalan yüklemenin temizliği, imzalı URL (29.12.2026)
- [x] 9.4 Arayüz: formda fotoğraf seçimi, listede gösterim, CSP ve istek boyutu sınırı (29.12.2026)
- [x] 9.5 Yerel kabul testi: 360 px ve masaüstü, üretim derlemesi, belgeler (29.12.2026)
- [x] 9.6 Gerçek geliştirme projesine migration, `main`'e birleştirme, GitHub'a gönderme (29.12.2026)

Kararlar:
- **Paket:** `sharp` doğrudan bağımlılık yapılır. Next.js'in isteğe bağlı bağımlılığı olarak zaten kurulu ve lockfile'da; aynı sürüm sabitlenir, yeni kod inmez. Dosyayı gerçekten çözüp yeniden yazmadan bozuk dosya anlaşılmaz ve EXIF (konum, cihaz) güvenle silinmez; bunu elle yazmak daha risklidir.
- **Saklanan dosya:** Her fotoğraf en çok 1600 px WebP olarak yeniden yazılır. Kullanıcının gönderdiği dosyanın kendisi saklanmaz, EXIF kalmaz.
- **Yükleyen:** Depoya yalnızca sunucu anahtarı yazar. Öğrencinin oturumuna yazma izni verilseydi uygulamayı atlayıp denetlenmemiş dosya yükleyebilirdi. Okuma ise kullanıcının kendi oturumuyla yapılır ve Storage RLS'de denetlenir.
- **Yarım yükleme:** Dosyadan önce `request_photos` kaydı açılır, talep kaydı fotoğrafa tek işlemde bağlanır. Talebe bağlanmayan fotoğraf hemen, bu olmazsa bir saat sonra gelen ilk yüklemede silinir.
- **Gösterim yeri:** Bu fazda `Taleplerim` listesindeki kartta, açılınca yüklenen bölüm. Faz 10'da aynı bileşen talep detayına taşınır. Personel için adres hazırdır, ekranı Faz 11'dedir.
- **Silme ve kapama:** Talep kapanınca fotoğraf kalır. Talep silinirse (bugün yalnızca sunucu anahtarı yapabilir) fotoğraf sahipsiz kalır ve sonraki temizlikte silinir. Fotoğrafı sonradan değiştirme veya silme bu fazda yok.

## Faz 10: Talep detayı, yorumlar ve durum geçmişi
Branch: `phase/10-talep-detayi`.
- [x] 10.1 Veritabanı: durum geçiş tablosu, yorum kuralları, kişi bilgisi sızdırmayan okuma (yeni migration) (29.12.2026)
- [x] 10.2 Sunucu: talep detayı, sayfalı yorum ve geçmiş okuma, durum değiştirme (29.12.2026)
- [x] 10.3 Yorum ekleme: doğrulama, istek sınırı, çift gönderim koruması (29.12.2026)
- [x] 10.4 Arayüz: detay sayfası, yorumlar, geçmiş; fotoğraf listeden detaya taşınır (29.12.2026)
- [x] 10.5 Yerel kabul testi: 360 px ve masaüstü, üretim derlemesi, belgeler (29.12.2026)
- [x] 10.6 Gerçek geliştirme projesine migration, `main`'e birleştirme, GitHub'a gönderme (29.12.2026)

Kararlar:
- **Durum geçişleri:** Yeni → Devam ediyor, Kapandı · Devam ediyor → Çözüldü, Kapandı · Çözüldü → Devam ediyor, Kapandı · Kapandı → Devam ediyor (yanlış kapatmayı düzeltmek için). Başka geçiş yok. Aynı liste veritabanında da denetlenir; öğrenci hiçbir geçişi yapamaz. Durum düğmeleri Faz 11'de.
- **Kapalı talebe yorum:** Kimse yazamaz, eski yorumlar okunur. "Çözüldü" durumunda yazılabilir; öğrenci sorunun sürdüğünü bildirebilsin diye. Kapanan talep yeniden açılırsa yorum da açılır.
- **Öğrencinin gördüğü geçmiş:** Yalnızca durum değişiklikleri: zaman, eski ve yeni durum, "Destek ekibi". Kişi adı, öncelik ve atama değişikliği gösterilmez. Personel de aynı görünümü alır; kişi adı, öncelik ve atama yalnızca yöneticiye görünür.
- **Yorum yazarı:** Öğrenci "Sen" ve "Destek ekibi" görür. Personel çalışanların adını, yönetici herkesin adını görür.
- **Kimlik numarası:** Yorumun yazar numarası ve talebin atanan kişi numarası kullanıcı oturumuyla okunamaz. Öğrenci uygulamayı atlayıp veritabanına sorsa da personeli ayırt edemez. Faz 11, atanan kişiyi personele özel bir okuma yoluyla almalıdır.
- **Personel notu:** Bu fazda yok. Her yorumu talebin sahibi görür; ekran bunu personele de yazar.
- **Detay sayfası:** Talebin sahibi, personel ve yönetici açabilir. Personelin talep listesi Faz 11'dedir, o zamana kadar yalnızca adresle açılır.

## Faz 11: Personel paneli, atama ve iş akışı
Branch: `phase/11-personel-paneli`.
- [x] 11.1 Veritabanı: personele özel liste ve atanan kişi okuma, süzgeç indeksleri (yeni migration) (29.12.2026)
- [x] 11.2 Sunucu: süzgeçli personel listesi, öncelik ve atama değiştirme, çakışma kontrolü (29.12.2026)
- [x] 11.3 Arayüz: personel listesi ve süzgeçler, personelin özet sayfası (29.12.2026)
- [x] 11.4 Arayüz: detayda durum, öncelik ve atama işlemleri, kapatma onayı (29.12.2026)
- [x] 11.5 Yerel kabul testi: 360 px ve masaüstü, üretim derlemesi, belgeler (29.12.2026)
- [x] 11.6 Gerçek geliştirme projesine migration, `main`'e birleştirme, GitHub'a gönderme (29.12.2026)

Kararlar:
- **Görünüm:** Süzgeçli ve sayfalı liste; kanban yok. Faz dosyası ikisinden birini yeterli sayıyor, liste 360 px'e de uyuyor.
- **Atanan kişi:** `assigned_to` kullanıcı oturumuna kapalı kalır. Personel onu, rolü kendi içinde denetleyen iki veritabanı fonksiyonundan alır; öğrenciye boş döner.
- **Kim kime atar:** Personel ve yönetici, talebi kendine veya başka bir çalışana atar, atamayı kaldırır. Öğrenciye atama veritabanında da reddedilir.
- **Çakışma:** Durum ve öncelik, ekranda görülen eski değer hâlâ geçerliyse değişir. Atamada eski değer oturumla sorgulanamadığı için talebin son güncelleme zamanı karşılaştırılır. Uymazsa hiçbir şey yazılmaz ve kullanıcıya söylenir.
- **Kapalı talep:** Önceliği ve ataması değiştirilebilir; yorum yine kapalıdır.
- **Geçmiş:** Öğrenci ve personel yalnızca durum değişikliklerini görür (Faz 10 kararı). Öncelik ve atama kayıtlarını yönetici görür.

## Faz 12: Bildirimler, yönetim ve denetim kaydı
Branch: `phase/12-bildirim-yonetim`.
- [x] 12.1 Veritabanı: bildirim tablosu, bildirimi yazan trigger, erişim kuralları (yeni migration) (29.12.2026)
- [x] 12.2 Bildirim ekranı, okundu işaretleme, menüde okunmamış sayısı (29.12.2026)
- [x] 12.3 Veritabanı: yönetici için kullanıcı listesi, çakışma korumalı rol değiştirme, denetim kaydı okuma (yeni migration) (29.12.2026)
- [x] 12.4 Kullanıcı listesi ve onaylı, parola isteyen rol değiştirme ekranı (29.12.2026)
- [x] 12.5 Denetim kaydı ekranı: salt okunur, süzgeçli, sayfalı (29.12.2026)
- [x] 12.6 Yerel kabul testi: 360 px ve masaüstü, üretim derlemesi, belgeler (29.12.2026)
- [x] 12.7 Gerçek geliştirme projesine migration, `main`'e birleştirme, GitHub'a gönderme (29.12.2026)

Kararlar:
- **Bildirim:** Yalnızca veritabanı yazar. Durum değişince talebin sahibine, atama değişince yeni atanan kişiye gider; kişi kendi işlemi için bildirim almaz. Bildirimde işlemi yapan kişi yazmaz.
- **Okundu bilgisi:** Kullanıcının değiştirebildiği tek alandır. "Tümünü okundu say" yalnızca ekrandaki en yeni bildirime kadar olanları kapsar; o sırada gelen bildirim okunmamış kalır.
- **Kullanıcı listesinde e-posta:** Gösterilir, çünkü adı kişi kendisi yazar ve istediği adı yazabilir. Yetki verilecek kişiyi ayıran doğrulanmış bilgi e-postadır.
- **Yeniden kimlik doğrulama:** Rol değiştirirken yöneticinin parolası yeniden istenir. Açık bırakılmış veya çalınmış bir oturum aksi hâlde kalıcı yönetici hesabı açabilirdi. Durum ve atama değişikliği geri alınabildiği için parola istemez.
- **Ek koruma:** Yönetici kendi rolünü değiştiremez; e-postası onaylanmamış hesaba personel veya yönetici yetkisi verilmez; rol bu arada değiştiyse üzerine yazılmaz.

## Faz 13: Arayüz, erişilebilirlik ve telefon uyumu
Branch: `phase/13-arayuz-kalite`.
- [x] 13.1 Bütün sayfaların ölçümü ve sorun listesi (29.12.2026)
- [x] 13.2 Telefonda sade üst menü ve panel menüsü, JavaScript kapalıyken de çalışır (29.12.2026)
- [x] 13.3 Formlarda gönderimden sonra odak: giriş, kayıt, parola, profil (29.12.2026)
- [x] 13.4 Yükleniyor işaretleri, ana sayfa metni, küçük erişilebilirlik eksikleri (29.12.2026)
- [x] 13.5 Yerel kabul testi: klavye, 360/768/1280 px, açık ve koyu tema, %200 yakınlaştırma, belgeler (29.12.2026)
- [x] 13.6 `main`'e birleştirme, GitHub'a gönderme (29.12.2026)
- [x] 13.7 Açık kalanlar: JavaScript'siz açıklama, dokunmatik telefon taklidi, Chrome denemesi (29.12.2026)

Ölçümde çıkan sorunlar:
- [x] Telefonda üst menü ve panel menüsü birlikte 242 px yer kaplıyor (yönetici ve öğrenci, 360 px).
- [x] Giriş, kayıt, parola ve profil formunda gönderimden sonra klavye odağı kayboluyor.
- [x] Yavaş bağlantıda "Talepler", "Kullanıcılar", "Denetim kaydı" ve talep detayı açılırken tıklamanın alındığı belli olmuyor; süzgeçte de aynı.
- [x] Ana sayfa "talep oluşturma yakında açılacak" diyor; özellik Faz 8'den beri var.
- [x] Bildirim formları ekran okuyucuda aynı adla 20 ayrı bölge olarak listeleniyor.
- [x] Kısa adlı bağlantılar 44 px'ten dar.
- [x] JavaScript kapalıyken listelerin yerinde yalnızca iskelet kalıyor, nedeni yazmıyor.

Sorun çıkmayanlar: yatay taşma, renk kontrastı, başlık sırası, etiketler, onay penceresinde odağın dönmesi, hata ekranında teknik bilgi.

## Faz 14: Performans, kayıtlar ve izleme
Branch: `phase/14-performans-log`.
- [x] 14.1 Ölçüm: sayfa JavaScript'i, hız değerleri, Supabase istekleri, sorgu planları, kesinti (29.12.2026)
- [x] 14.2 Gereksiz JavaScript ve art arda bekleyen istekler (29.12.2026)
- [x] 14.3 Supabase yanıt vermezse zaman aşımı (29.12.2026)
- [x] 14.4 Tek biçimli, kişisel veri içermeyen kayıtlar ve hata kaydı (29.12.2026)
- [x] 14.5 Sağlık adresi (29.12.2026)
- [x] 14.6 İki hesapla sızıntı testi, kesinti senaryoları, yerel kabul testi (29.12.2026)
- [x] 14.7 `main`'e birleştirme, GitHub'a gönderme (29.12.2026)

Ölçümde çıkan sorunlar:
- [x] Zod (30 KB) yalnızca iki formda gerekirken her panel sayfasına yükleniyor.
- [x] Personel listesi ve denetim kaydı, çalışan listesini beklemeden asıl listeyi istemiyor.
- [x] Supabase yanıt vermezse oturumlu sayfa hiç açılmıyor (45 saniyede kesildi).
- [x] Supabase'e ulaşılamazken süresi dolmuş oturumla ana sayfa 25,6 saniyede açılıyor.
- [x] Kayıtlar düz metin; hatanın hangi sayfada oluştuğu yazmıyor.

Sorun çıkmayanlar: LCP, CLS, INP; 50.000 talepte sorgu planları (yeni indeks gerekmedi); N+1 sorgu; ortak önbellek.

## Faz 15: Otomatik test, güvenlik ve regresyon
Branch: `phase/15-test-guvenlik`.
- [x] 15.1 Eksik haritası (29.12.2026)
- [x] 15.2 Tarayıcı testi altyapısı ve rol x sayfa/işlem/fotoğraf matrisi (29.12.2026)
- [x] 15.3 Güvenlik denetimi, düzeltmeler ve regresyon testleri (29.12.2026)
- [x] 15.4 Hesap, öğrenci, personel ve yönetici akışları; menü, klavye, 320 px, koyu tema, erişilebilirlik (29.12.2026)
- [x] 15.5 Korumaları bozarak testlerin kanıtlanması, kararlılık (29.12.2026)
- [x] 15.6 Kapalı CI hazırlığı ve test belgesi (29.12.2026)
- [x] 15.7 `main`'e birleştirme, GitHub'a gönderme (29.12.2026)
- [x] 15.8 `npm audit` temiz, CI açıldı ve yeşil (29.12.2026)

Eksik haritası:
- [x] Kalıcı tarayıcı testi yok; Faz 13-14 denemeleri elle yapılmıştı.
- [x] Yetki testleri fonksiyonları çağırıyor; gerçek sunucuya doğrudan gelen istek sınanmıyor.
- [x] Denetimi unutulmuş yeni bir sayfa veya işlemi yakalayan test yok.
- [x] CSP, başlık, çerez, yabancı köken, açık yönlendirme ve XSS üretim derlemesinde otomatik sınanmıyor.
- [x] Menü, klavye, 320 px, koyu tema ve erişilebilirlik otomatik sınanmıyor.
- [x] CI yalnızca sır taraması yapıyor.

Zaten yeterli olanlar (tekrar yazılmadı): RLS ve yetki listesi, doğrulama kuralları, çift gönderim, kesinti, istek sınırının ayrıntıları, fotoğraf temizleme.

## Faz 16: Staging, üretim yayını ve teslim
Branch: `phase/16-yayin`.

Hesap gerektirmeyen işler:
- [x] 16.1 Eksik haritası ve plan (29.12.2026)
- [x] 16.2 Site simgesi, yayın ayarlarının denetimi (29.12.2026)
- [x] 16.3 Kapanan talebin fotoğrafı 90 gün sonra silinir (29.12.2026)
- [x] 16.4 Aydınlatma metni (KVKK) (29.12.2026)
- [x] 16.5 Yedek alma ve geri dönme, denemesiyle (29.12.2026)
- [x] 16.6 Yayın, geri alma, ilk yönetici ve smoke test belgeleri; otomatik smoke komutu (29.12.2026)
- [x] 16.7 Geliştirme projesine migration, `main`'e birleştirme, GitHub'a gönderme (29.12.2026)

Hesap ve kullanıcı gerektiren işler (sırayla):
- [x] 16.8 Staging: Vercel ve Upstash, `kampusfix-dev` ile (29.12.2026). SMTP kapsam dışı
- [x] 16.9 Staging smoke testi, üç rol (parola yenileme e-postası ve giriş denendi; üç rol geçti; kalanlar docs/SMOKE_TEST.md kaydında)
- [ ] 16.10 (kapsam dışı) Üretim: `vercel.json` içindeki `main` yayın engelini kaldırma, Vercel korumasını "All Deployments"tan "Standard Protection"a döndürme, staging'de kullanılan Upstash anahtarını yenileme, ayrı Supabase projesi, Upstash kararı (ücretsiz plan tek veritabanı veriyor), ayarlar, ilk yönetici (onay gerekir)
- [ ] 16.11 (kapsam dışı) Üretim smoke testi, uptime izleme, geri alma denemesi
- [ ] 16.12 Teslim ZIP'i ve sunum özeti (`docs/SUNUM.md`) hazır; danışman onayı ve sürüm etiketi bekliyor
- [x] 16.13 Yeni görünüm: kullanıcı onayladı, deneme sitesinde yayında, teslim ZIP'i yenilendi (eski görünüm: `eski-tasarim` etiketi)

Kapsam kararı (kullanıcı, 29.12.2026): Proje yalnızca hocaya, kullanıcının bilgisayarından ve deneme sitesinden gösterilecek. SMTP, alan adı ve ayrı üretim ortamı yapılmadı. Site gerçek kullanıma açılacaksa 16.10 ve 16.11 yapılır.

Eksik haritası:
- [x] Site simgesi yok.
- [x] Yanlış veya eksik ayarla yayın yapılabiliyor; hata ancak kullanımda görülüyor.
- [x] Kapanan talebin fotoğrafı süresiz kalıyor.
- [x] Aydınlatma metni yok.
- [x] Ücretsiz Supabase otomatik yedek almıyor; elle yedek ve geri dönüş denenmedi.
- [x] Canlı adresi sınayan komut, yayın ve geri alma adımları yok.

Kararlar: Staging, Vercel'in Preview ortamı ve `kampusfix-dev`; üretim, Production ortamı ve yeni bir Supabase projesidir. Ücretsiz Supabase iki etkin projeye izin verir, bu yüzden üçüncü proje açılmaz. Fotoğraf saklama süresi 90 gün (kullanıcı kararı, 29.12.2026).

| Faz | Kullanıcıdan gereken |
|---|---|
| 3 | Secret taramasının CI'da çalışması için private GitHub deposu |
| 4-6 | Supabase hesabı ve projesi; anahtarları kullanıcı `.env.local` dosyasına kendisi yazar |
| 8 | Rate limit için Upstash hesabı (`.env.example` bunu öngörüyor); hesap açılana kadar yedek sayaç çalışır, yayından (Faz 16) önce açılmalı |
| 16 | E-posta göndermek için SMTP hesabı, Vercel hesabı, gerekirse alan adı, danışman onayı |

## İncelemede bulunan tutarsızlıklar (henüz düzeltilmedi)
- `YAPILANLAR.md` Node 24.22.3 kuruldu diyor; 28.12.2026'da bu bilgisayarda Node bulunamadı. Aynı gün kuruldu ve Faz 1 yeniden doğrulandı (çözüldü).
- `CURSOR_START_PROMPT.md`, var olmayan `faz/FAZ_1_KURULUM_GUVENLIK_TEMELI.md` dosyasını gösteriyor.
- `docs/SECURITY.md` ve `README.md` eski 6 fazlı planın numaralarını kullanıyor. Örneğin güvenlik başlıkları "Faz 1" yazıyor, yeni planda Faz 3.
