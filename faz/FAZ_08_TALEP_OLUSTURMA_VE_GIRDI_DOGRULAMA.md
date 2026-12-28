# FAZ 08 — Talep Oluşturma ve Girdi Doğrulama

**Amaç:** talep oluşturma ve girdi doğrulama adımını kontrollü ve doğrulanabilir biçimde tamamlamak.
**Çalışma kuralı:** Yalnızca bu fazı uygula. Önceki fazın kabul kriterleri geçmeden ilerleme.

## Görevler
- [ ] Talep formu: kategori, konum, başlık, açıklama ve öncelik alanlarını ekle.
- [ ] Zod şemasıyla hem istemcide hem sunucuda doğrula; sunucu doğrulaması esas olsun.
- [ ] Metin uzunluğu, izinli enum değerleri ve boşluk kontrollerini tanımla.
- [ ] Talep sahibini oturumdan al; `created_by`, `status`, `assigned_to` değerlerini istemciden kabul etme.
- [ ] Tekrarlı gönderimi önlemek için idempotency veya gönderim kilidi uygula.
- [ ] Uygun rate limit ekle; limit servisi erişilemezse güvenli davranışı belirle.
- [ ] Başarı ve hata bildirimlerini erişilebilir şekilde göster.

## Güvenlik kapısı
- [ ] Yetkisiz alan gönderme denemeleri reddediliyor.
- [ ] XSS ve SQL injection denemeleri veri olarak ele alınıyor.
- [ ] Spam/çok sık istek testleri geçiyor.

## Kabul kriterleri
- [ ] Geçerli talep kaydediliyor; geçersiz payload veritabanına ulaşmıyor.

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
