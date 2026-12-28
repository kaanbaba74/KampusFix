# TODO — KampüsFix Yol Haritası (C Aşaması)

> Fazlar sırayla yürütülür. Her faz ayrı Cursor sohbetinde çalıştırılır. Bir fazın güvenlik kapısı ve kabul kriterleri geçmeden sonraki faza geçilmez.

- [x] [FAZ 01 — Proje İskeleti ve Sürüm Kilidi](faz/FAZ_01_PROJE_ISKELETI_VE_SURUM_KILIDI.md)
- [x] [FAZ 02 — Mimari, Klasörler ve Tasarım Temeli](faz/FAZ_02_MIMARI_KLASORLER_VE_TASARIM_TEMELI.md)
- [x] [FAZ 03 — Ortam Değişkenleri ve Güvenlik Başlıkları](faz/FAZ_03_ENV_CONFIG_VE_GUVENLIK_BASLIKLARI.md)
- [x] [FAZ 04 — Supabase Projesi ve Veritabanı Şeması](faz/FAZ_04_SUPABASE_PROJE_VE_VERITABANI_SEMASI.md)
- [x] [FAZ 05 — Kimlik Doğrulama, Kayıt, Giriş ve Oturum](faz/FAZ_05_AUTH_KAYIT_GIRIS_OTURUM.md)
- [x] [FAZ 06 — Rol Yetkilendirme ve Row Level Security](faz/FAZ_06_ROL_YETKILENDIRME_RLS.md)
- [x] [FAZ 07 — Öğrenci Paneli ve Profil](faz/FAZ_07_OGRENCI_PANELI_VE_PROFIL.md)
- [x] [FAZ 08 — Talep Oluşturma ve Girdi Doğrulama](faz/FAZ_08_TALEP_OLUSTURMA_VE_GIRDI_DOGRULAMA.md)
- [ ] [FAZ 09 — Fotoğraf Yükleme ve Storage](faz/FAZ_09_DOSYA_YUKLEME_VE_STORAGE.md)
- [ ] [FAZ 10 — Talep Detayı, Yorumlar ve Durum Geçmişi](faz/FAZ_10_TALEP_DETAY_YORUM_VE_DURUM_GECMISI.md)
- [ ] [FAZ 11 — Personel Paneli, Atama ve İş Akışı](faz/FAZ_11_PERSONEL_PANELI_ATAMA_VE_IS_AKISI.md)
- [ ] [FAZ 12 — Bildirimler, Yönetim ve Audit](faz/FAZ_12_BILDIRIMLER_VE_ADMIN_AUDIT.md)
- [ ] [FAZ 13 — UI/UX, Erişilebilirlik ve Responsive Kalite](faz/FAZ_13_UI_UX_ERISILEBILIRLIK_RESPONSIVE.md)
- [ ] [FAZ 14 — Performans, Loglama ve Gözlemlenebilirlik](faz/FAZ_14_PERFORMANS_LOG_VE_GOZLEMLENEBILIRLIK.md)
- [ ] [FAZ 15 — Otomatik Test, Güvenlik ve Regresyon](faz/FAZ_15_OTOMATIK_TEST_GUVENLIK_REGRESYON.md)
- [ ] [FAZ 16 — Staging, Production Yayını ve Teslim](faz/FAZ_16_STAGING_PRODUCTION_YAYIN_VE_TESLIM.md)

## Zorunlu ortak kontrol
- [ ] `npm ci` temiz kurulum
- [ ] `npm run lint`
- [ ] `npm run typecheck`
- [ ] `npm test`
- [ ] `npm run build`
- [ ] Secret taraması
- [ ] RLS/rol negatif testleri
- [ ] Staging smoke test
- [ ] Production smoke test

## Git çalışma düzeni
- Her faz öncesi temiz bir Git commit oluştur.
- Faz başına ayrı branch kullan: `phase/01-bootstrap` vb.
- Faz sonunda testleri çalıştır; yalnızca geçen değişiklikleri commit et.
- `.env*` gerçek dosyalarını, anahtarları, kullanıcı verilerini ve `node_modules` klasörünü commit etme.
- Push öncesi diff ve secret taraması yap.

## Gerçekçilik notu
Hiçbir yol haritası hatasızlık garantisi veremez. Hedef; hataları test, kod inceleme, güvenlik kontrolleri, staging ve canlı smoke testleriyle yayın öncesinde yakalamaktır.