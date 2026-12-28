# FAZ 14 — Performans, Loglama ve Gözlemlenebilirlik

**Amaç:** performans, loglama ve gözlemlenebilirlik adımını kontrollü ve doğrulanabilir biçimde tamamlamak.
**Çalışma kuralı:** Yalnızca bu fazı uygula. Önceki fazın kabul kriterleri geçmeden ilerleme.

## Görevler
- [ ] Ağır sayfaları ölç; ölçmeden optimizasyon yapma.
- [ ] Server Component ve uygun cache stratejilerini kullan; kullanıcıya özel veriyi ortak cache'e koyma.
- [ ] Görselleri optimize et, gereksiz JavaScript ve bağımlılıkları azalt.
- [ ] Veritabanı sorgu planlarını ve N+1 sorgu riskini kontrol et.
- [ ] Logları yapılandırılmış ve kişisel veri içermeyecek şekilde tut.
- [ ] Hata izleme ve uptime kontrolü ekle; sırları loglardan filtrele.
- [ ] Rate limit, timeout ve dış servis hata senaryolarını test et.

## Güvenlik kapısı
- [ ] Cache izolasyonu kullanıcılar arasında veri sızıntısı oluşturmuyor.
- [ ] Loglarda parola, token, service-role key veya hassas veri yok.

## Kabul kriterleri
- [ ] Temel sayfaların performans ölçümleri raporlandı.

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
