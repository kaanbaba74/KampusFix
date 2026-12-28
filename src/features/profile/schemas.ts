import { z } from "zod";

const length = (value: string) => [...value].length;

// Sınırlar profiles.full_name ile aynı. Boş bırakılan ad silinir (null).
export const profileSchema = z.object({
  fullName: z
    .string({ error: "Ad soyad metin olmalı." })
    .max(1000, { error: "Ad soyad en fazla 100 karakter olabilir." })
    .transform((value) => value.trim().replace(/ {2,}/g, " "))
    // Satır sonu, görünmez ve yazı yönünü değiştiren karakterler adı olduğundan farklı gösterebilir.
    .refine((value) => !/[\p{C}\p{Zl}\p{Zp}]/u.test(value), { error: "Ad soyadda geçersiz bir karakter var." })
    .refine((value) => value === "" || length(value) >= 2, { error: "Ad soyad en az 2 karakter olmalı." })
    .refine((value) => length(value) <= 100, { error: "Ad soyad en fazla 100 karakter olabilir." })
    .transform((value) => value || null),
});
