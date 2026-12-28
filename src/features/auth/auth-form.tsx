"use client";

import { useActionState, useId } from "react";
import { buttonClass } from "@/components/ui/button-class";
import { TextField } from "@/components/ui/text-field";
import type { AuthFormAction } from "./form-state";

export type AuthField = {
  name: "email" | "password";
  label: string;
  autoComplete: "email" | "current-password" | "new-password";
  hint?: string;
};

export function AuthForm({
  action,
  fields,
  submitLabel,
  hidden = {},
}: {
  action: AuthFormAction;
  fields: AuthField[];
  submitLabel: string;
  hidden?: Record<string, string>;
}) {
  const id = useId();
  const [state, submit, pending] = useActionState(action, {});

  if (state.done) {
    return (
      <p role="status" className="rounded-card border border-border bg-card p-4 text-card-foreground">
        {state.done}
      </p>
    );
  }

  return (
    // Doğrulama sunucuda yapılır; tarayıcının kendi uyarıları yerine Türkçe mesajlar gösterilir.
    <form action={submit} noValidate className="flex flex-col gap-4">
      {state.message && (
        <p role="alert" className="rounded-control border border-destructive p-3 text-destructive">
          {state.message}
        </p>
      )}
      {Object.entries(hidden).map(([name, value]) => (
        <input key={name} type="hidden" name={name} value={value} />
      ))}
      {fields.map(({ name, label, autoComplete, hint }) => (
        <TextField
          key={name}
          id={`${id}-${name}`}
          name={name}
          type={name}
          label={label}
          hint={hint}
          autoComplete={autoComplete}
          required
          defaultValue={name === "email" ? state.email : undefined}
          errors={state.fieldErrors?.[name]}
        />
      ))}
      <button type="submit" disabled={pending} className={`${buttonClass} disabled:opacity-60`}>
        {pending ? "Gönderiliyor…" : submitLabel}
      </button>
    </form>
  );
}
