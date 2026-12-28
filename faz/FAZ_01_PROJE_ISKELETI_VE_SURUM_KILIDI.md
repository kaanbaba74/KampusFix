# FAZ 01 — Proje İskeleti ve Sürüm Kilidi

**Amaç:** proje i̇skeleti ve sürüm kilidi adımını kontrollü ve doğrulanabilir biçimde tamamlamak.
**Çalışma kuralı:** Yalnızca bu fazı uygula. Önceki fazın kabul kriterleri geçmeden ilerleme.

## Görevler
- [x] Node.js 24 LTS ve npm 11 ortamını doğrula; `node -v`, `npm -v` çıktısını teslim notuna yaz.
- [x] Next.js 16.5.1 App Router + React 19.3.1 + TypeScript 6.0.3 ile `src/` yapısını oluştur.
- [x] Tailwind CSS 4.3.5 kur; shadcn/ui bileşenlerini yalnızca ihtiyaç oldukça ekle.
- [x] Supabase JS 2.120.0, Zod 4.x, Vitest 5.1.2 ve Playwright 1.x bağımlılıklarını uyumlu kararlı sürümlerle kur.
- [x] Sürüm numaralarını `package.json` içinde sabitle; `package-lock.json` üret ve Git'e ekle. `latest`, `*` ve `^` kullanma.
- [x] `engines`, npm sürümü, `lint`, `typecheck`, `test`, `build` script'lerini tanımla.
- [x] `.env.example`, `.gitignore`, `.cursorignore` ve klasör yapısını doğrula.
- [x] Kurulum adımlarını temiz bir klasörde `npm ci` ile tekrar et.

## Güvenlik kapısı
- [x] Gerçek anahtar veya `.env.local` Git'e eklenmemiş.
- [x] Temiz kurulum `npm ci` ile tamamlanıyor; lock dosyası değişmiyor.
- [x] Uygulama yerelde açılıyor; lint ve typecheck temiz.

## Kabul kriterleri
- [x] Sürüm raporu `docs/TECH_STACK.md` ile aynı.
- [x] `npm run build` başarılı.

## Cursor'a çalışma talimatı
1. Önce mevcut kodu ve ilgili dokümanları incele; dosyaları görmeden varsayım yapma.
2. Küçük ve geri alınabilir değişiklikler yap.
3. Yeni bağımlılık eklemeden önce gerekçesini ve sürüm uyumunu açıkla.
4. İş bitince değişen dosyaları, çalıştırılan komutları ve sonuçlarını listele.
5. Komut çalıştırılamadıysa başarılıymış gibi yazma; engeli açıkça belirt.
6. Bu faz dışındaki özelliklere geçme.

## Faz raporu
- Yapılanlar: iskelet, kilitli sürümler, lockfile. Ayrıntı `YAPILANLAR.md`.
- Test komutları ve gerçek sonuçları: lint, typecheck, test, build ve `npm ci` geçti. Yerel sayfa 200.
- Açık kalanlar: Playwright tarayıcı indirimi Faz 15'e bırakıldı. Node 24.22.3 (24.24.0 yok).
- Sonraki faza geçiş: **Yalnızca tüm kabul kriterleri geçerse.** Kabul kriterleri geçti. Faz 2 onay bekliyor.
