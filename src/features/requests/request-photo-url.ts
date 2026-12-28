import "server-only";
import { notFound } from "next/navigation";
import { z } from "zod";
import { requireRole } from "@/lib/auth";
import { logEvent } from "@/lib/log";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { photoBucket, photoFileName } from "./photo-storage";

const lifetimeSeconds = 60;

/** Talebin fotoğrafı için kısa ömürlü adres. Yetkisi olmayan da fotoğrafı olmayan da "bulunamadı" görür. */
export async function getRequestPhotoUrl(requestId: string) {
  const user = await requireRole("student", "staff", "admin");
  if (!z.uuid().safeParse(requestId).success) notFound();
  const supabase = await createSupabaseServerClient();
  let query = supabase.from("requests").select("photo_id").eq("id", requestId);
  if (user.role === "student") query = query.eq("created_by", user.id);
  const { data, error } = await query.limit(1).overrideTypes<{ photo_id: string | null }[], { merge: false }>();
  if (error) throw new Error(`Talep fotoğrafı okunamadı (${error.code || "bağlantı"})`);
  const photoId = data[0]?.photo_id;
  if (!photoId) notFound();

  // Kullanıcının oturumuyla imzalanır; Storage RLS aynı kuralı ayrıca uygular.
  const signed = await supabase.storage.from(photoBucket).createSignedUrl(photoFileName(photoId), lifetimeSeconds);
  if (signed.error) {
    logEvent("error", "photos.sign", { code: signed.error.name });
    notFound();
  }
  return signed.data.signedUrl;
}
