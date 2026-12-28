"use client";

import { useActionState, useId } from "react";
import { buttonClass } from "@/components/ui/button-class";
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
      {fields.map(({ name, label, autoComplete, hint }) => {
        const errors = state.fieldErrors?.[name];
        const describedBy = [hint && `${id}-${name}-ipucu`, errors && `${id}-${name}-hata`].filter(Boolean).join(" ");
        return (
          <div key={name} className="flex flex-col gap-1">
            <label htmlFor={`${id}-${name}`} className="font-medium">
              {label}
            </label>
            <input
              id={`${id}-${name}`}
              name={name}
              type={name}
              autoComplete={autoComplete}
              required
              defaultValue={name === "email" ? state.email : undefined}
              aria-invalid={errors ? true : undefined}
              aria-describedby={describedBy || undefined}
              className="min-h-touch w-full rounded-control border border-input bg-card px-3 text-card-foreground"
            />
            {hint && (
              <p id={`${id}-${name}-ipucu`} className="text-sm text-muted-foreground">
                {hint}
              </p>
            )}
            {errors && (
              <p id={`${id}-${name}-hata`} role="alert" className="text-sm text-destructive">
                {errors.join(" ")}
              </p>
            )}
          </div>
        );
      })}
      <button type="submit" disabled={pending} className={`${buttonClass} disabled:opacity-60`}>
        {pending ? "Gönderiliyor…" : submitLabel}
      </button>
    </form>
  );
}
