# FAZ 05 — Kimlik Doğrulama, Kayıt, Giriş ve Oturum

**Amaç:** kimlik doğrulama, kayıt, giriş ve oturum adımını kontrollü ve doğrulanabilir biçimde tamamlamak.
**Çalışma kuralı:** Yalnızca bu fazı uygula. Önceki fazın kabul kriterleri geçmeden ilerleme.

## Görevler
- [x] Supabase SSR kurulumuna uygun server/client istemcilerini ayrı oluştur. (Tarayıcı istemcisi bilerek yok: oturum çerezi `httpOnly`, bütün auth işlemleri sunucuda.)
- [x] Kayıt, giriş, çıkış ve parola sıfırlama akışlarını Server Actions/Route Handler üzerinden kur.
- [x] Oturum yenileme ve cookie ayarlarını resmi Supabase SSR yaklaşımıyla uygula.
- [x] Kullanıcı profilini auth kullanıcısına foreign key ile bağla.
- [x] Yeni kullanıcı profili trigger'ında rolü daima `student` ata; istemciden rol kabul etme.
- [x] `requireUser()` yardımcı fonksiyonunu oluştur.
- [x] Hata mesajlarıyla hesabın sistemde bulunup bulunmadığını ifşa etme.

## Güvenlik kapısı
- [x] Oturumsuz kullanıcı korumalı sayfaya erişemiyor.
- [x] Kullanıcı kendi rolünü kayıt isteğiyle değiştiremiyor.
- [x] Service-role anahtarı hiçbir istemci koduna girmiyor.

## Kabul kriterleri
- [x] Kayıt/giriş/çıkış ve oturum süresi senaryoları test edilmiş.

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
