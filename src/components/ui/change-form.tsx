"use client";

import { useActionState, useEffect, useRef } from "react";

export type ChangeFormState = {
  message?: string;
  done?: true;
  /** Kaydedilemeyen seçim; formda yeniden gösterilir. */
  chosen?: string;
};

type Props = {
  action: (state: ChangeFormState, formData: FormData) => Promise<ChangeFormState>;
  /** İşlemin hangi kayda yapılacağı gibi gizli alanlar */
  fields: Record<string, string>;
  /** Aynı form sayfada tekrarlanıyorsa verilmez: yoksa ekran okuyucu her birini ayrı bölge sayar. */
  label?: string;
  onSubmit?: () => void;
  children: (state: ChangeFormState, pending: boolean) => React.ReactNode;
};

export function ChangeForm({ action, fields, label, onSubmit, children }: Props) {
  const message = useRef<HTMLParagraphElement>(null);
  const [state, submit, pending] = useActionState(action, {});

  // Odak sonuç mesajına gelir; ekran okuyucu sonucu okur.
  useEffect(() => {
    if (!pending && state.message) message.current?.focus();
  }, [state, pending]);

  return (
    <form action={submit} onSubmit={onSubmit} aria-label={label} className="flex flex-col items-start gap-3">
      {!pending && state.message && (
        <p
          ref={message}
          role={state.done ? "status" : "alert"}
          tabIndex={-1}
          className={`rounded-control border p-3 ${state.done ? "border-border" : "border-destructive text-destructive"}`}
        >
          {state.message}
        </p>
      )}
      {Object.entries(fields).map(([name, value]) => (
        <input key={name} type="hidden" name={name} value={value} />
      ))}
      {children(state, pending)}
    </form>
  );
}
