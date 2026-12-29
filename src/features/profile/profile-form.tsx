"use client";

import { useActionState, useId, useRef } from "react";
import { buttonClass } from "@/components/ui/button-class";
import { TextField } from "@/components/ui/text-field";
import { useResultFocus } from "@/components/ui/use-result-focus";
import { updateProfile } from "./actions";

export function ProfileForm({ fullName }: { fullName: string }) {
  const id = useId();
  const form = useRef<HTMLFormElement>(null);
  const [state, submit, pending] = useActionState(updateProfile, {});
  useResultFocus(form, state, pending);
  return (
    <form ref={form} action={submit} noValidate className="flex flex-col gap-4 rounded-card border border-border bg-card p-5 text-card-foreground shadow-sm">
      {state.message && (
        <p role="alert" tabIndex={-1} data-message className="rounded-control border border-destructive p-3 text-destructive">
          {state.message}
        </p>
      )}
      <TextField
        id={id}
        name="fullName"
        type="text"
        label="Ad soyad (isteğe bağlı)"
        hint="Boş bırakıp kaydedersen adın silinir."
        autoComplete="name"
        defaultValue={state.fullName ?? fullName}
        errors={state.errors}
      />
      <button type="submit" disabled={pending} className={`${buttonClass} disabled:opacity-60 md:self-start`}>
        {pending ? "Kaydediliyor…" : "Kaydet"}
      </button>
      {state.saved && !pending && (
        <p role="status" tabIndex={-1} data-message className="rounded-control border border-border p-3">
          Profilin kaydedildi.
        </p>
      )}
    </form>
  );
}
