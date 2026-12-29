# FAZ 15 — Otomatik Test, Güvenlik ve Regresyon

**Amaç:** otomatik test, güvenlik ve regresyon adımını kontrollü ve doğrulanabilir biçimde tamamlamak.
**Çalışma kuralı:** Yalnızca bu fazı uygula. Önceki fazın kabul kriterleri geçmeden ilerleme.

## Görevler
- [x] Vitest ile doğrulama, iş kuralları ve yardımcı fonksiyonlar için birim testleri yaz.
- [x] Playwright ile kayıt/giriş, talep açma, yorum, personel atama ve durum değiştirme akışlarını test et.
- [x] RLS ve rol bazlı negatif testleri çalıştır.
- [x] Hatalı payload, dosya yükleme sınırları, rate limit ve oturum süresi senaryolarını test et.
- [ ] `npm audit`, lint, typecheck ve secret taramasını CI pipeline'a bağla.
- [ ] Production build'i CI'da üret; testler geçmeden dağıtıma izin verme.
- [x] Kritik akışlar için test verisi kurulum/temizleme komutları hazırla.

## Güvenlik kapısı
- [ ] Kritik yetki testleri başarısızsa pipeline kırmızı oluyor.
- [x] Testler gerçek üretim verisini kullanmıyor.
- [ ] Bilinen kritik/yüksek güvenlik açığı bırakılmıyor.

## Kabul kriterleri
- [ ] CI tüm zorunlu kontrollerde yeşil; test raporu saklanıyor.

## Cursor'a çalışma talimatı
1. Önce mevcut kodu ve ilgili dokümanları incele; dosyaları görmeden varsayım yapma.
2. Küçük ve geri alınabilir değişiklikler yap.
3. Yeni bağımlılık eklemeden önce gerekçesini ve sürüm uyumunu açıkla.
4. İş bitince değişen dosyaları, çalıştırılan komutları ve sonuçlarını listele.
5. Komut çalıştırılamadıysa başarılıymış gibi yazma; engeli açıkça belirt.
6. Bu faz dışındaki özelliklere geçme.

## Faz raporu
- Yapılanlar: `YAPILANLAR.md`, alt faz 15.1-15.7
- Test komutları ve gerçek sonuçları: `YAPILANLAR.md`, alt faz 15.5
- Açık kalanlar: CI kapalı, `npm audit` onay bekliyor (`YAPILANLAR.md`, alt faz 15.7)
- Sonraki faza geçiş: **Yalnızca tüm kabul kriterleri geçerse.**
