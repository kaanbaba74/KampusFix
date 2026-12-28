# FAZ 06 — Rol Yetkilendirme ve Row Level Security

**Amaç:** rol yetkilendirme ve row level security adımını kontrollü ve doğrulanabilir biçimde tamamlamak.
**Çalışma kuralı:** Yalnızca bu fazı uygula. Önceki fazın kabul kriterleri geçmeden ilerleme.

## Görevler
- [ ] `student`, `staff`, `admin` rollerini sunucu tarafında doğrula.
- [ ] `requireRole()` yardımcı fonksiyonunu ekle; yalnızca arayüzde buton gizlemeye güvenme.
- [ ] RLS'yi tüm tablolarda aç ve her tablo için SELECT/INSERT/UPDATE/DELETE politikalarını ayrı tanımla.
- [ ] Öğrenci yalnızca kendi taleplerini ve yetkili olduğu yorumları görebilsin.
- [ ] Personel talepleri iş ihtiyacı kadar görebilsin ve yalnızca izinli alanları güncelleyebilsin.
- [ ] Admin yetkilerini açıkça sınırla; rol değişikliği yalnızca güvenilir sunucu işlemiyle.
- [ ] Audit kayıtlarında istemcinin keyfi alan göndermesini engelle.

## Güvenlik kapısı
- [ ] Öğrenci başka öğrencinin kaydını okuyamıyor/değiştiremiyor.
- [ ] Öğrenci kendi rolünü yükseltemiyor.
- [ ] RLS kapalı tablo kalmamış; negatif yetki testleri geçiyor.

## Kabul kriterleri
- [ ] En az 10 RLS/rol senaryosu otomatik test edilmiş.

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
