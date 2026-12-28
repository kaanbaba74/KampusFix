# FAZ 12 — Bildirimler, Yönetim ve Audit

**Amaç:** bildirimler, yönetim ve audit adımını kontrollü ve doğrulanabilir biçimde tamamlamak.
**Çalışma kuralı:** Yalnızca bu fazı uygula. Önceki fazın kabul kriterleri geçmeden ilerleme.

## Görevler
- [x] Uygulama içi bildirim tablosu ve okunma durumunu ekle.
- [x] Talep durumu/atama değişince ilgili kullanıcıya bildirim oluştur.
- [x] Bildirimleri kullanıcıya özel RLS ile koru.
- [x] Admin ekranında kullanıcı/rol yönetimini yalnızca gerekli alanlarla sınırla.
- [x] Audit log'a kritik işlemleri yaz: atama, durum değişimi, rol değişimi.
- [x] Audit log için update/delete izni verme; log içeriğinde gereksiz kişisel veri tutma.

## Güvenlik kapısı
- [x] Kullanıcı başka kullanıcının bildirimini okuyamıyor.
- [x] Audit kayıtları normal kullanıcı tarafından değiştirilemiyor.
- [x] Admin işlemleri yeniden kimlik doğrulama veya ek koruma gerektiriyorsa uygulanmış.

## Kabul kriterleri
- [x] Bildirim ve admin işlemleri rol testleriyle doğrulanmış.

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
