# KampüsFix

Kampüsteki arızaları bildirme ve takip etme sitesi. Öğrenci arızayı yazar, personel üstlenip çözer, öğrenci durumu izler.

![Ana sayfadaki arıza bildirme formu](docs/gorseller/ana-sayfa.png)

## İçindekiler

- [Kısaca nasıl çalışır?](#kısaca-nasıl-çalışır)
- [Hesap açma ve giriş](#hesap-açma-ve-giriş)
- [Öğrenci kılavuzu](#öğrenci-kılavuzu)
- [Personel kılavuzu](#personel-kılavuzu)
- [Yönetici kılavuzu](#yönetici-kılavuzu)
- [Sık karşılaşılan sorunlar](#sık-karşılaşılan-sorunlar)
- [Bilgisayarında çalıştırma](#bilgisayarında-çalıştırma)

## Kısaca nasıl çalışır?

1. **Öğrenci bildirir.** Arızanın yerini ve ne olduğunu yazar, giriş yapıp gönderir.
2. **Personel üstlenir.** Talebi kendine atar ve işleme alır.
3. **Arıza çözülür.** Personel talebi "Çözüldü" yapar, öğrenciye bildirim gider.

### Talep durumları

| Durum | Anlamı |
|---|---|
| **Yeni** | Talep alındı, henüz işleme alınmadı |
| **Devam ediyor** | Personel arızayla ilgileniyor |
| **Çözüldü** | Arıza giderildi |
| **Kapandı** | Talep tamamlandı, yeni yorum yazılamaz |

### Kim ne yapabilir?

| | Öğrenci | Personel | Yönetici |
|---|:-:|:-:|:-:|
| Talep açma | ✓ | | |
| Kendi taleplerini görme | ✓ | | |
| Bütün talepleri görme | | ✓ | ✓ |
| Yorum yazma | ✓ (kendi talebine) | ✓ | ✓ |
| Durum, öncelik ve atama değiştirme | | ✓ | ✓ |
| Kullanıcı rolü değiştirme | | | ✓ |
| Denetim kaydını görme | | | ✓ |

## Hesap açma ve giriş

**Kayıt olmak için:**
1. Üst menüden **Kayıt ol**'a bas.
2. E-postanı ve en az 10 karakterlik bir parola yaz.
3. E-postana gelen onay bağlantısına tıkla. Gelmezse istenmeyen klasörüne bak.
4. **Giriş yap** sayfasından giriş yap.

Her yeni hesap öğrenci hesabı olarak açılır. Personel ve yönetici yetkisini bir yönetici verir.

**Parolanı unuttuysan:** Giriş sayfasında **Parolamı unuttum**'a bas ve e-postanı yaz. Gelen bağlantıyı aynı tarayıcıda aç, 5 dakika içinde yeni parolanı kaydet. Bütün cihazlardaki oturumların kapanır.

**Adını eklemek için:** **Panel → Profil** sayfasında ad soyadını yazıp kaydet. İsteğe bağlıdır.

**Temayı değiştirmek için:** Üst menüdeki **Tema** kutusunu kullan. Telefonda bu kutu **Menü**'nün içindedir.

## Öğrenci kılavuzu

### Arıza bildirme

1. Ana sayfadaki formu doldur:
   - **Kategori:** Elektrik, Su tesisatı, Mobilya, İnternet, Temizlik veya Diğer
   - **Konum:** Bina, kat ve oda. Örnek: *A Blok, 2. kat, 214 numaralı oda*
   - **Başlık:** Sorunun kısa hâli. Örnek: *Koridor lambası yanmıyor*
   - **Açıklama:** Sorunun ayrıntısı. Telefon veya kimlik numarası gibi kişisel bilgi yazma.
2. **Devam et**'e bas ve giriş yap. Yazdıkların kaybolmaz, form dolu gelir.
3. **Öncelik** seç (Düşük, Normal veya Yüksek).
4. İstersen bir fotoğraf ekle: JPEG, PNG veya WebP, en fazla 3 MB. Fotoğraftaki konum bilgisi silinir.
5. **Talebi gönder**'e bas.

Zaten giriş yaptıysan **Panel → Yeni talep** ile de talep açabilirsin.

### Talebini takip etme

![Öğrencinin talep listesi](docs/gorseller/ogrenci-taleplerim.png)

- **Taleplerim:** Bütün taleplerin buradadır. Üstteki düğmelerle duruma göre süzebilirsin.
- **Talep detayı:** Talebe tıklayınca durumunu, yorumları ve durum geçmişini görürsün.
- **Yorum:** Eklemek istediğin bir şey varsa talebin altına yaz, destek ekibi görür.
- **Bildirimler:** Talebinin durumu değişince burada bildirim çıkar. Yeni yorumlar için bildirim gelmez.

Talebin kapandı ama sorun sürüyorsa yeni bir talep aç.

## Personel kılavuzu

![Personelin talep listesi](docs/gorseller/personel-talepler.png)

### Talep bulma

**Panel → Özet** sayfasında üç kısayol vardır: **Bana atananlar**, **Atanmamış yeni talepler** ve **Bütün talepler**.

**Talepler** sayfasında durum, kategori, öncelik ve atanan kişiye göre seçim yapıp **Süz**'e bas.

### Talebi yönetme

![Talep üzerindeki işlemler](docs/gorseller/personel-islemler.png)

1. Talebi aç, **İşlemler** bölümüne gel.
2. **Atanan** kutusundan **Ben**'i veya bir iş arkadaşını seç, **Atamayı kaydet**'e bas. İş arkadaşına bildirim gider.
3. **İşleme al**'a bas. Durum "Devam ediyor" olur.
4. Gerekirse önceliği değiştir ve yorum yaz. Yorumunu öğrenci de görür.
5. İş bitince **Çözüldü olarak işaretle**'ye bas.
6. Talep tamamen bittiyse **Talebi kapat**'a bas.

Çözülmüş veya kapanmış talep **Yeniden aç** ile tekrar işleme alınır.

Öğrenci personelin adını görmez, "Destek ekibi" yazısını görür.

## Yönetici kılavuzu

Yönetici, personelin yaptığı her şeyi yapabilir. Menüsünde ayrıca iki sayfa vardır.

![Kullanıcı listesi](docs/gorseller/yonetici-kullanicilar.png)

### Rol değiştirme

1. **Kullanıcılar** sayfasında kişiyi aç.
2. Yetki vermeden önce e-posta adresini kontrol et. Adı kişi kendisi yazdığı için ada güvenme.
3. Vereceğin role bas, örneğin **Personel yap**.
4. Kendi parolanı yazıp onayla.

Kendi rolünü değiştiremezsin; bunu başka bir yönetici yapar. E-postasını onaylamamış kişiye yetki verilemez.

### Denetim kaydı

Durum, öncelik, atama ve rol değişikliklerini kimin, ne zaman yaptığını gösterir. İşleme, kişiye ve tarihe göre süzebilirsin.

## Sık karşılaşılan sorunlar

| Sorun | Çözüm |
|---|---|
| Giriş yapamıyorum | Yeni kayıt olduysan önce e-postandaki onay bağlantısına tıkla. Olmazsa **Parolamı unuttum**'u kullan. |
| "Çok fazla deneme yapıldı" yazıyor | 15 dakika bekleyip tekrar dene. |
| Ana sayfada yazdığım talep kayboldu | Yazdıkların yalnızca o sekmede durur. Onay bağlantısı başka sekmede açıldıysa ilk sekmeye dönüp oradan giriş yap. |
| Fotoğraf eklenmiyor | Dosya JPEG, PNG veya WebP olmalı ve 3 MB'ı geçmemeli. |
| Talep açılmıyor, sınır uyarısı çıkıyor | 15 dakikada en fazla 5, 24 saatte en fazla 20 talep açabilirsin. |
| "Sayfa bulunamadı" çıkıyor | Adres yanlış ya da o sayfayı görme yetkin yok. |
| Oturumum kapanmış | Siteye 7 gün girmezsen oturum kendiliğinden kapanır. Yeniden giriş yap. |

## Bilgisayarında çalıştırma

Node.js 24, npm 11 ve bir [Supabase](https://supabase.com) projesi gerekir.

1. Paketleri kur:

   ```bash
   npm ci
   ```

2. `.env.example` dosyasını `.env.local` adıyla kopyala ve değerleri doldur. Bu dosyayı kimseyle paylaşma, GitHub'a yükleme.

3. Veritabanını, e-posta ayarlarını ve ilk yöneticiyi hazırla. Adımlar: [`docs/YAYIN.md`](docs/YAYIN.md)

4. Siteyi başlat, sonra tarayıcıda `http://localhost:3000` adresini aç:

   ```bash
   npm run dev
   ```

Testler için: [`docs/TEST.md`](docs/TEST.md)
