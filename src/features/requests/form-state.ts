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

export type CommentFormState = {
  /** Aynı kaldıkça tekrar gönderim ikinci yorum eklemez; yorum kaydedilince yenilenir. */
  submissionId: string;
  /** Hatada tekrar gösterilir. */
  body?: string;
  bodyError?: string;
  message?: string;
  sent?: true;
};

export type ChangeFormState = {
  message?: string;
  done?: true;
  /** Kaydedilemeyen seçim; formda yeniden gösterilir. */
  chosen?: string;
};
