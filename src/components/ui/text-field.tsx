type FieldProps = { id: string; label: string; hint?: string; errors?: string[] };
type ControlProps<Tag extends "input" | "textarea" | "select"> = FieldProps &
  Omit<React.ComponentProps<Tag>, "id" | "className">;

const controlClass = "min-h-touch w-full rounded-control border border-input bg-card px-3 text-card-foreground";

function describe({ id, hint, errors }: FieldProps) {
  const describedBy = [hint && `${id}-ipucu`, errors && `${id}-hata`].filter(Boolean).join(" ");
  return { id, "aria-invalid": errors ? true : undefined, "aria-describedby": describedBy || undefined };
}

function Field({ id, label, hint, errors, children }: FieldProps & { children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className="text-sm font-semibold">
        {label}
      </label>
      {children}
      {hint && (
        <p id={`${id}-ipucu`} className="text-sm text-muted-foreground">
          {hint}
        </p>
      )}
      {errors && (
        <p id={`${id}-hata`} role="alert" className="text-sm text-destructive">
          {errors.join(" ")}
        </p>
      )}
    </div>
  );
}

export function TextField({ id, label, hint, errors, ...input }: ControlProps<"input">) {
  const field = { id, label, hint, errors };
  return (
    <Field {...field}>
      <input {...input} {...describe(field)} className={input.type === "file" ? `${controlClass} py-2` : controlClass} />
    </Field>
  );
}

export function TextAreaField({ id, label, hint, errors, ...textarea }: ControlProps<"textarea">) {
  const field = { id, label, hint, errors };
  return (
    <Field {...field}>
      <textarea {...textarea} {...describe(field)} className={`${controlClass} py-2`} />
    </Field>
  );
}

export function SelectField({ id, label, hint, errors, ...select }: ControlProps<"select">) {
  const field = { id, label, hint, errors };
  return (
    <Field {...field}>
      {/* key: React, form gönderilince seçimi ilk değere döndürür; yeni varsayılan ancak yeniden kurulunca uygulanır. */}
      <select key={String(select.defaultValue)} {...select} {...describe(field)} className={controlClass} />
    </Field>
  );
}
