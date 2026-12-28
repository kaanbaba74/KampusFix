# FAZ 03 — Ortam Değişkenleri ve Güvenlik Başlıkları

**Amaç:** ortam değişkenleri ve güvenlik başlıkları adımını kontrollü ve doğrulanabilir biçimde tamamlamak.
**Çalışma kuralı:** Yalnızca bu fazı uygula. Önceki fazın kabul kriterleri geçmeden ilerleme.

## Görevler
- [x] `src/lib/env.ts` içinde Zod ile zorunlu ortam değişkenlerini doğrula.
- [x] Değişkenleri sunucu ve tarayıcı olarak ayır; yalnızca `NEXT_PUBLIC_` ile başlaması gereken genel değerleri istemciye aç.
- [x] CSP, HSTS (yalnızca HTTPS ortamında), `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy` ve frame korumasını yapılandır.
- [x] `poweredByHeader` kapat.
- [x] Hata loglarında env değerlerini, parolaları, tokenları ve kişisel verileri maskele.
- [x] Gitleaks veya eşdeğer secret taramasını CI'a ekle.

## Güvenlik kapısı
- [x] Eksik env durumunda anlaşılır hata veriliyor; değerler loglanmıyor.
- [x] CSP gerçek uygulama kaynaklarıyla test edilmiş; rastgele `unsafe-eval`/`*` açılmamış.
- [x] Üretimde HTTPS zorunlu.

## Kabul kriterleri
- [x] Güvenlik başlıkları tarayıcı Network panelinde görülüyor.
- [x] Secret taraması temiz.

## Cursor'a çalışma talimatı
1. Önce mevcut kodu ve ilgili dokümanları incele; dosyaları görmeden varsayım yapma.
2. Küçük ve geri alınabilir değişiklikler yap.
3. Yeni bağımlılık eklemeden önce gerekçesini ve sürüm uyumunu açıkla.
4. İş bitince değişen dosyaları, çalıştırılan komutları ve sonuçlarını listele.
5. Komut çalıştırılamadıysa başarılıymış gibi yazma; engeli açıkça belirt.
6. Bu faz dışındaki özelliklere geçme.

## Faz raporu
- Yapılanlar: Ayrıntı `YAPILANLAR.md`, alt faz 3.1-3.6.
- Test komutları ve gerçek sonuçları: `npm ci`, lint, typecheck, build geçti; 78 test geçti.
- Açık kalanlar: gerçek HTTPS sunucusunda HSTS ve yönlendirme denemesi (Faz 16); `npm audit` kullanıcı onayı bekliyor.
- Sonraki faza geçiş: **Yalnızca tüm kabul kriterleri geçerse.**
