import { z } from "zod";

/** Adresteki sayfa numarası. Geçersiz değer hata vermez, ilk sayfaya döner. */
export const pageParam = z
  .string()
  .regex(/^[1-9]\d{0,3}$/)
  .transform(Number)
  .catch(1);
