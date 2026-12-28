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

export const signUpSchema = z.object({ email, password: newPassword });
