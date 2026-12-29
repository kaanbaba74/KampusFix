# KampüsFix: sunum özeti

**Ders:** Yapay Zekâ Operatörlüğü · **Hazırlayan:** Kaan Kayran · **Tarih:** 29 Aralık 2026

## Proje nedir?
Kampüsteki arızalar mesaj gruplarında kayboluyor. KampüsFix'te öğrenci arızayı fotoğrafıyla bildirir, personel üstlenip çözer, öğrenci durumu izler. Yönetici yetkileri yönetir ve kimin ne yaptığını görür.

| Rol | Yapabildikleri |
|---|---|
| Öğrenci | Talep açar, yalnızca kendi taleplerini görür, yorum yazar, bildirim alır |
| Personel | Bütün talepleri görür, üstlenir, durumunu ve önceliğini değiştirir |
| Yönetici | Personelin yaptıkları, ayrıca rol değiştirme ve denetim kaydı |

## Hocanın ölçütleri

| Ölçüt | Projede karşılığı |
|---|---|
| Güvenlik | Yetki iki yerde denetlenir: sunucuda ve veritabanında (RLS). Fotoğraflar özel depoda durur, 60 saniyelik bağlantıyla açılır. Yanlış parola denemeleri sınırlanır. Rol değiştirmek için parola yeniden istenir. |
| Hız | Sayfalar sunucuda hazırlanır, listeler sayfa sayfa gelir, sunucu ve veritabanı Frankfurt'tadır. |
| Arayüz | Telefona uyar, açık ve koyu temayı destekler, yalnızca klavyeyle kullanılabilir. |
| Token tasarrufu | İş 16 küçük faza bölündü; her fazın tek dosyası ve kontrol listesi var (`faz/`, `TODO.md`). |

**Teknoloji:** Next.js, React, TypeScript, Tailwind, Supabase (PostgreSQL), Upstash, Vercel.

## Gösterim sırası (yaklaşık 7 dakika)
Önceden üç ayrı tarayıcı penceresinde öğrenci, personel ve yönetici olarak giriş yap.

1. **Öğrenci (2 dk):** Panel → Yeni talep. Başlık, konum ve fotoğraf ekle, gönder. Talebi açıp fotoğrafı göster.
2. **Personel (2 dk):** Talepler → yeni talebi aç. Kendine ata, durumu "Devam ediyor" yap, yorum yaz.
3. **Öğrenci (1 dk):** Bildirimler. Durum değişikliği görünür, personelin adı görünmez.
4. **Güvenlik (1 dk):** Öğrenci penceresinde adresin sonuna `/panel/yonetim/kullanicilar` yaz. "Sayfa bulunamadı" çıkar.
5. **Yönetici (1 dk):** Denetim kaydında az önceki atama ve durum değişikliğini göster.

## Sorulabilecek sorular
- **Bir öğrenci başkasının talebini görebilir mi?** Hayır. Adresi bilse bile veritabanı kaydı vermez, "Sayfa bulunamadı" görür.
- **Öğrenci kendini yönetici yapabilir mi?** Hayır. Rolü yalnızca yönetici, parolasını yeniden girerek değiştirir; değişiklik denetim kaydına yazılır.
- **Sahte dosya yüklenirse?** Dosyanın adına değil içeriğine bakılır. JPEG, PNG veya WebP değilse talep açılmaz.
- **Şifreler nerede?** Kodda ve GitHub'da yok. Vercel ayarlarında ve geliştirme bilgisayarında durur; her gönderimde otomatik sır taraması yapılır.
- **Doğru çalıştığını nereden biliyorsun?** Otomatik testler var (sayılar aşağıda) ve üç rol, deneme sitesinde elle denendi.

## Test sonucu
29 Aralık 2026: 816 test ve 51 tarayıcı testi geçti, bilinen paket açığı yok (`npm audit`). Deneme sitesinde 32 otomatik maddenin 31'i ve üç rolün akışı geçti. Ayrıntı: `docs/TEST.md`, `docs/SMOKE_TEST.md`.

## Bilinen sınırlar
- Site herkese açık değil; deneme ortamı olarak yayında ve Vercel girişinin arkasında. Gerçek kullanıma açma adımları `docs/YAYIN.md` içinde.
- Hazır e-posta servisi yalnızca proje ekibine gönderir. Yeni bir öğrencinin kaydı için e-posta hizmeti bağlanmalı.
- Senaryodaki Kanban görünümü ve ortalama çözüm süresi raporu yok; talepler süzülebilir liste olarak görünür.
- Gerçek telefonda denenmedi, telefon boyutunda tarayıcıyla bakıldı.
