"use client";

import { useActionState, useEffect, useId, useRef, useState } from "react";
import { buttonClass } from "@/components/ui/button-class";
import { SelectField, TextAreaField, TextField } from "@/components/ui/text-field";
import { requestCategories, requestPriorities } from "@/lib/db-enums";
import { createRequest } from "./actions";
import type { RequestFormState } from "./form-state";
import { categoryLabels, priorityLabels } from "./labels";
import { requestMessages } from "./messages";
import { requestFieldErrors, requestFields, requestLimits, requestSchema, type RequestField } from "./schemas";

type Problem = Pick<RequestFormState, "fieldErrors" | "message">;

export function RequestForm({ submissionId }: { submissionId: string }) {
  const id = useId();
  const form = useRef<HTMLFormElement>(null);
  const [state, submit, pending] = useActionState(createRequest, { submissionId });
  const [clientProblem, setClientProblem] = useState<Problem | null>(null);
  const problem: Problem = pending ? {} : (clientProblem ?? state);

  // Hatada odak ilk hatalı alana, yoksa mesaja gider.
  useEffect(() => {
    if (pending || !(clientProblem ?? state).message) return;
    const target = form.current?.querySelector<HTMLElement>("[aria-invalid=true]");
    (target ?? form.current?.querySelector<HTMLElement>("[data-message]"))?.focus();
  }, [state, clientProblem, pending]);

  // Yalnızca hızlı geri bildirim içindir; asıl denetim sunucudadır.
  function check(event: React.FormEvent<HTMLFormElement>) {
    const data = new FormData(event.currentTarget);
    const result = requestSchema.safeParse(Object.fromEntries(requestFields.map((name) => [name, data.get(name)])));
    if (result.success) return setClientProblem(null);
    event.preventDefault();
    setClientProblem({ message: requestMessages.checkFields, fieldErrors: requestFieldErrors(result.error) });
  }

  const field = (name: RequestField) => {
    const error = problem.fieldErrors?.[name];
    return { id: `${id}-${name}`, name, required: true, defaultValue: state.values?.[name], errors: error ? [error] : undefined };
  };

  return (
    <form ref={form} action={submit} onSubmit={check} noValidate className="flex flex-col gap-4">
      {problem.message && (
        <p
          role="alert"
          tabIndex={-1}
          data-message
          className="rounded-control border border-destructive p-3 text-destructive"
        >
          {problem.message}
        </p>
      )}
      <input type="hidden" name="submissionId" value={state.submissionId} />
      <SelectField {...field("category")} label="Kategori" defaultValue={state.values?.category ?? ""}>
        <option value="">Kategori seç</option>
        {requestCategories.map((category) => (
          <option key={category} value={category}>
            {categoryLabels[category]}
          </option>
        ))}
      </SelectField>
      <TextField
        {...field("location")}
        type="text"
        label="Konum"
        hint="Bina, kat ve oda yaz. Örnek: A Blok, 2. kat, 214 numaralı oda"
        autoComplete="off"
        maxLength={requestLimits.location}
      />
      <TextField
        {...field("title")}
        type="text"
        label="Başlık"
        hint="Sorunu birkaç kelimeyle yaz. Örnek: Koridor lambası yanmıyor"
        autoComplete="off"
        maxLength={requestLimits.title}
      />
      <TextAreaField
        {...field("description")}
        label="Açıklama"
        hint={`En fazla ${requestLimits.description} karakter. Telefon veya kimlik numarası gibi kişisel bilgi yazma.`}
        rows={6}
      />
      <SelectField {...field("priority")} label="Öncelik" defaultValue={state.values?.priority ?? "normal"}>
        {requestPriorities.map((priority) => (
          <option key={priority} value={priority}>
            {priorityLabels[priority]}
          </option>
        ))}
      </SelectField>
      <button type="submit" disabled={pending} className={`${buttonClass} disabled:opacity-60`}>
        {pending ? "Gönderiliyor…" : "Talebi gönder"}
      </button>
    </form>
  );
}
