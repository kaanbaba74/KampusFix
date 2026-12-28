import type { RequestField, RequestFieldErrors } from "./schemas";

export type RequestFormState = {
  /** Aynı kaldıkça tekrar gönderim ikinci talep açmaz. */
  submissionId: string;
  /** Hatada tekrar gösterilir. */
  values?: Partial<Record<RequestField, string>>;
  fieldErrors?: RequestFieldErrors;
  photoError?: string;
  message?: string;
};
