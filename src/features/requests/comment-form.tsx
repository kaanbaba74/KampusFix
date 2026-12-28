"use client";

import { useActionState, useEffect, useId, useRef, useState } from "react";
import { buttonClass } from "@/components/ui/button-class";
import { TextAreaField } from "@/components/ui/text-field";
import { addComment } from "./comment-actions";
import type { CommentFormState } from "./form-state";
import { commentMessages } from "./messages";
import { commentLimit, commentSchema } from "./schemas";

type Props = { requestId: string; submissionId: string; audience: string };

export function CommentForm({ requestId, submissionId, audience }: Props) {
  const id = useId();
  const form = useRef<HTMLFormElement>(null);
  const [state, submit, pending] = useActionState(addComment, { submissionId });
  const [clientProblem, setClientProblem] = useState<Pick<CommentFormState, "bodyError" | "message" | "sent"> | null>(null);
  const result = pending ? {} : (clientProblem ?? state);

  // Odak hatalı alana, yoksa sonuç mesajına gider; ekran okuyucu sonucu okur.
  useEffect(() => {
    if (pending || !(clientProblem ?? state).message) return;
    const target = form.current?.querySelector<HTMLElement>("[aria-invalid=true]");
    (target ?? form.current?.querySelector<HTMLElement>("[data-message]"))?.focus();
  }, [state, clientProblem, pending]);

  // Yalnızca hızlı geri bildirim içindir; asıl denetim sunucudadır.
  function check(event: React.FormEvent<HTMLFormElement>) {
    const body = commentSchema.shape.body.safeParse(new FormData(event.currentTarget).get("body"));
    if (body.success) return setClientProblem(null);
    event.preventDefault();
    setClientProblem({ message: commentMessages.checkBody, bodyError: body.error.issues[0].message });
  }

  return (
    <form ref={form} action={submit} onSubmit={check} noValidate className="flex max-w-2xl flex-col gap-4">
      {result.message && (
        <p
          role={result.sent ? "status" : "alert"}
          tabIndex={-1}
          data-message
          className={`rounded-control border p-3 ${result.sent ? "border-border bg-card text-card-foreground" : "border-destructive text-destructive"}`}
        >
          {result.message}
        </p>
      )}
      <input type="hidden" name="requestId" value={requestId} />
      <input type="hidden" name="submissionId" value={state.submissionId} />
      <TextAreaField
        id={`${id}-body`}
        name="body"
        required
        rows={3}
        label="Yorum yaz"
        hint={`${audience} En fazla ${commentLimit} karakter. Telefon veya kimlik numarası gibi kişisel bilgi yazma.`}
        defaultValue={state.body}
        errors={result.bodyError ? [result.bodyError] : undefined}
      />
      <button type="submit" disabled={pending} className={`${buttonClass} disabled:opacity-60 sm:self-start`}>
        {pending ? "Gönderiliyor…" : "Yorumu gönder"}
      </button>
    </form>
  );
}
