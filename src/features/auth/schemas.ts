import { z } from "zod";

export const minPasswordLength = 10;

const email = z
  .string({ error: "E-posta adresini yaz." })
  .trim()
  .toLowerCase()
  .max(254, { error: "E-posta adresi çok uzun." })
  .pipe(z.email({ error: "Geçerli bir e-posta adresi yaz (örnek: ad@okul.edu.tr)." }));

// Parola kırpılmaz. Üst sınır Supabase'in kullandığı bcrypt'ten gelir ve bayt olarak sayılır.
const newPassword = z
  .string({ error: "Parolanı yaz." })
  .min(minPasswordLength, { error: `Parola en az ${minPasswordLength} karakter olmalı.` })
  .refine((value) => new TextEncoder().encode(value).length <= 72, { error: "Parola çok uzun; daha kısa bir parola seç." });

// Girişte uzunluk kuralı söylenmez; yalnızca boş ve aşırı uzun değer elenir.
const currentPassword = z
  .string({ error: "Parolanı yaz." })
  .min(1, { error: "Parolanı yaz." })
  .max(1000, { error: "Parola çok uzun." });

export const passwordResetRequestSchema = z.object({ email });
export const newPasswordSchema = z.object({ password: newPassword });
export const signInSchema = z.object({ email, password: currentPassword });
export const signUpSchema = z.object({ email, password: newPassword });
