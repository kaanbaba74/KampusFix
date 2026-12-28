type TextFieldProps = Omit<React.ComponentProps<"input">, "id" | "className"> & {
  id: string;
  label: string;
  hint?: string;
  errors?: string[];
};

export function TextField({ id, label, hint, errors, ...input }: TextFieldProps) {
  const describedBy = [hint && `${id}-ipucu`, errors && `${id}-hata`].filter(Boolean).join(" ");
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className="font-medium">
        {label}
      </label>
      <input
        {...input}
        id={id}
        aria-invalid={errors ? true : undefined}
        aria-describedby={describedBy || undefined}
        className="min-h-touch w-full rounded-control border border-input bg-card px-3 text-card-foreground"
      />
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
