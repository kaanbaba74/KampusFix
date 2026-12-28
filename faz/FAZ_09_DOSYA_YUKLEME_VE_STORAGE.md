# FAZ 09 — Fotoğraf Yükleme ve Storage

**Amaç:** fotoğraf yükleme ve storage adımını kontrollü ve doğrulanabilir biçimde tamamlamak.
**Çalışma kuralı:** Yalnızca bu fazı uygula. Önceki fazın kabul kriterleri geçmeden ilerleme.

## Görevler
- [x] Supabase Storage bucket'ını private oluştur.
- [x] İzin verilen dosya türü ve maksimum boyut sınırını tanımla.
- [x] Dosya uzantısına tek başına güvenme; MIME ve dosya imzasını doğrula.
- [x] Dosya adını sunucuda rastgele üret; kullanıcı dosya adını path olarak kullanma.
- [x] Yükleme ve görüntüleme için sahiplik/rol kontrolleri ve kısa ömürlü signed URL kullan.
- [x] Dosya silme ve talep silme/kapama politikalarını belirle.

## Güvenlik kapısı
- [x] Başka kullanıcının dosyası doğrudan URL ile erişilemiyor.
- [x] Büyük, yanlış türde ve bozuk dosyalar reddediliyor.
- [x] SVG ve çalıştırılabilir dosya yükleme varsayılan olarak engelli.

## Kabul kriterleri
- [x] İzinli fotoğraf güvenli biçimde yüklenip yetkili kullanıcıya gösteriliyor.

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
