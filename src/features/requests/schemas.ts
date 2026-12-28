import { z } from "zod";
import { requestCategories, requestPriorities } from "@/lib/db-enums";

// Bu şema tarayıcıda da çalışır. Zod'un hızlandırıcısı `new Function` dener; CSP bunu engellediği için kapalı.
z.config({ jitless: true });

const length = (value: string) => [...value].length;
// Denetim karakterleri ve yazı yönünü değiştirenler metni olduğundan farklı gösterebilir. Emoji birleştiricileri serbest.
const unsafeCharacter = /[\p{Cc}\p{Cs}\p{Zl}\p{Zp}\u200e\u200f\u202a-\u202e\u2066-\u2069]/u;

type TextRule = { name: string; missing: string; min: number; max: number; multiline?: boolean };

// Sınırlar public.requests tablosuyla aynı; uzunluk PostgreSQL gibi karakter olarak sayılır.
const text = ({ name, missing, min, max, multiline }: TextRule) =>
  z
    .string({ error: missing })
    .max(max * 5, { error: `${name} en fazla ${max} karakter olabilir.`, abort: true })
    .transform((value) => (multiline ? value.replace(/\r\n?/g, "\n") : value.replace(/ {2,}/g, " ")).trim())
    .superRefine((value, context) => {
      const fail = (message: string) => context.addIssue({ code: "custom", message });
      const visible = multiline ? value.replace(/[\n\t]/g, " ") : value;
      if (value === "") fail(missing);
      else if (unsafeCharacter.test(visible)) fail(`${name} alanında geçersiz bir karakter var. Metni elle yazmayı dene.`);
      else if (length(value) < min) fail(`${name} en az ${min} karakter olmalı.`);
      else if (length(value) > max) fail(`${name} en fazla ${max} karakter olabilir (şu an ${length(value)}).`);
      else if (!/[\p{L}\p{N}]/u.test(value)) fail(`${name} en az bir harf veya rakam içermeli.`);
    });

export const requestLimits = { title: 120, location: 120, description: 2000 };

// Fazladan alan (created_by, status, assigned_to...) gelirse istek tümden reddedilir.
export const requestSchema = z.strictObject({
  category: z.enum(requestCategories, { error: "Listeden bir kategori seç." }),
  location: text({ name: "Konum", missing: "Sorunun nerede olduğunu yaz.", min: 2, max: requestLimits.location }),
  title: text({ name: "Başlık", missing: "Kısa bir başlık yaz.", min: 5, max: requestLimits.title }),
  description: text({
    name: "Açıklama",
    missing: "Sorunu kısaca anlat.",
    min: 10,
    max: requestLimits.description,
    multiline: true,
  }),
  priority: z.enum(requestPriorities, { error: "Listeden bir öncelik seç." }),
});

export const commentLimit = 1000;

// Fazladan alan (author_id, created_at...) gelirse istek tümden reddedilir.
export const commentSchema = z.strictObject({
  requestId: z.uuid(),
  submissionId: z.uuid(),
  body: text({ name: "Yorum", missing: "Yorumunu yaz.", min: 1, max: commentLimit, multiline: true }),
});

export type RequestInput = z.infer<typeof requestSchema>;
export type RequestField = keyof RequestInput;
export const requestFields = Object.keys(requestSchema.shape) as RequestField[];
export type RequestFieldErrors = Partial<Record<RequestField, string>>;

/** Her alan için ilk hata. Alanlara bağlı olmayan sorunlar (izinsiz alan) burada yer almaz. */
export function requestFieldErrors(error: z.ZodError): RequestFieldErrors {
  const errors: RequestFieldErrors = {};
  for (const { path, message } of error.issues) {
    const field = requestFields.find((name) => name === path[0]);
    if (field) errors[field] ??= message;
  }
  return errors;
}
