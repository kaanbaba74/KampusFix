"use client";

import { useActionState, useId, useRef } from "react";
import { buttonClass } from "@/components/ui/button-class";
import { FocusedNotice } from "@/components/ui/focused-notice";
import { TextField } from "@/components/ui/text-field";
import { useResultFocus } from "@/components/ui/use-result-focus";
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
  submitClass = buttonClass,
  hidden = {},
  children,
}: {
  action: AuthFormAction;
  fields: AuthField[];
  submitLabel: string;
  submitClass?: string;
  hidden?: Record<string, string>;
  /** Alanların üstünde, formun içinde görünür. */
  children?: React.ReactNode;
}) {
  const id = useId();
  const form = useRef<HTMLFormElement>(null);
  const [state, submit, pending] = useActionState(action, {});
  useResultFocus(form, state, pending);

  if (state.done) return <FocusedNotice>{state.done}</FocusedNotice>;

  return (
    // Doğrulama sunucuda yapılır; tarayıcının kendi uyarıları yerine Türkçe mesajlar gösterilir.
    <form ref={form} action={submit} noValidate className="flex flex-col gap-4">
      {state.message && (
        <p role="alert" tabIndex={-1} data-message className="rounded-control border border-destructive p-3 text-destructive">
          {state.message}
        </p>
      )}
      {Object.entries(hidden).map(([name, value]) => (
        <input key={name} type="hidden" name={name} value={value} />
      ))}
      {children}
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
      <button type="submit" disabled={pending} className={`${submitClass} disabled:opacity-60`}>
        {pending ? "Gönderiliyor…" : submitLabel}
      </button>
    </form>
  );
}
