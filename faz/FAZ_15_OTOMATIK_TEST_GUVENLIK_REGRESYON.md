# FAZ 15 — Otomatik Test, Güvenlik ve Regresyon

**Amaç:** otomatik test, güvenlik ve regresyon adımını kontrollü ve doğrulanabilir biçimde tamamlamak.
**Çalışma kuralı:** Yalnızca bu fazı uygula. Önceki fazın kabul kriterleri geçmeden ilerleme.

## Görevler
- [ ] Vitest ile doğrulama, iş kuralları ve yardımcı fonksiyonlar için birim testleri yaz.
- [ ] Playwright ile kayıt/giriş, talep açma, yorum, personel atama ve durum değiştirme akışlarını test et.
- [ ] RLS ve rol bazlı negatif testleri çalıştır.
- [ ] Hatalı payload, dosya yükleme sınırları, rate limit ve oturum süresi senaryolarını test et.
- [ ] `npm audit`, lint, typecheck ve secret taramasını CI pipeline'a bağla.
- [ ] Production build'i CI'da üret; testler geçmeden dağıtıma izin verme.
- [ ] Kritik akışlar için test verisi kurulum/temizleme komutları hazırla.

## Güvenlik kapısı
- [ ] Kritik yetki testleri başarısızsa pipeline kırmızı oluyor.
- [ ] Testler gerçek üretim verisini kullanmıyor.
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
- Yapılanlar:
- Test komutları ve gerçek sonuçları:
- Açık kalanlar:
- Sonraki faza geçiş: **Yalnızca tüm kabul kriterleri geçerse.**
