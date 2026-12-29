import "server-only";
import { logEvent } from "@/lib/log";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

export const photoBucket = "request-photos";
export const photoFileName = (id: string) => `${id}.webp`;

// Depoya yalnızca sunucu anahtarı yazar. Bu dosyadaki fonksiyonlar rol denetiminden sonra çağrılır ve hata fırlatmaz.
const files = (admin: ReturnType<typeof createSupabaseAdminClient>) => admin.storage.from(photoBucket);

function logFailure(step: string, error: unknown) {
  const code = error && typeof error === "object" && "code" in error ? String(error.code ?? "") : "";
  logEvent("error", `photos.${step}`, { code: code || (error instanceof Error ? error.name : "baglanti") });
}

/**
 * Temizlenmiş fotoğrafı saklar ve kimliğini döner; olmazsa null döner. Kayıt dosyadan önce açılır:
 * işlem nerede kesilirse kesilsin dosya, kaydı üzerinden bulunup silinebilir.
 */
export async function storePhoto(ownerId: string, content: Buffer, sourceHash: string): Promise<string | null> {
  try {
    const admin = createSupabaseAdminClient();
    const { data, error } = await admin
      .from("request_photos")
      .insert({ owner_id: ownerId, source_hash: sourceHash })
      .select("id")
      .single<{ id: string }>();
    if (error) throw error;
    const upload = await files(admin).upload(photoFileName(data.id), content, {
      contentType: "image/webp",
      cacheControl: "60",
    });
    // Yanıtı kaybolan yükleme sonradan tamamlanabilir; bu yüzden burada silinmez, removeStalePhotos'a kalır.
    if (upload.error) throw upload.error;
    return data.id;
  } catch (error) {
    logFailure("store", error);
    return null;
  }
}

async function remove(admin: ReturnType<typeof createSupabaseAdminClient>, ids: string[]) {
  const removed = await files(admin).remove(ids.map(photoFileName));
  // Dosya silinemediyse kayıt kalır ve sonraki temizlik yeniden dener.
  if (removed.error) throw removed.error;
  const { error } = await admin.from("request_photos").delete().in("id", ids);
  if (error) throw error;
}

/** Talebi kaydedilemeyen fotoğrafı hemen siler. */
export async function discardPhoto(id: string) {
  try {
    const admin = createSupabaseAdminClient();
    const { data, error } = await admin.from("requests").select("id").eq("photo_id", id).limit(1);
    if (error) throw error;
    if (data.length === 0) await remove(admin, [id]);
  } catch (error) {
    logFailure("discard", error);
  }
}

// Veritabanı bir çağrıda en çok bu kadar sahipsiz fotoğraf verir.
const batchSize = 20;

async function removeStaleBatch(admin: ReturnType<typeof createSupabaseAdminClient>) {
  const { data, error } = await admin.rpc("stale_request_photos");
  if (error) throw error;
  const ids: string[] = data ?? [];
  if (ids.length > 0) await remove(admin, ids);
  return ids.length;
}

/** Yarım kalmış yüklemeleri ve talebi silinmiş fotoğrafları siler. */
export async function removeStalePhotos() {
  try {
    await removeStaleBatch(createSupabaseAdminClient());
  } catch (error) {
    logFailure("cleanup", error);
  }
}

/** Günlük bakım: 90 gün önce kapanan taleplerin fotoğraflarını ve sahipsiz dosyaları siler. Kalan olursa ertesi gün sürer. */
export async function removeExpiredPhotos(): Promise<boolean> {
  try {
    const admin = createSupabaseAdminClient();
    const { data: released, error } = await admin.rpc("release_expired_photos");
    if (error) throw error;
    let removed = 0;
    for (let batch = 0; batch < 10; batch++) {
      const count = await removeStaleBatch(admin);
      removed += count;
      if (count < batchSize) break;
    }
    logEvent("info", "photos.maintenance", { released: Number(released), removed });
    return true;
  } catch (error) {
    logFailure("maintenance", error);
    return false;
  }
}

export async function isPhotoFrom(id: string, sourceHash: string) {
  try {
    const { data, error } = await createSupabaseAdminClient()
      .from("request_photos")
      .select("source_hash")
      .eq("id", id)
      .limit(1)
      .overrideTypes<{ source_hash: string }[], { merge: false }>();
    if (error) throw error;
    return data[0]?.source_hash === sourceHash;
  } catch (error) {
    logFailure("compare", error);
    return false;
  }
}
