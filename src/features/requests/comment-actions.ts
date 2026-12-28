"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { errorCode, logEvent } from "@/lib/log";
import { isRateLimited } from "@/lib/rate-limit";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { CommentFormState } from "./form-state";
import { commentMessages } from "./messages";
import { getRequestDetail } from "./request-detail";
import { commentSchema } from "./schemas";

export async function addComment(_state: CommentFormState, formData: FormData): Promise<CommentFormState> {
  // "$ACTION" ile başlayanlar Next.js'in kendi form alanlarıdır.
  const fields = Object.fromEntries([...formData].filter(([name]) => !name.startsWith("$ACTION")));
  // Oturum, rol ve talebi görme yetkisi burada denetlenir; yetkisiz istek "bulunamadı" sayfasını açar.
  const { request, viewer } = await getRequestDetail(typeof fields.requestId === "string" ? fields.requestId : "");

  const id = z.uuid().safeParse(fields.submissionId);
  const submissionId = id.data ?? randomUUID();
  const typed = typeof fields.body === "string" ? fields.body.slice(0, 10_000) : undefined;
  const failed = (message: string, extra: Partial<CommentFormState> = {}): CommentFormState => ({
    submissionId,
    body: typed,
    message,
    ...extra,
  });
  const done = (): CommentFormState => {
    revalidatePath(`/panel/talepler/${request.id}`);
    return { submissionId: randomUUID(), sent: true, message: commentMessages.sent };
  };

  const input = commentSchema.safeParse(fields);
  if (!input.success) {
    if (input.error.issues.some(({ path }) => path[0] !== "body")) {
      logEvent("warn", "requests.addComment", { code: "unknown_field" });
      return failed(commentMessages.invalidForm);
    }
    return failed(commentMessages.checkBody, { bodyError: input.error.issues[0].message });
  }

  const { body } = input.data;
  const supabase = await createSupabaseServerClient();
  // Bu numarayla kayıtlı yorum aynı mı?
  const savedCopy = async () => {
    const { data } = await supabase
      .from("request_comments")
      .select("request_id, body")
      .eq("submission_id", submissionId)
      .limit(1);
    const saved = data?.[0];
    if (!saved) return null;
    return saved.request_id === request.id && saved.body === body ? "same" : "different";
  };
  // Son izinli gönderimin tekrarıysa yorum zaten kaydedilmiştir.
  const refuse = async (message: string) => ((await savedCopy()) === "same" ? done() : failed(message));

  if (request.status === "closed") return refuse(commentMessages.closed);
  if (await isRateLimited("addComment", viewer.id)) return refuse(commentMessages.tooMany);

  // Yazar yazılmaz; veritabanı oturumdan alır.
  const { error } = await supabase
    .from("request_comments")
    .insert({ request_id: request.id, body, submission_id: submissionId });
  if (!error) return done();
  if (error.code === "PT409") return failed(commentMessages.closed);
  if (error.code === "PT429") return failed(commentMessages.dailyLimit);
  if (error.code === "23505") {
    const copy = await savedCopy();
    if (copy === "same") return done();
    if (copy === "different") return failed(commentMessages.usedForm, { submissionId: randomUUID() });
  }
  logEvent("error", "requests.addComment", { code: errorCode(error) });
  return failed(commentMessages.unavailable);
}
