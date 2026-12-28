"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { after } from "next/server";
import { z } from "zod";
import { requireRole } from "@/lib/auth";
import { errorCode, logEvent } from "@/lib/log";
import { isRateLimited } from "@/lib/rate-limit";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { RequestFormState } from "./form-state";
import { requestMessages } from "./messages";
import { photoMessages } from "./photo-rules";
import { discardPhoto, isPhotoFrom, removeStalePhotos, storePhoto } from "./photo-storage";
import { cleanPhoto, readPhoto, type ReadPhoto } from "./process-photo";
import { requestFieldErrors, requestFields, requestSchema, type RequestInput } from "./schemas";

type Supabase = Awaited<ReturnType<typeof createSupabaseServerClient>>;

function typedValues(formData: FormData) {
  const values: RequestFormState["values"] = {};
  for (const name of requestFields) {
    const value = formData.get(name);
    if (typeof value === "string") values[name] = value.slice(0, 10_000);
  }
  return values;
}

// Dosya seçilmemişse tarayıcı ve Next.js boş, adsız bir dosya gönderir.
const isEmptyChoice = (value: File) => value.size === 0 && ["", "undefined"].includes(value.name);

// Bu numarayla kayıtlı talep varsa aynı içerikte ve aynı fotoğrafla mı?
async function findSavedCopy(
  supabase: Supabase,
  userId: string,
  submissionId: string,
  input: RequestInput,
  photo: ReadPhoto | null,
) {
  const { data } = await supabase
    .from("requests")
    .select([...requestFields, "photo_id"].join(","))
    .eq("created_by", userId)
    .eq("submission_id", submissionId)
    .limit(1)
    .overrideTypes<(RequestInput & { photo_id: string | null })[], { merge: false }>();
  const saved = data?.[0];
  if (!saved) return null;
  if (!requestFields.every((name) => saved[name] === input[name])) return "different";
  if (!saved.photo_id || !photo) return saved.photo_id || photo ? "different" : "same";
  return (await isPhotoFrom(saved.photo_id, photo.hash)) ? "same" : "different";
}

function finish(): never {
  revalidatePath("/panel", "layout");
  redirect("/panel/talepler?bildirim=talep-acildi");
}

export async function createRequest(_state: RequestFormState, formData: FormData): Promise<RequestFormState> {
  const user = await requireRole("student");
  // "$ACTION" ile başlayanlar Next.js'in kendi form alanlarıdır.
  const { submissionId: sentId, photo: sentPhoto, ...fields } = Object.fromEntries(
    [...formData].filter(([name]) => !name.startsWith("$ACTION")),
  );
  const id = z.uuid().safeParse(sentId);
  const submissionId = id.data ?? randomUUID();
  const failed = (message: string, extra: Partial<RequestFormState> = {}): RequestFormState => ({
    submissionId,
    values: typedValues(formData),
    message,
    ...extra,
  });

  if (typeof sentPhoto === "string") return failed(requestMessages.invalidForm);
  const photo = sentPhoto && !isEmptyChoice(sentPhoto) ? await readPhoto(sentPhoto) : null;
  const photoError = photo && "problem" in photo ? photo.problem : undefined;
  const input = requestSchema.safeParse(fields);
  if (!input.success) {
    if (input.error.issues.some(({ code }) => code === "unrecognized_keys")) {
      logEvent("warn", "requests.createRequest", { code: "unknown_field" });
      return failed(requestMessages.invalidForm);
    }
    return failed(requestMessages.checkFields, { fieldErrors: requestFieldErrors(input.error), photoError });
  }
  if (photo && "problem" in photo) return failed(requestMessages.checkFields, { photoError });
  if (!id.success) return failed(requestMessages.invalidForm);

  const supabase = await createSupabaseServerClient();
  const savedCopy = () => findSavedCopy(supabase, user.id, submissionId, input.data, photo);
  const limited = async (message: string) => {
    // Son izinli gönderimin tekrarıysa talep zaten açılmıştır.
    if ((await savedCopy()) === "same") finish();
    return failed(message);
  };
  let photoId: string | null = null;
  if (photo) {
    // Görüntüyü açmak pahalıdır; sayaç ondan önce gelir.
    if (await isRateLimited("uploadPhoto", user.id)) return limited(requestMessages.tooManyPhotos);
    const content = await cleanPhoto(photo);
    if (!content) return failed(requestMessages.checkFields, { photoError: photoMessages.unreadable });
    if (await isRateLimited("createRequest", user.id)) return limited(requestMessages.tooManyRequests);
    after(removeStalePhotos);
    photoId = await storePhoto(user.id, content, photo.hash);
    if (!photoId) return failed(requestMessages.photoUnavailable);
  } else if (await isRateLimited("createRequest", user.id)) {
    return limited(requestMessages.tooManyRequests);
  }

  // Sahip, durum ve atama yazılmaz: sahibi veritabanı oturumdan alır, diğerleri varsayılandır.
  const { error } = await supabase.from("requests").insert({ ...input.data, submission_id: submissionId, photo_id: photoId });
  if (!error) finish();
  // Kod yoksa yanıt kaybolmuştur ve talep açılmış olabilir; fotoğrafa o zaman dokunulmaz.
  if (photoId && error.code) await discardPhoto(photoId);
  if (error.code === "PT429") return failed(requestMessages.dailyLimit);
  if (error.code === "23505") {
    const copy = await savedCopy();
    if (copy === "same") finish();
    if (copy === "different") return failed(requestMessages.usedForm, { submissionId: randomUUID() });
  }
  logEvent("error", "requests.createRequest", { code: errorCode(error) });
  return failed(requestMessages.unavailable);
}
