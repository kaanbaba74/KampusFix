# Testler

| Komut | Neyi sınar |
|---|---|
| `npm test` | Kurallar, sunucu işlemleri (sahte Supabase), veritabanı ve RLS (bellekte PostgreSQL) |
| `npm run test:e2e` | Üretim derlemesi, gerçek HTTP istekleri ve Edge ile ana akışlar, yetki matrisi, güvenlik, erişilebilirlik |
| `npm run smoke -- https://adres` | Canlı site, oturum açmadan ve veri yazmadan (`docs/SMOKE_TEST.md`) |
| `npm run db:check` | Gerçek geliştirme projesinin ayarları; `.env.local` gerekir |

## Tarayıcı testi
- Kurulum gerektirmez: boş iki port bulur, uygulamayı derler, sahte Supabase'i açar, sistemdeki Edge'i kullanır. Bitince hepsini kapatır.
- Test verisi bellektedir; her test kendi hesabını açar. Kurma ve temizleme komutu bu yüzden yoktur, gerçek veri kullanılamaz.
- **`.next` klasöründe sahte adresli derleme kalır.** `npm start` ile kullanmadan önce `npm run build` çalıştır. Aynı anda ikinci bir derleme başlatma.
- Tarayıcıdaki her hata satırı ve CSP ihlali testi düşürür. Tekrar deneme kapalıdır.
- Rapor: `playwright-report/index.html`, `test-results/junit.xml`.
- Yeni sayfa veya Server Action eklenince `e2e/access.spec.ts` içindeki matrise yazılır; yazılmazsa test düşer.

Sahte Supabase gerçek servisin davranışını kanıtlamaz. RLS `tests/db` içinde, gerçek proje ayarları `npm run db:check` ile sınanır.

## GitHub Actions
`secret-scan.yml` her gönderimde sır arar. `kontroller.yml`, `main` ve `staging` dallarına her gönderimde ve her pull request'te `npm audit`, lint, typecheck, test, derleme ve tarayıcı testini çalıştırır. Gizli değer gerekmez.
- Tahmini kullanım: gönderim başına iki iş, toplam yaklaşık 4-6 dakika. GitHub Free, private depoda ayda 2.000 dakika verir; bu yaklaşık 300-500 gönderim eder. Raporlar 7 gün saklanır ve ücretsiz depolama alanından düşer. Hesabın planı ve harcama sınırı GitHub'da **Settings → Billing** altında kontrol edilmeli.
- `npm audit`, paket adlarını ve sürümlerini npm'e gönderir.
- Testler geçmeden yayının engellenmesi: `docs/YAYIN.md`.
