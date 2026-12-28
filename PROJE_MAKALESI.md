# KampüsFix: Güvenli Kampüs Arıza ve Talep Yönetim Sistemi

**Proje türü:** Web tabanlı kampüs arıza ve talep yönetim sistemi  
**Hazırlayan:** Kaan Kayran  
**Ders / Program:** Yapay Zekâ Operatörlüğü  
**Proje adı:** KampüsFix

---

## 1. Giriş

Üniversite kampüslerinde derslik, yurt, laboratuvar, ortak kullanım alanları ve diğer birimlerde zaman zaman bakım ve onarım gerektiren sorunlar ortaya çıkar. Bozuk aydınlatmalar, su sızıntıları, kırık sıralar, çalışmayan prizler ve internet bağlantısı problemleri bu sorunlara örnektir. Bu tür sorunlar çoğu zaman mesajlaşma grupları, sözlü bildirimler veya kâğıt formlar üzerinden iletilir.

Bu yöntemlerde taleplerin kaybolması, aynı sorunun birden fazla kez bildirilmesi, talebin hangi personele aktarıldığının bilinmemesi ve çözüm sürecinin takip edilememesi gibi problemler yaşanabilir. KampüsFix, bu süreci tek bir dijital platformda toplayarak öğrencilerin kolayca talep oluşturmasını, yetkili personelin talepleri düzenli biçimde yönetmesini ve öğrencilerin başvurularının durumunu takip etmesini amaçlar.

## 2. Problem Tanımı

Mevcut ve dağınık bildirim yöntemlerinde aşağıdaki sorunlar görülebilir:

- **Kayıt ve takip eksikliği:** Sözlü veya mesaj yoluyla iletilen arızaların unutulması ya da gözden kaçması mümkündür.
- **Süreç belirsizliği:** Öğrenci, bildirdiği sorunun alınıp alınmadığını ve hangi aşamada olduğunu göremeyebilir.
- **Görev dağılımı sorunu:** Talebin hangi personele verildiği ve kimin sorumlu olduğu net olmayabilir.
- **Tekrarlanan bildirimler:** Aynı arıza farklı kişiler tarafından tekrar tekrar bildirilebilir.
- **Raporlama zorluğu:** Açık taleplerin sayısı, tamamlanan işler ve ortalama çözüm süresi gibi bilgiler düzenli biçimde elde edilemeyebilir.
- **Gizlilik ve güvenlik riski:** Öğrenci bilgileri ve arıza bildirimlerine eklenen fotoğraflar yetkisiz kişiler tarafından görüntülenebilir.

Bu nedenle taleplerin merkezi, izlenebilir, yetkilendirilmiş ve güvenli bir sistem üzerinden yönetilmesine ihtiyaç vardır.

## 3. Projenin Amacı ve Hedefleri

KampüsFix'in temel amacı, kampüs içindeki arıza ve bakım taleplerinin oluşturulmasını, ilgili personele aktarılmasını ve çözüm sürecinin takip edilmesini kolaylaştırmaktır.

Projenin hedefleri şunlardır:

1. Öğrencilerin kısa ve anlaşılır bir form aracılığıyla talep oluşturabilmesini sağlamak.
2. Öğrencilerin yalnızca kendi taleplerini ve bu taleplere ait yorumları görüntülemesini sağlamak.
3. Yetkili personelin talepleri merkezi bir panelden görüntülemesine, durumlarını güncellemesine ve görev ataması yapmasına imkân vermek.
4. Talep durumlarını açık, işlemde, beklemede ve çözüldü gibi anlaşılır aşamalarla takip etmek.
5. İşlemlerin izlenebilirliğini desteklemek için gerekli denetim kayıtlarını tutmak.
6. Kişisel verileri ve yüklenen fotoğrafları yetkisiz erişime karşı korumak.
7. Telefon, tablet ve bilgisayarlarda kullanılabilecek erişilebilir bir arayüz sunmak.

## 4. Çözümün Genel İşleyişi

Sistemde üç temel kullanıcı rolü bulunur:

| Kullanıcı rolü | Temel yetkileri |
|---|---|
| Öğrenci (`student`) | Sisteme giriş yapar, arıza talebi oluşturur ve yalnızca kendi taleplerini ve yorumlarını görüntüler. |
| Personel (`staff`) | Talepleri görüntüler, durum günceller, talepleri ilgili personele atar ve çözüm sürecini yönetir. |
| Yönetici (`admin`) | Personel yetkilerine ek olarak rol yönetimi ve denetim kayıtlarını görüntüleme işlemlerini yapar. |

Öğrenci sisteme giriş yaptıktan sonra arızanın konumunu, türünü ve açıklamasını girerek talep oluşturur. Gerekli olduğunda talebe fotoğraf ekleyebilir. Talep personel panelinde görüntülenir. Yetkili personel talebi inceleyerek ilgili kişiye atar ve durumunu günceller. Öğrenci de kendi ekranından talebinin güncel durumunu takip eder.

Bu işleyiş sayesinde bildirimden çözüme kadar olan süreç kayıt altına alınır ve taraflar için daha anlaşılır hâle gelir.

## 5. Çözüm Mimarisi

KampüsFix, Next.js tabanlı web uygulaması ve Supabase hizmetleri üzerine kurulacak şekilde planlanmıştır. Uygulama arayüzü, sunucu tarafındaki iş kuralları ve veritabanı güvenliği birbirinden ayrılır.

### 5.1. Kullanılan teknolojiler

| Teknoloji | Kullanım amacı |
|---|---|
| Next.js (App Router) | Web uygulaması ve sunucu tarafı işlemleri |
| TypeScript (`strict`) | Tip güvenliği ve daha kontrollü geliştirme |
| Tailwind CSS | Arayüz stilleri ve duyarlı tasarım |
| shadcn/ui | Tutarlı ve erişilebilir arayüz bileşenleri |
| Lucide | Arayüz ikonları |
| Supabase / PostgreSQL | Verilerin saklanması ve yönetimi |
| Supabase Auth | Kullanıcı kimlik doğrulama |
| Supabase Storage | Talep fotoğraflarının saklanması |
| Row Level Security (RLS) | Veritabanı seviyesinde erişim denetimi |
| Zod | Form ve sunucu girdilerinin doğrulanması |
| Upstash Ratelimit veya eşdeğeri | İstek sınırlandırma ve spam koruması |
| Vitest ve Playwright | Birim ve uçtan uca testler |
| Vercel | Uygulamanın yayınlanması |

Kullanılacak paketlerin kesin sürümleri proje kurulumu sırasında kararlı ve birbiriyle uyumlu sürümler olarak sabitlenecek; sürüm bilgileri bağımlılık dosyasında ve teknoloji dokümantasyonunda takip edilecektir.

### 5.2. Katmanların görevleri

- **Ön yüz (Front-End):** Giriş ekranı, talep oluşturma formu, öğrencinin taleplerim sayfası ve personel yönetim panelini sunar.
- **Sunucu katmanı:** Kimlik ve rol kontrollerini gerçekleştirir, gelen verileri doğrular ve yetkili işlemleri yürütür.
- **Veritabanı:** Kullanıcı, talep, yorum, atama ve denetim kayıtlarını saklar.
- **Dosya depolama:** Talep fotoğraflarını erişim kuralları çerçevesinde saklar.

Veri erişimi mümkün olduğunca sunucu tarafında yürütülür. Tarayıcıya yalnızca gerekli istemci bilgileri verilir; ayrıcalıklı anahtarlar istemci koduna konulmaz.

## 6. Güvenlik, Gizlilik ve Veri Koruma

KampüsFix'te güvenlik, geliştirme sürecinin temel ilkelerinden biridir. Öğrenci bilgileri ve talep fotoğrafları kişisel veri içerebileceğinden erişim kontrolü dikkatle uygulanmalıdır.

- **Kimlik doğrulama:** Kullanıcılar sisteme oturum açarak erişir.
- **Rol tabanlı yetkilendirme:** Öğrenci, personel ve yönetici işlemleri birbirinden ayrılır.
- **RLS politikaları:** Öğrenci yalnızca kendi kayıtlarına erişebilir; personel ve yöneticilerin erişimi tanımlı rollerine göre sınırlandırılır.
- **Sunucu tarafı doğrulama:** Form verileri Zod gibi doğrulama araçlarıyla kontrol edilir. Yalnızca arayüzde doğrulama yapmak yeterli kabul edilmez.
- **Dosya güvenliği:** Fotoğraf yüklemelerinde dosya türü ve boyutu kontrol edilir; depolama erişimi yetkilendirilir.
- **İstek sınırlandırma:** Talep oluşturma ve oturum işlemleri gibi uç noktalarda kötüye kullanımı azaltacak sınırlar uygulanır.
- **Gizli anahtar yönetimi:** API anahtarları ve parolalar kaynak koduna yazılmaz; ortam değişkenleri üzerinden yönetilir.
- **Denetim kaydı:** Kritik durum ve atama değişiklikleri gerektiğinde sonradan incelenebilmesi için kaydedilir.

Güvenlik kuralları yalnızca arayüzde değil, sunucu ve veritabanı katmanlarında da uygulanır.

## 7. Performans ve Hız

Sistemin yoğun kullanımda da akıcı çalışması hedeflenir. Bunun için:

- Next.js'in sunucu bileşenlerinden uygun yerlerde yararlanılır.
- Gereksiz veri istekleri ve tekrar eden sorgular azaltılır.
- Liste ekranlarında sayfalama veya ihtiyaç kadar veri yükleme yaklaşımı kullanılır.
- Fotoğraflar için boyut ve dosya türü sınırları uygulanır.
- Ağır bileşenler gerektiğinde gecikmeli yüklenir.
- Veritabanı sorguları ve gerekli indeksler kullanım senaryolarına göre düzenlenir.
- Üretim öncesinde performans testleri yapılarak darboğazlar belirlenir.

Amaç, gereksiz kaynak tüketimini azaltırken kullanıcıların taleplere hızlı biçimde ulaşabilmesidir.

## 8. Kullanıcı Deneyimi (UX) ve Front-End Tasarım Kalitesi

Arayüz, teknik bilgisi sınırlı kullanıcıların da kolayca işlem yapabileceği şekilde tasarlanır.

- Menü ve sayfa yapısı sade ve tutarlı tutulur.
- Talep oluşturma formunda gerekli alanlar açıkça belirtilir.
- İşlem başarılı olduğunda veya hata oluştuğunda anlaşılır geri bildirim gösterilir.
- Talep durumları metin ve görsel işaretlerle ayırt edilir.
- Öğrenci ekranı ile personel paneli, kullanıcı rollerine uygun biçimde düzenlenir.
- Telefon, tablet ve masaüstü ekranlarına uyumlu duyarlı tasarım uygulanır.
- Klavye ile kullanım, okunabilir metinler, yeterli kontrast ve form etiketleri gibi erişilebilirlik noktalarına dikkat edilir.
- Açık ve koyu tema desteği sağlanır.

Görsel tasarımda amaç yalnızca modern görünüm değil; işlemlerin kolay, anlaşılır ve hatasız tamamlanabilmesidir.

## 9. Hedef Kitle ve Kullanım Alanı

KampüsFix'in birincil hedef kitlesi üniversite öğrencileri, kampüs teknik destek personeli ve kampüs idari işler birimidir.

- **Öğrenciler:** Derslik, yurt ve ortak alanlardaki sorunları hızlıca bildirmek ve süreçlerini takip etmek için kullanır.
- **Teknik personel:** Kendilerine atanan işleri görmek, talepleri güncellemek ve çözüm sürecini yönetmek için kullanır.
- **Kampüs yöneticileri:** Taleplerin genel durumunu izlemek, görev dağılımını takip etmek ve denetim kayıtlarını incelemek için kullanır.

Sistem ilk aşamada tek bir kampüsün ihtiyaçlarına göre planlanmıştır. Çok kampüslü yönetim, ilk sürümün kapsamı dışındadır.

## 10. Beklenen Kazanımlar

Projenin uygulanmasıyla aşağıdaki kazanımların elde edilmesi beklenmektedir:

1. **Daha düzenli talep yönetimi:** Bildirimlerin tek platformda kayıt altına alınması.
2. **İzlenebilirlik:** Öğrencilerin taleplerinin hangi aşamada olduğunu görebilmesi.
3. **Görev ve sorumluluk açıklığı:** Taleplerin ilgili personele atanabilmesi.
4. **Zaman tasarrufu:** Dağınık iletişim ve tekrar eden bildirimlerin azaltılması.
5. **Raporlanabilirlik:** Açık talep sayısı ve ortalama çözüm süresi gibi göstergelerin takip edilebilmesi.
6. **Gizlilik:** Rol ve kayıt bazlı erişim kontrolleriyle yetkisiz görüntülemenin azaltılması.
7. **Erişilebilir kullanım:** Farklı cihazlardan kullanılabilen sade bir arayüz sunulması.
8. **Bakım kolaylığı:** Fazlara ayrılmış geliştirme planı ve düzenli dokümantasyon sayesinde projenin kontrollü biçimde geliştirilebilmesi.

Bu kazanımlar projenin hedefleridir; gerçek sonuçlar uygulama tamamlandıktan ve kullanım testleri yapıldıktan sonra ölçülmelidir.

## 11. İlk Sürümün Kapsamı

İlk sürümde aşağıdaki özelliklerin geliştirilmesi planlanır:

- Kullanıcı girişi ve çıkışı
- Talep oluşturma ve talebe fotoğraf ekleme
- Öğrencinin kendi taleplerini listelemesi
- Personel için talep listeleme veya Kanban paneli
- Talep durumu güncelleme ve personel atama
- Talep yorumları
- Temel özet istatistikler
- Kritik işlemler için denetim kaydı
- Açık ve koyu tema

Ödeme, SMS/e-posta bildirimi, ayrı bir mobil uygulama, çok kampüslü yapı ve yapay zekâ ile otomatik sınıflandırma ilk sürümün kapsamı dışındadır.

## 12. Sonuç

KampüsFix, kampüslerde yaşanan arıza ve bakım sorunlarının daha düzenli, güvenli ve izlenebilir biçimde yönetilmesi için tasarlanan web tabanlı bir çözümdür. Öğrencilerin talep oluşturmasını kolaylaştırırken personelin işlerini tek panelden takip etmesine yardımcı olur. Rol tabanlı yetkilendirme, veritabanı seviyesinde erişim kontrolleri, girdi doğrulama ve güvenli dosya yönetimi gibi yaklaşımlar sayesinde güvenlik ve gizlilik proje mimarisinin temelinde yer alır.

Fazlara ayrılmış geliştirme planı; güvenlik, performans, kullanıcı deneyimi ve front-end tasarım kalitesini her aşamada dikkate alacak şekilde hazırlanmıştır. Böylece KampüsFix'in yalnızca çalışan bir uygulama olması değil, aynı zamanda sürdürülebilir, anlaşılır ve kullanıcı ihtiyaçlarına uygun bir proje olarak geliştirilmesi hedeflenmektedir.

---

## İlgili proje dosyaları

- Teknoloji tercihleri: `docs/TECH_STACK.md`
- Kullanım senaryosu ve roller: `docs/SENARYO.md`
- Güvenlik ilkeleri: `docs/SECURITY.md`
- Fazlara ayrılmış yol haritası: `TODO.md` ve `faz/`
- Cursor kuralları: `.cursor/rules/`
