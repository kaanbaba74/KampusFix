# KampüsFix — Güvenli Kampüs Arıza ve Talep Sistemi

> Yapay Zekâ Operatörlüğü — Cursor IDE Proje Ödevi
> Öğrenci: Kaan Kayran

Öğrencilerin yurt, derslik ve kampüs arızalarını bildirdiği; personelin bu talepleri
takip edip çözdüğü, **güvenlik öncelikli** ve **token dostu** planlanmış web uygulaması.

## Hocanın kriterleri → Karşılığı

| Kriter | Nerede |
|---|---|
| 🔒 Güvenlik (en öncelikli) | `docs/SECURITY.md`, `.cursor/rules/01-security.mdc`, her fazda "Güvenlik kapısı" |
| ⚡ Hız / Performans | `.cursor/rules/02-performance.mdc`, `faz/FAZ_5` |
| 🎨 UI / Kullanıcı deneyimi | `.cursor/rules/03-ui-ux.mdc`, `faz/FAZ_4`, `faz/FAZ_5` |
| 🪙 Token dostu yol haritası | Her faz = 1 küçük dosya, `TODO.md`, `.cursorignore`, `00-core.mdc` |
| 🧩 Modern şablon | Next.js App Router + Tailwind + Supabase (`docs/TECH_STACK.md`) |

## Tahtadaki yapı → Dosyalar

- **Proje makalesi (B aşaması)** → `PROJE_MAKALESI.md`

1. **Senaryo** (fikir + müşteri isteği) → `docs/SENARYO.md`
2. **Yol haritası** (sıfırdan sona, adım adım, faz faz, TODO tarzı) → `TODO.md` + `faz/`
3. **Rules** (güvenlik, hız/performans, UI deneyimi) → `.cursor/rules/`
4. **Teknoloji ve sürümler** → `docs/TECH_STACK.md`
5. **GitHub iş akışı** → `docs/GIT_WORKFLOW.md`
6. **Testler** → `docs/TEST.md`
7. **Hocaya sunum: özet, gösterim sırası, sınırlar** → `docs/SUNUM.md`
8. **Yayın, geri alma, ilk yönetici** → `docs/YAYIN.md`, canlı deneme listesi `docs/SMOKE_TEST.md`, yedek `docs/YEDEKLEME.md`

## Nasıl kullanılır
1. ZIP'i çıkar, klasörü Cursor'da aç (`Cursor Settings → Rules` altında 5 kural görünmeli).
2. `CURSOR_START_PROMPT.md` içeriğini Cursor Agent'a yapıştır.
3. Her seferinde **tek faz** dosyasını ver. Faz bitince `TODO.md`'de işaretle, **yeni sohbet** aç.
4. Güvenlik kapısı geçilmeden sonraki faza geçme.

## Klasör yapısı
```
KampusFix/
├─ README.md
├─ TODO.md                  ← ana ilerleme listesi
├─ CURSOR_START_PROMPT.md
├─ .cursorignore  .gitignore  .env.example
├─ .cursor/rules/           ← 5 kalıcı kural (.mdc)
├─ docs/  SENARYO.md  TECH_STACK.md  SECURITY.md
├─ ROADMAP_C_ASAMASI.md   ← C aşaması açıklaması
└─ faz/   FAZ_01 … FAZ_16  ← her faz tek dosya
```


## C aşaması
- C aşamasının ayrıntılı karşılığı: `ROADMAP_C_ASAMASI.md`
- 16 fazın kontrol listesi: `TODO.md`
- GitHub çalışma düzeni: `docs/GIT_WORKFLOW.md`
