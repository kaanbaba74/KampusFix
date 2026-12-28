"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireRole } from "@/lib/auth";
import { isRateLimited } from "@/lib/rate-limit";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { RequestFormState } from "./form-state";
import { requestMessages } from "./messages";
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

// Bu numarayla kayıtlı talep varsa aynı içerikte mi?
async function findSavedCopy(supabase: Supabase, userId: string, submissionId: string, input: RequestInput) {
  const { data } = await supabase
    .from("requests")
    .select(requestFields.join(","))
    .eq("created_by", userId)
    .eq("submission_id", submissionId)
    .limit(1)
    .overrideTypes<RequestInput[], { merge: false }>();
  const saved = data?.[0];
  if (!saved) return null;
  return requestFields.every((name) => saved[name] === input[name]) ? "same" : "different";
}

function finish(): never {
  revalidatePath("/panel", "layout");
  redirect("/panel/talepler?bildirim=talep-acildi");
}

export async function createRequest(_state: RequestFormState, formData: FormData): Promise<RequestFormState> {
  const user = await requireRole("student");
  // "$ACTION" ile başlayanlar Next.js'in kendi form alanlarıdır.
  const { submissionId: sentId, ...fields } = Object.fromEntries(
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

  const input = requestSchema.safeParse(fields);
  if (!input.success) {
    if (input.error.issues.some(({ code }) => code === "unrecognized_keys")) {
      console.error("[requests] createRequest: formda olmayan alan reddedildi");
      return failed(requestMessages.invalidForm);
    }
    return failed(requestMessages.checkFields, { fieldErrors: requestFieldErrors(input.error) });
  }
  if (!id.success) return failed(requestMessages.invalidForm);

  const supabase = await createSupabaseServerClient();
  const savedCopy = () => findSavedCopy(supabase, user.id, submissionId, input.data);
  if (await isRateLimited("createRequest", user.id)) {
    // Son izinli gönderimin tekrarıysa talep zaten açılmıştır.
    if ((await savedCopy()) === "same") finish();
    return failed(requestMessages.tooManyRequests);
  }

  // Sahip, durum ve atama yazılmaz: sahibi veritabanı oturumdan alır, diğerleri varsayılandır.
  const { error } = await supabase.from("requests").insert({ ...input.data, submission_id: submissionId });
  if (!error) finish();
  if (error.code === "PT429") return failed(requestMessages.dailyLimit);
  if (error.code === "23505") {
    const copy = await savedCopy();
    if (copy === "same") finish();
    if (copy === "different") return failed(requestMessages.usedForm, { submissionId: randomUUID() });
  }
  console.error(`[requests] createRequest: ${error.code || "bağlantı"}`);
  return failed(requestMessages.unavailable);
}
