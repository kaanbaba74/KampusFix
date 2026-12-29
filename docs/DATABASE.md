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
    profiles ||--o{ notifications : "recipient_id"
    requests ||--o{ notifications : "request_id"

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
        uuid submission_id "formun gönderim numarası, boş olabilir"
        timestamptz created_at
    }
    notifications {
        uuid id PK
        uuid recipient_id FK
        notification_kind kind
        uuid request_id FK
        request_status new_status "yalnızca durum bildiriminde"
        boolean is_read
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
| `notification_kind` | `request_status_changed`, `request_assigned` | yok, zorunlu |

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
| Auth kullanıcısı | Profili ve bildirimleri silinir |
| Profil | Talepleri, yorumları ve denetim kayıtları kalır; kişi alanı boşalır |
| Talep | Yorumları ve bildirimleri silinir, denetim kayıtları kalır, fotoğrafı sonraki temizlikte silinir |

Hesap silmek serbest metindeki ve fotoğraftaki kişisel veriyi temizlemez. Açıklama veya yorumda ad ya da telefon yazılmışsa ayrıca silinmesi gerekir.

## Kayıt

`auth.users` tablosuna satır eklenince `create_profile_after_signup` trigger'ı aynı işlemde profil açar. Rol her zaman `student` olur ve kayıt isteğindeki ek veriler okunmaz. Trigger hata verirse kayıt da geri alınır.

## Erişim

Bütün tablolarda RLS açık. Burada yazmayan her işlem reddedilir. `anon` (giriş yapmamış) hiçbir tabloya erişemez.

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
| `notifications` | Okuma | kendisininkiler (atama hariç) | kendisininkiler | kendisininkiler |
| | Güncelleme | kendi `is_read` alanı | kendi `is_read` alanı | kendi `is_read` alanı |
| | Ekleme, silme | yok | yok | yok |
| `request_photos` | Hepsi | yok | yok | yok |
| Fotoğraf dosyası | Okuma | kendi taleplerindekiler | hepsi | hepsi |
| | Ekleme, güncelleme, silme | yok | yok | yok |

- **Satır:** Hangi satıra erişileceğine RLS politikası karar verir. Rol, token'dan değil `profiles` tablosundan okunur (`private.current_user_role()`).
- **Alan:** Hangi alanın yazılacağına kolon yetkisi karar verir. `created_by` ve `author_id` istekte gönderilirse istek reddedilir; değerleri oturumdan yazılır.
- **Çift gönderim:** Bir kullanıcı aynı `submission_id` ile ikinci talep açamaz (benzersiz indeks, hata `23505`).
- **Günlük sınır:** Bir kullanıcı kendi oturumuyla 24 saatte en çok 20 talep açar (trigger, hata `PT429`). Uygulamanın kısa süreli sınırı bundan ayrıdır; ayrıntısı `docs/SECURITY.md` içindedir. Sunucu anahtarı sınıra girmez.
- **Yorum:** Aynı kişi aynı `submission_id` ile ikinci yorum ekleyemez (`23505`). Kapalı talebe kimse yorum yazamaz (`PT409`). Öğrenci 24 saatte en çok 100 yorum yazar (`PT429`).
- **Kişi numarası:** `requests.assigned_to` ve `request_comments.author_id` kullanıcı oturumuyla okunamaz; öğrenci personeli ayırt edemesin diye. Kolon yetkisi role göre ayrılamadığı için bu personel ve admin oturumunda da geçerlidir. Personel atanan kişiyi aşağıdaki iki fonksiyondan alır.
- **Atama:** Talep yalnızca `staff` veya `admin` rolündeki kişiye atanabilir.
- **Sunucu anahtarı (`service_role`):** RLS'yi atlar. Yine de `profiles` tablosuna yazamaz, `audit_log` kayıtlarını değiştiremez ve silemez, `notifications` tablosuna hiç erişemez.
- Yetki veya politika eklenince `tests/db/security.test.ts` içindeki liste de değiştirilir.

## Durum geçişleri

İzinli geçişler `private.request_status_transitions` tablosundadır; uygulamadaki karşılığı `src/features/requests/status-transitions.ts`, test ikisini karşılaştırır. Başka geçiş `23514` hatası alır; sunucu anahtarı ve SQL Editor için de böyledir.

| Şu anki durum | Geçebileceği durum |
|---|---|
| `new` | `progress`, `closed` |
| `progress` | `resolved`, `closed` |
| `resolved` | `progress`, `closed` |
| `closed` | `progress` (yanlış kapatmayı düzeltmek için) |

## Yorum ve geçmiş okuma

Uygulama bunları tablolardan değil iki fonksiyondan okur. İkisi de talebi göremeyene boş döner, yeniden eskiye sıralar ve bir istekte en çok 51 satır verir.

| Fonksiyon | `student` | `staff` | `admin` |
|---|---|---|---|
| `get_request_comments` | yazar "kendisi" veya "ekip", ad yok | ek olarak çalışanların adı | herkesin adı |
| `get_request_history` | yalnızca durum değişikliği, ad yok | `student` ile aynı, kendi işlemi "kendisi" | durum, öncelik ve atama, kişi adıyla |

Hesabı silinen personel öğrenciye yine "ekip" görünür. Personele özel not yoktur: her yorumu talebin sahibi de görür.

## Personelin talep okuması

İki fonksiyon da rolü `profiles` tablosundan denetler; `staff` ve `admin` dışındakine boş döner, `anon` çağıramaz.

| Fonksiyon | Verdiği |
|---|---|
| `get_team_requests` | Durum, kategori, öncelik ve atanan süzgeçli liste; yeniden eskiye, bir istekte en çok 51 satır. Talep sahibinin kimliği gelmez |
| `get_request_assignee` | Talebin atandığı kişinin kimliği ve adı |

Atanan kişi artık çalışan değilse adını yalnızca yönetici görür. `get_team_requests` her çağrıda yeniden planlanır (`force_custom_plan`), böylece boş süzgeçler plandan düşer ve dolu olanın indeksi kullanılabilir.

**Çakışma:** Durum ve öncelik `where` koşulundaki eski değerle, atama `updated_at` ile karşılaştırılarak yazılır. Satır bulunamazsa talep bu arada değişmiştir ve hiçbir şey yazılmaz.

## Fotoğraflar

Dosyalar private `request-photos` deposunda durur; adı `request_photos.id` değerinden gelir (`<id>.webp`). Depo yalnızca WebP ve en çok 3 MB kabul eder, çünkü sunucu her fotoğrafı WebP olarak yeniden yazar.

- **Yükleme:** Yalnızca sunucu anahtarı yapar. Kullanıcının oturumuyla doğrudan yükleme kapalıdır; açık olsaydı denetlenmemiş dosya yüklenebilirdi.
- **Bağlama:** Öğrenci yalnızca kendi, 30 dakikadan yeni ve başka talepte kullanılmamış fotoğrafı talebine bağlayabilir. Bağ sonradan değişmez.
- **Okuma:** Talebi görebilen, fotoğrafını da görür. Storage RLS bunu `requests` tablosunun kuralıyla denetler.
- **Temizlik:** `public.stale_request_photos()` bir saatten eski ve talebe bağlı olmayan fotoğrafları verir. Sunucu bunları her yeni yüklemeden sonra siler. Dosyalar SQL ile değil Storage API ile silinir.
- **Saklama süresi:** Talep kapandıktan 90 gün sonra fotoğraf kalıcı olarak silinir; talep, yorumlar ve geçmiş kalır. `public.release_expired_photos()` fotoğrafı talepten ayırır, sunucu dosyayı siler. Kapanış günü denetim kaydından okunur; yeniden açılan talepte süre son kapanışla baştan başlar. Bunu Vercel her gün `/bakim` adresini çağırarak yapar.

## Bildirimler

Bildirimi yalnızca `requests_notify_change` trigger'ı yazar. Alıcı istekten değil talepten alınır.

| Değişen | Bildirim kime gider |
|---|---|
| Durum | Talebin sahibine |
| Atanan kişi | Yeni atanan kişiye; atama kaldırılınca kimseye |

- Kişi kendi işlemi için bildirim almaz. Öncelik değişikliği bildirilmez.
- Bildirimde işlemi yapan kişi yazmaz. Talebin başlığı kaydedilmez, okunurken `requests` tablosunun kendi kuralıyla gelir.
- Personellikten çıkan kişi eski atama bildirimlerini göremez.
- Eski bildirimler silinmez; saklama süresi henüz belirlenmedi.

## Denetim kaydı

Kayıtları trigger yazar. `details`, eski ve yeni değeri `from` ve `to` olarak taşır.

| `action` | `record_id` |
|---|---|
| `request.status_changed`, `request.priority_changed`, `request.assignee_changed` | Talep |
| `profile.role_changed` | Rolü değişen kişi |

Kayıtta ad, e-posta veya talep metni tutulmaz; yalnızca kimlik numarası ve değişen değer vardır. Yönetim ekranı `get_audit_log` ile okur: işlem, kişi ve gün süzgeci (Türkiye saati, son gün dahil), bir istekte en çok 51 satır. Adlar ve başlıklar okunurken bulunur. Fonksiyon RLS'ye tabidir; yönetici dışındakine boş döner.

## Kullanıcı listesi

`get_users` yalnızca yöneticiye ad, e-posta, e-posta onayı, rol ve kayıt tarihi verir; rolü kendi içinde denetler, bir istekte en çok 51 satır döner. E-posta gereklidir, çünkü adı kişi kendisi yazar ve bir başkasının adını yazabilir.

## Rol değiştirme

Uygulamada tek yol `public.change_user_role()` fonksiyonudur ve onu yalnızca sunucu çağırabilir. İşlemi yapanın admin olduğunu veritabanı da denetler; admin kendi rolünü değiştiremez. Yöneticinin ekranda gördüğü rol de gönderilir; rol bu arada değiştiyse yazılmaz (`PT409`). E-postası onaylanmamış hesaba personel veya yönetici yetkisi verilmez (`PT412`).

İlk admini proje sahibi Supabase panelindeki SQL Editor'den bir kez atar (adımlar `docs/YAYIN.md` içinde). Bu değişiklik de denetim kaydına düşer, kişi alanı boş kalır:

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
| `requests (created_at desc)`, atanmamış olanlar | Atanmamış talepler |
| `requests (category, created_at desc)` | Kategori filtresi |
| `requests (priority, created_at desc)` | Öncelik filtresi |
| `requests (photo_id)`, benzersiz | Bir fotoğraf, bir talep |
| `request_photos (created_at)` | Temizlik |
| `request_photos (owner_id)` | Hesap silinince kişi alanını boşaltma |
| `request_comments (request_id, created_at)` | Talebin yorumları |
| `request_comments (author_id, submission_id)`, benzersiz | Çift gönderimi engelleme, günlük sayım |
| `audit_log (record_id, created_at desc)` | Kaydın geçmişi |
| `audit_log (created_at desc)`, `(action, created_at desc)`, `(actor_id, created_at desc)` | Denetim kaydı ekranı ve süzgeçleri |
| `profiles (created_at desc)`, `(role, created_at desc)` | Kullanıcı listesi ve rol süzgeci |
| `notifications (recipient_id, created_at desc)` | Bildirim listesi |
| `notifications (recipient_id)`, okunmamış olanlar | Menüdeki sayı |

## Yeni migration

1. `supabase/migrations/YYYYMMDDHHMMSS_kisa_ad.sql` dosyasını ekle. Uygulanmış bir migration'ı düzenleme; geri almak için de yeni migration yaz.
2. Yeni tabloda aynı dosyada RLS'yi aç, yetkileri geri al ve gerekenleri tek tek ver.
3. `npm test` çalıştır. Testler tüm migration'ları boş bir PostgreSQL 17'ye sırayla uygular.
4. Önce geliştirme projesine uygula ve `npm run db:check` ile denetle.

## Ortamlar

Geliştirme ve üretim iki ayrı Supabase projesidir. Geliştirme projesinin değerleri yalnızca `.env.local` dosyasında durur. Üretim projesi Faz 16'da açılır, değerleri Vercel'e girilir. Üretime önce geliştirmede denenmemiş migration uygulanmaz.
