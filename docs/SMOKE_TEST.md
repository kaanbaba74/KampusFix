# Smoke test

Her yayından sonra, önce staging'de sonra üretimde yapılır. Bir madde kalırsa üretime çıkılmaz; üretimde kalırsa geri alınır (`docs/YAYIN.md`).

## 1. Otomatik (oturum açmaz, veri yazmaz)

```powershell
npm run smoke -- https://ADRES
```

HTTPS yönlendirmesi, HSTS, güvenlik başlıkları, CSP, `/saglik`, oturumsuz erişim, `/bakim`, aydınlatma metni ve gizli dosyalar denetlenir. Hepsi "geçti" olmalıdır.

Staging, Vercel'in giriş duvarı arkasındadır. Vercel → Settings → Deployment Protection → **Protection Bypass for Automation** değeri yalnızca o pencerede tanımlanır:

```powershell
$env:VERCEL_BYPASS = Read-Host "Bypass değeri"
```

## 2. Elle, gerçek hesaplarla

Üç ayrı e-posta gerekir: öğrenci, personel, yönetici. Biri mutlaka Supabase ekibinde olmayan bir adres olsun; e-posta hizmeti ancak böyle sınanır. Üretimde başlığa "DENEME" yaz.

**Hesap**
- [ ] Kayıt ol; onay e-postası geliyor (istenmeyen klasöre düşmüyor), bağlantı aynı siteye dönüyor.
- [ ] Onaydan önce giriş olmuyor, sonra oluyor.
- [ ] Parolamı unuttum: e-posta geliyor, yeni parola çalışıyor, eskisi çalışmıyor.
- [ ] Çıkıştan sonra geri tuşu panel verisi göstermiyor.
- [ ] Tarayıcıda F12 → Application → Cookies: oturum çerezinde `HttpOnly`, `Secure`, `SameSite=Lax` işaretli.
- [ ] Aynı hesaba 11 kez yanlış parola: "çok fazla deneme" mesajı çıkıyor. Vercel kayıtlarında `rateLimit.memoryFallback` **yok** (sayaç servisi çalışıyor).

**Öğrenci**
- [ ] Fotoğraflı talep aç; listede ve detayda görünüyor, fotoğraf açılıyor.
- [ ] Fotoğraf yerine adı `.jpg` yapılmış bir metin dosyası: reddediliyor.
- [ ] Yorum yaz.
- [ ] `/panel/personel` ve `/panel/yonetim/kullanicilar`: "Sayfa bulunamadı".
- [ ] İkinci bir öğrenci hesabıyla ilk öğrencinin talep adresi ve fotoğraf adresi (`.../foto`): "Sayfa bulunamadı".

**Personel**
- [ ] Yönetici rol verince yeniden girişe gerek kalmadan **Talepler** açılıyor.
- [ ] Talebi üstüne al, durumunu "Devam ediyor" yap, yorum yaz.
- [ ] Öğrenciye bildirim gidiyor; bildirimde personelin adı yok.
- [ ] `/panel/yonetim/kullanicilar`: "Sayfa bulunamadı".

**Yönetici**
- [ ] Rol değiştirirken yanlış parola reddediliyor, doğru parola kabul ediliyor.
- [ ] Denetim kaydında rol, durum ve atama değişiklikleri görünüyor.
- [ ] Talebi kapat; kapalı talebe yorum yazılamıyor.

**Telefon**
- [ ] Gerçek telefonda giriş, menü, fotoğraf çekip talep açma; yatay kayma yok.

**Bitirirken**
- [ ] Deneme hesaplarının personel ve yönetici yetkisi geri alındı.
- [ ] Vercel → Logs: beklenmeyen `error` satırı yok.

## Kayıt

| Tarih | Ortam | Sürüm | Otomatik | Elle | Yapan | Kalan sorun |
|---|---|---|---|---|---|---|
| 29.12.2026 | Staging | e7ed2eb | 31/32 (uydurma çerez maddesi yalnızca yerelde) | üç rol (4ab331c), parola yenileme, 11 yanlış parola, telefon boyutunda açık sayfalar geçti | proje sahibi, Claude | gerçek telefon, yeni kayıt ve ekip dışı e-posta; ikinci öğrenci, sahte fotoğraf ve çerez yalnızca otomatik testlerde denendi |
