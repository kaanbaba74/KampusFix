import type { z } from "zod";

export type AuthFormState = {
  /** Hatada tekrar gösterilir. Parola hiçbir zaman geri gönderilmez. */
  email?: string;
  fieldErrors?: Record<string, string[] | undefined>;
  message?: string;
  /** Dolu ise form yerine bu metin gösterilir. */
  done?: string;
};

export type AuthFormAction = (state: AuthFormState, formData: FormData) => Promise<AuthFormState>;

function typedEmail(formData: FormData) {
  const value = formData.get("email");
  return typeof value === "string" ? value.slice(0, 254) : undefined;
}

export function invalidForm(formData: FormData, error: z.ZodError): AuthFormState {
  const fieldErrors: Record<string, string[]> = {};
  for (const issue of error.issues) (fieldErrors[String(issue.path[0])] ??= []).push(issue.message);
  return { email: typedEmail(formData), fieldErrors };
}

export function failedForm(formData: FormData, message: string): AuthFormState {
  return { email: typedEmail(formData), message };
}
