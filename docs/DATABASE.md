# Veritabanı

Şemanın kaynağı `supabase/migrations/` klasörüdür. Panelden (Table Editor, SQL Editor) tablo değiştirilmez.

## Şema

```mermaid
erDiagram
    auth_users ||--o| profiles : "id"
    profiles |o--o{ requests : "created_by"
    profiles |o--o{ requests : "assigned_to"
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
        timestamptz created_at
        timestamptz updated_at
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
| Talep | Yorumları silinir, denetim kayıtları kalır |

Hesap silmek serbest metindeki kişisel veriyi temizlemez. Açıklama veya yorumda ad ya da telefon yazılmışsa ayrıca silinmesi gerekir.

## Kayıt

`auth.users` tablosuna satır eklenince `create_profile_after_signup` trigger'ı aynı işlemde profil açar. Rol her zaman `student` olur ve kayıt isteğindeki ek veriler okunmaz. Trigger hata verirse kayıt da geri alınır.

## Erişim

- Dört tabloda da RLS açık ve politika yok: `anon` ve `authenticated` hiçbir satıra erişemez. İzin veren politikalar ve gereken tablo yetkileri Faz 6'da eklenir.
- Tablo yetkileri de ayrıca geri alınmıştır. Yalnızca `service_role` erişir; `audit_log` için onun da yetkisi okuma ve eklemedir.

## İndeksler

| İndeks | Sorgu |
|---|---|
| `requests (created_by, created_at desc)` | Öğrencinin talepleri |
| `requests (created_at desc)` | Personel listesi |
| `requests (status, created_at desc)` | Durum filtresi |
| `requests (assigned_to, created_at desc)`, atanmış olanlar | Personele atananlar |
| `request_comments (request_id, created_at)` | Talebin yorumları |
| `audit_log (record_id, created_at desc)` | Kaydın geçmişi |

## Yeni migration

1. `supabase/migrations/YYYYMMDDHHMMSS_kisa_ad.sql` dosyasını ekle. Uygulanmış bir migration'ı düzenleme; geri almak için de yeni migration yaz.
2. Yeni tabloda aynı dosyada RLS'yi aç, yetkileri geri al ve gerekenleri tek tek ver.
3. `npm test` çalıştır. Testler tüm migration'ları boş bir PostgreSQL 17'ye sırayla uygular.
4. Önce geliştirme projesine uygula ve `npm run db:check` ile denetle.

## Ortamlar

Geliştirme ve üretim iki ayrı Supabase projesidir. Geliştirme projesinin değerleri yalnızca `.env.local` dosyasında durur. Üretim projesi Faz 16'da açılır, değerleri Vercel'e girilir. Üretime önce geliştirmede denenmemiş migration uygulanmaz.
