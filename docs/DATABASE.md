# Veritabanı

Şemanın kaynağı `supabase/migrations/` klasörüdür. Panelden (Table Editor, SQL Editor) tablo değiştirilmez.

## Şema

```mermaid
erDiagram
    auth_users ||--o| profiles : "id"
    profiles |o--o{ requests : "created_by"
    profiles |o--o{ requests : "assigned_to"
    request_photos |o--o| requests : "photo_id"
    profiles |o--o{ request_photos : "owner_id"
    requests ||--o{ request_comments : "request_id"
    profiles |o--o{ request_comments : "author_id"
    profiles |o--o{ audit_log : "actor_id"

    profiles {
        uuid id PK
        text full_name "boş olabilir"
        user_role role
        timestamptz created_at
        timestamptz updated_at
    }
    requests {
        uuid id PK
        text title
        text description
        text location
        request_category category
        request_priority priority
        request_status status
        uuid created_by FK "boş olabilir"
        uuid assigned_to FK "boş olabilir"
        uuid submission_id "formun gönderim numarası, boş olabilir"
        uuid photo_id FK "boş olabilir"
        timestamptz created_at
        timestamptz updated_at
    }
    request_photos {
        uuid id PK "dosya adı"
        uuid owner_id FK "boş olabilir"
        text source_hash
        timestamptz created_at
    }
    request_comments {
        uuid id PK
        uuid request_id FK
        uuid author_id FK "boş olabilir"
        text body
        timestamptz created_at
    }
    audit_log {
        bigint id PK
        uuid actor_id FK "boş olabilir"
        text action
        uuid record_id "FK değil"
        jsonb details
        timestamptz created_at
    }
```

## Enum değerleri

TypeScript karşılıkları `src/lib/db-enums.ts` içindedir; test iki tarafın aynı olduğunu denetler.

| Enum | Değerler | Varsayılan |
|---|---|---|
| `user_role` | `student`, `staff`, `admin` | `student` |
| `request_category` | `electrical` (elektrik), `plumbing` (su tesisatı), `furniture` (mobilya), `internet`, `cleaning` (temizlik), `other` (diğer) | yok, zorunlu |
| `request_priority` | `low`, `normal`, `high` | `normal` |
| `request_status` | `new`, `progress`, `resolved`, `closed` | `new` |

## Metin sınırları

| Alan | Uzunluk |
|---|---|
| `profiles.full_name` | 2-100 |
| `requests.title` | 5-120 |
| `requests.description` | 10-2000 |
| `requests.location` | 2-120 |
| `request_comments.body` | 1-1000 |

Bu alanlar boşlukla başlayamaz ve bitemez; uygulama kaydetmeden önce kırpmalıdır.

## Silme davranışı

| Silinen | Sonuç |
|---|---|
| Auth kullanıcısı | Profili silinir |
| Profil | Talepleri, yorumları ve denetim kayıtları kalır; kişi alanı boşalır |
| Talep | Yorumları silinir, denetim kayıtları kalır, fotoğrafı sonraki temizlikte silinir |

Hesap silmek serbest metindeki ve fotoğraftaki kişisel veriyi temizlemez. Açıklama veya yorumda ad ya da telefon yazılmışsa ayrıca silinmesi gerekir.

## Kayıt

`auth.users` tablosuna satır eklenince `create_profile_after_signup` trigger'ı aynı işlemde profil açar. Rol her zaman `student` olur ve kayıt isteğindeki ek veriler okunmaz. Trigger hata verirse kayıt da geri alınır.

## Erişim

Beş tabloda da RLS açık. Burada yazmayan her işlem reddedilir. `anon` (giriş yapmamış) hiçbir tabloya erişemez.

| Tablo | İşlem | `student` | `staff` | `admin` |
|---|---|---|---|---|
| `profiles` | Okuma | kendisi | kendisi ve çalışanlar | herkes |
| | Güncelleme | kendi `full_name` alanı | kendi `full_name` alanı | kendi `full_name` alanı |
| | Ekleme, silme | yok | yok | yok |
| `requests` | Okuma | kendi talepleri | hepsi | hepsi |
| | Ekleme | kendi adına | yok | yok |
| | Güncelleme | yok | `status`, `priority`, `assigned_to` | `status`, `priority`, `assigned_to` |
| | Silme | yok | yok | yok |
| `request_comments` | Okuma | kendi taleplerindekiler | hepsi | hepsi |
| | Ekleme | kendi talebine, kendi adıyla | her talebe, kendi adıyla | her talebe, kendi adıyla |
| | Güncelleme, silme | yok | yok | yok |
| `audit_log` | Okuma | yok | yok | hepsi |
| | Ekleme, güncelleme, silme | yok | yok | yok |
| `request_photos` | Hepsi | yok | yok | yok |
| Fotoğraf dosyası | Okuma | kendi taleplerindekiler | hepsi | hepsi |
| | Ekleme, güncelleme, silme | yok | yok | yok |

- **Satır:** Hangi satıra erişileceğine RLS politikası karar verir. Rol, token'dan değil `profiles` tablosundan okunur (`private.current_user_role()`).
- **Alan:** Hangi alanın yazılacağına kolon yetkisi karar verir. `created_by` ve `author_id` istekte gönderilirse istek reddedilir; değerleri oturumdan yazılır.
- **Çift gönderim:** Bir kullanıcı aynı `submission_id` ile ikinci talep açamaz (benzersiz indeks, hata `23505`).
- **Günlük sınır:** Bir kullanıcı kendi oturumuyla 24 saatte en çok 20 talep açar (trigger, hata `PT429`). Uygulamanın kısa süreli sınırı bundan ayrıdır; ayrıntısı `docs/SECURITY.md` içindedir. Sunucu anahtarı sınıra girmez.
- **Atama:** Talep yalnızca `staff` veya `admin` rolündeki kişiye atanabilir.
- **Sunucu anahtarı (`service_role`):** RLS'yi atlar. Yine de `profiles` tablosuna yazamaz, `audit_log` kayıtlarını değiştiremez ve silemez.
- Yetki veya politika eklenince `tests/db/security.test.ts` içindeki liste de değiştirilir.

## Fotoğraflar

Dosyalar private `request-photos` deposunda durur; adı `request_photos.id` değerinden gelir (`<id>.webp`). Depo yalnızca WebP ve en çok 3 MB kabul eder, çünkü sunucu her fotoğrafı WebP olarak yeniden yazar.

- **Yükleme:** Yalnızca sunucu anahtarı yapar. Kullanıcının oturumuyla doğrudan yükleme kapalıdır; açık olsaydı denetlenmemiş dosya yüklenebilirdi.
- **Bağlama:** Öğrenci yalnızca kendi, 30 dakikadan yeni ve başka talepte kullanılmamış fotoğrafı talebine bağlayabilir. Bağ sonradan değişmez.
- **Okuma:** Talebi görebilen, fotoğrafını da görür. Storage RLS bunu `requests` tablosunun kuralıyla denetler.
- **Temizlik:** `public.stale_request_photos()` bir saatten eski ve talebe bağlı olmayan fotoğrafları verir. Sunucu bunları her yeni yüklemeden sonra siler. Dosyalar SQL ile değil Storage API ile silinir.
- **Kapanan talep:** Fotoğrafı kalır. Saklama süresi henüz belirlenmedi.

## Denetim kaydı

Kayıtları trigger yazar. `details`, eski ve yeni değeri `from` ve `to` olarak taşır.

| `action` | `record_id` |
|---|---|
| `request.status_changed`, `request.priority_changed`, `request.assignee_changed` | Talep |
| `profile.role_changed` | Rolü değişen kişi |

## Rol değiştirme

Uygulamada tek yol `public.change_user_role()` fonksiyonudur ve onu yalnızca sunucu çağırabilir. İşlemi yapanın admin olduğunu veritabanı da denetler; admin kendi rolünü değiştiremez.

İlk admini proje sahibi Supabase panelindeki SQL Editor'den bir kez atar. Bu değişiklik de denetim kaydına düşer, kişi alanı boş kalır:

```sql
update public.profiles set role = 'admin'
where id = (select id from auth.users where email = 'ADMİN_E_POSTASI');
```

## İndeksler

| İndeks | Sorgu |
|---|---|
| `requests (created_by, created_at desc)` | Öğrencinin talepleri |
| `requests (created_by, submission_id)`, benzersiz | Çift gönderimi engelleme |
| `requests (created_at desc)` | Personel listesi |
| `requests (status, created_at desc)` | Durum filtresi |
| `requests (assigned_to, created_at desc)`, atanmış olanlar | Personele atananlar |
| `requests (photo_id)`, benzersiz | Bir fotoğraf, bir talep |
| `request_photos (created_at)` | Temizlik |
| `request_photos (owner_id)` | Hesap silinince kişi alanını boşaltma |
| `request_comments (request_id, created_at)` | Talebin yorumları |
| `audit_log (record_id, created_at desc)` | Kaydın geçmişi |

## Yeni migration

1. `supabase/migrations/YYYYMMDDHHMMSS_kisa_ad.sql` dosyasını ekle. Uygulanmış bir migration'ı düzenleme; geri almak için de yeni migration yaz.
2. Yeni tabloda aynı dosyada RLS'yi aç, yetkileri geri al ve gerekenleri tek tek ver.
3. `npm test` çalıştır. Testler tüm migration'ları boş bir PostgreSQL 17'ye sırayla uygular.
4. Önce geliştirme projesine uygula ve `npm run db:check` ile denetle.

## Ortamlar

Geliştirme ve üretim iki ayrı Supabase projesidir. Geliştirme projesinin değerleri yalnızca `.env.local` dosyasında durur. Üretim projesi Faz 16'da açılır, değerleri Vercel'e girilir. Üretime önce geliştirmede denenmemiş migration uygulanmaz.
