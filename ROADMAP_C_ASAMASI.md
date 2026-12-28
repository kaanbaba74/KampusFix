# C Aşaması — Yol Haritası (Roadmap)

## Amaç
KampüsFix'i sıfırdan canlıya kadar küçük, denetlenebilir ve token dostu 16 fazda geliştirmek.

## C aşaması kriterleriyle eşleştirme

| Kriter | Karşılığı |
|---|---|
| a) Faz faz TODO tarzı Markdown yol haritası | `TODO.md` ve `faz/FAZ_01...FAZ_16...md` |
| b) Teknolojiler ve sürümler | `docs/TECH_STACK.md` |
| c) Token dostu ayrı faz dosyaları | `faz/` altında her biri bağımsız 16 dosya |
| d) Güvenlik | `.cursor/rules/01-security.mdc`, `docs/SECURITY.md` ve her fazın güvenlik kapısı |
| d) Performans ve hız | `.cursor/rules/02-performance.mdc`, Faz 14 |
| d) Kullanıcı deneyimi | `.cursor/rules/03-ui-ux.mdc`, Faz 13 |
| d) Front-End tasarım kalitesi | `.cursor/rules/03-ui-ux.mdc`, Faz 2 ve Faz 13 |
| e) GitHub üzerinden düzenli geliştirme | `docs/GIT_WORKFLOW.md` |

## 16 fazın sırası
1. Proje iskeleti ve sürüm kilidi
2. Mimari, klasörler ve tasarım temeli
3. Ortam değişkenleri ve güvenlik başlıkları
4. Supabase projesi ve veritabanı şeması
5. Kimlik doğrulama ve oturum
6. Rol yetkilendirme ve RLS
7. Öğrenci paneli ve profil
8. Talep oluşturma ve girdi doğrulama
9. Fotoğraf yükleme ve Storage
10. Talep detayı, yorumlar ve durum geçmişi
11. Personel paneli, atama ve iş akışı
12. Bildirimler, yönetim ve audit
13. UI/UX, erişilebilirlik ve responsive kalite
14. Performans, loglama ve gözlemlenebilirlik
15. Otomatik test, güvenlik ve regresyon
16. Staging, production yayını ve teslim

## GitHub geliştirme düzeni
- GitHub deposu private başlatılır; danışmanla paylaşım gerekiyorsa erişim kontrollü verilir.
- Her faz için `phase/NN-kisa-ad` branch'i açılır.
- Her faz bitiminde lint, typecheck, test ve build çalıştırılır.
- Pull Request açıklamasında değişen dosyalar, test komutları ve sonuçları yazılır.
- CI kontrolleri geçmeden merge yapılmaz.
- Gerçek `.env` dosyaları, anahtarlar ve kişisel veriler asla commit edilmez.
- Ana branch'e yalnızca test edilmiş ve gözden geçirilmiş kod alınır.

## Kalite ve garanti sınırı
Bu plan hatasızlık garantisi değildir. Hedef, hataları canlıya çıkmadan önce yakalamak ve geri dönüşü mümkün bir yayın süreci kurmaktır. Canlıya çıkış ancak staging testleri, production build, güvenlik kontrolleri, yedek ve rollback planı doğrulandıktan sonra yapılır.
