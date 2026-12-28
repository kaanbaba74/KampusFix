# FAZ 03 — Ortam Değişkenleri ve Güvenlik Başlıkları

**Amaç:** ortam değişkenleri ve güvenlik başlıkları adımını kontrollü ve doğrulanabilir biçimde tamamlamak.
**Çalışma kuralı:** Yalnızca bu fazı uygula. Önceki fazın kabul kriterleri geçmeden ilerleme.

## Görevler
- [ ] `src/lib/env.ts` içinde Zod ile zorunlu ortam değişkenlerini doğrula.
- [ ] Değişkenleri sunucu ve tarayıcı olarak ayır; yalnızca `NEXT_PUBLIC_` ile başlaması gereken genel değerleri istemciye aç.
- [ ] CSP, HSTS (yalnızca HTTPS ortamında), `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy` ve frame korumasını yapılandır.
- [ ] `poweredByHeader` kapat.
- [ ] Hata loglarında env değerlerini, parolaları, tokenları ve kişisel verileri maskele.
- [ ] Gitleaks veya eşdeğer secret taramasını CI'a ekle.

## Güvenlik kapısı
- [ ] Eksik env durumunda anlaşılır hata veriliyor; değerler loglanmıyor.
- [ ] CSP gerçek uygulama kaynaklarıyla test edilmiş; rastgele `unsafe-eval`/`*` açılmamış.
- [ ] Üretimde HTTPS zorunlu.

## Kabul kriterleri
- [ ] Güvenlik başlıkları tarayıcı Network panelinde görülüyor.
- [ ] Secret taraması temiz.

## Cursor'a çalışma talimatı
1. Önce mevcut kodu ve ilgili dokümanları incele; dosyaları görmeden varsayım yapma.
2. Küçük ve geri alınabilir değişiklikler yap.
3. Yeni bağımlılık eklemeden önce gerekçesini ve sürüm uyumunu açıkla.
4. İş bitince değişen dosyaları, çalıştırılan komutları ve sonuçlarını listele.
5. Komut çalıştırılamadıysa başarılıymış gibi yazma; engeli açıkça belirt.
6. Bu faz dışındaki özelliklere geçme.

## Faz raporu
- Yapılanlar:
- Test komutları ve gerçek sonuçları:
- Açık kalanlar:
- Sonraki faza geçiş: **Yalnızca tüm kabul kriterleri geçerse.**
