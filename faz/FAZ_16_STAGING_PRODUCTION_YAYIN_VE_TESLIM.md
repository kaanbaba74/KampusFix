# FAZ 16 — Staging, Production Yayını ve Teslim

**Amaç:** staging, production yayını ve teslim adımını kontrollü ve doğrulanabilir biçimde tamamlamak.
**Çalışma kuralı:** Yalnızca bu fazı uygula. Önceki fazın kabul kriterleri geçmeden ilerleme.

## Görevler
- [ ] Önce staging ortamına dağıt; production env değişkenlerini staging'den ayrı tut.
- [ ] Production build ve başlangıç komutunu hosting sağlayıcısında doğrula.
- [ ] Supabase migration'larını kontrollü sırayla uygula; yedek/geri dönüş planı hazırla.
- [ ] Domain, DNS ve HTTPS/SSL ayarlarını doğrula.
- [ ] Sağlık kontrolü, giriş, talep oluşturma, dosya erişimi ve personel akışını canlı ortamda smoke test et.
- [ ] Hata/performans izleme ve yedekleme politikasını etkinleştir.
- [ ] Sürüm etiketi, kurulum, env anahtar adları, migration ve geri alma adımlarını dokümante et.
- [ ] Son teslim ZIP'inde `.env.local`, gerçek anahtar, kullanıcı verisi veya build cache bulundurma.

## Güvenlik kapısı
- [ ] Production secret'ları yalnızca hosting/Supabase secret yönetiminde.
- [ ] HTTPS aktif; RLS ve rol kontrolleri canlıda doğrulanmış.
- [ ] Geri alma ve yedekten dönme adımları denenmiş.

## Kabul kriterleri
- [ ] Staging ve production smoke testleri geçiyor.
- [ ] Canlı URL, sürüm, test sonucu ve bilinen sınırlamalar teslim raporunda.
- [ ] Danışman onayı olmadan canlıya çıkış tamamlandı kabul edilmez.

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
