# FAZ 02 — Mimari, Klasörler ve Tasarım Temeli

**Amaç:** mimari, klasörler ve tasarım temeli adımını kontrollü ve doğrulanabilir biçimde tamamlamak.
**Çalışma kuralı:** Yalnızca bu fazı uygula. Önceki fazın kabul kriterleri geçmeden ilerleme.

## Görevler
- [x] `src/app`, `src/components`, `src/features`, `src/lib`, `src/types` ve `supabase/migrations` klasörlerini oluştur.
- [x] Server Component varsayılanını koru; yalnızca etkileşim gereken bileşenlerde Client Component kullan.
- [x] Ortak layout, navigasyon, hata, yükleniyor ve bulunamadı sayfalarını hazırla.
- [x] CSS değişkenleriyle renk, boşluk, tipografi ve odak tasarım belirteçlerini tanımla.
- [x] Mobil öncelikli, klavye ile kullanılabilir temel arayüz iskeletini oluştur.
- [x] Bileşenleri özellik bazında grupla; tek dosyada devasa bileşen oluşturma.

## Güvenlik kapısı
- [x] Sunucuya özel modüller `server-only` ile korunuyor.
- [x] Gizli anahtarlar Client Component içine aktarılmıyor.

## Kabul kriterleri
- [x] Ana sayfa, 404 ve genel hata sayfası çalışıyor.
- [x] Mobil ve masaüstü düzeni taşma yapmıyor.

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
