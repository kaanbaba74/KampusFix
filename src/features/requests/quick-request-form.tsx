"use client";

import { useRouter } from "next/navigation";
import { useActionState, useId, useRef } from "react";
import { buttonClass } from "@/components/ui/button-class";
import { useResultFocus } from "@/components/ui/use-result-focus";
import { saveDraft } from "./draft-storage";
import { requestMessages } from "./messages";
import { RequestContentFields } from "./request-content-fields";
import { draftSchema, useDraft } from "./request-draft";
import { requestFieldErrors, type RequestField, type RequestFieldErrors } from "./schemas";

const names = Object.keys(draftSchema.shape) as (keyof typeof draftSchema.shape)[];
type State = { values?: Partial<Record<RequestField, string>>; fieldErrors?: RequestFieldErrors; message?: string };

/** Oturumsuz ziyaretçinin formu. Sunucuya hiçbir şey göndermez; yazılanı sekmede saklayıp girişe götürür. */
export function QuickRequestForm() {
  const id = useId();
  const form = useRef<HTMLFormElement>(null);
  const router = useRouter();
  const draft = useDraft();
  const [state, submit, pending] = useActionState((_state: State, data: FormData): State => {
    const values = Object.fromEntries(names.map((name) => [name, String(data.get(name) ?? "")]));
    const result = draftSchema.safeParse(values);
    if (!result.success) return { values, message: requestMessages.checkDraft, fieldErrors: requestFieldErrors(result.error) };
    if (!saveDraft(result.data)) return { values, message: requestMessages.draftNotSaved };
    router.push("/giris");
    return { values };
  }, {});
  useResultFocus(form, state, pending);

  const field = (name: RequestField) => {
    const error = state.fieldErrors?.[name];
    const saved = name === "priority" ? undefined : draft?.[name];
    return { id: `${id}-${name}`, name, required: true, defaultValue: state.values?.[name] ?? saved, errors: error ? [error] : undefined };
  };

  return (
    <form ref={form} action={submit} noValidate className="grid grid-cols-1 gap-5 md:grid-cols-2">
      {state.message && (
        <p role="alert" tabIndex={-1} data-message className="rounded-control border border-destructive p-3 text-destructive md:col-span-2">
          {state.message}
        </p>
      )}
      <RequestContentFields field={field} rows={4} />
      <div className="flex flex-col gap-3 md:col-span-2 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-muted-foreground">Göndermeden önce giriş yapman istenecek. Fotoğrafı girişten sonra ekleyebilirsin.</p>
        <button type="submit" disabled={pending} className={`${buttonClass} shrink-0 disabled:opacity-60`}>
          Devam et
        </button>
      </div>
    </form>
  );
}
