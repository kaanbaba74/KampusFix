# Senaryo

## a) Fikir
Kampüste bozuk lamba, sızıntı, kırık sıra, internet kesintisi gibi sorunlar WhatsApp
gruplarında ve kâğıt formlarda kayboluyor. **KampüsFix**: öğrenci 30 saniyede talep açar,
personel tek panelden görür, atar, çözer; öğrenci durumu takip eder.

## b) Müşteri (Kampüs İdari İşler Birimi) ne istiyor?
- Talepler kaybolmasın, kimin üstünde olduğu belli olsun.
- Öğrenci yalnızca **kendi** taleplerini, personel **tümünü** görsün.
- Kişisel veri ve fotoğraflar sızmasın (KVKK hassasiyeti).
- Telefondan rahat kullanılsın.
- Raporlanabilir olsun (açık talep sayısı, ortalama çözüm süresi).

## Roller
| Rol | Yetki |
|---|---|
| `student` | Talep açar; yalnızca kendi taleplerini ve yorumlarını görür |
| `staff` | Tüm talepleri görür, durum değiştirir, atama yapar |
| `admin` | Staff + rol yönetimi + denetim kayıtlarını görme |

## MVP kapsamı
Giriş/çıkış · talep oluşturma (+1 fotoğraf) · "Taleplerim" · personel Kanban/liste paneli ·
durum/atama · yorum · özet istatistik · denetim kaydı · açık/koyu tema.

## Kapsam dışı (ilk sürüm)
Ödeme · SMS/e-posta bildirimi · mobil uygulama · çok kampüs · AI sınıflandırma.
