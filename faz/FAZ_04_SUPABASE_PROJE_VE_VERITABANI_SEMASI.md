# FAZ 04 — Supabase Projesi ve Veritabanı Şeması

**Amaç:** supabase projesi ve veritabanı şeması adımını kontrollü ve doğrulanabilir biçimde tamamlamak.
**Çalışma kuralı:** Yalnızca bu fazı uygula. Önceki fazın kabul kriterleri geçmeden ilerleme.

## Görevler
- [x] Supabase projesi oluştur; yerel geliştirme ve üretim ortamlarını birbirinden ayır.
- [x] Migration ile `profiles`, `requests`, `request_comments`, `audit_log` tablolarını oluştur.
- [x] Enum alanlarını (rol, kategori, öncelik, durum) merkezi ve tutarlı tanımla.
- [x] Foreign key, `NOT NULL`, `CHECK`, `UNIQUE` ve varsayılanları gereksinime göre ekle.
- [x] `created_at`, `updated_at` alanlarını ve güncelleme trigger'ını ekle.
- [x] Listeleme ve filtreleme sorguları için ölçülü indeksler oluştur.
- [x] Migration dosyalarını sırayla ve tekrar üretilebilir biçimde sakla.

## Güvenlik kapısı
- [x] Şema değişiklikleri yalnızca migration ile yapılıyor.
- [x] Silme davranışları foreign key seviyesinde açıkça belirlenmiş.
- [x] Hassas veri gereksiz yere tutulmuyor.

## Kabul kriterleri
- [x] Boş veritabanına tüm migration'lar sırayla uygulanıyor.
- [x] Şema diyagramı veya tablo açıklaması `docs/DATABASE.md` içinde.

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
