# FAZ 14 — Performans, Loglama ve Gözlemlenebilirlik

**Amaç:** performans, loglama ve gözlemlenebilirlik adımını kontrollü ve doğrulanabilir biçimde tamamlamak.
**Çalışma kuralı:** Yalnızca bu fazı uygula. Önceki fazın kabul kriterleri geçmeden ilerleme.

## Görevler
- [x] Ağır sayfaları ölç; ölçmeden optimizasyon yapma.
- [x] Server Component ve uygun cache stratejilerini kullan; kullanıcıya özel veriyi ortak cache'e koyma.
- [x] Görselleri optimize et, gereksiz JavaScript ve bağımlılıkları azalt.
- [x] Veritabanı sorgu planlarını ve N+1 sorgu riskini kontrol et.
- [x] Logları yapılandırılmış ve kişisel veri içermeyecek şekilde tut.
- [x] Hata izleme ve uptime kontrolü ekle; sırları loglardan filtrele.
- [x] Rate limit, timeout ve dış servis hata senaryolarını test et.

## Güvenlik kapısı
- [x] Cache izolasyonu kullanıcılar arasında veri sızıntısı oluşturmuyor.
- [x] Loglarda parola, token, service-role key veya hassas veri yok.

## Kabul kriterleri
- [x] Temel sayfaların performans ölçümleri raporlandı.

## Cursor'a çalışma talimatı
1. Önce mevcut kodu ve ilgili dokümanları incele; dosyaları görmeden varsayım yapma.
2. Küçük ve geri alınabilir değişiklikler yap.
3. Yeni bağımlılık eklemeden önce gerekçesini ve sürüm uyumunu açıkla.
4. İş bitince değişen dosyaları, çalıştırılan komutları ve sonuçlarını listele.
5. Komut çalıştırılamadıysa başarılıymış gibi yazma; engeli açıkça belirt.
6. Bu faz dışındaki özelliklere geçme.

## Faz raporu
- Yapılanlar: `YAPILANLAR.md`, alt faz 14.1-14.7
- Test komutları ve gerçek sonuçları: `YAPILANLAR.md`, alt faz 14.6
- Açık kalanlar: `YAPILANLAR.md`, alt faz 14.7
- Sonraki faza geçiş: **Yalnızca tüm kabul kriterleri geçerse.**
