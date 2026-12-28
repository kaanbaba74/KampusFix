import { z } from "zod";

export type DetailPages = { comments: number; history: number };

const page = z
  .string()
  .regex(/^[1-9]\d{0,3}$/)
  .transform(Number)
  .catch(1);
// Geçersiz değer hata vermez, ilk sayfaya döner.
const searchParamsSchema = z.object({ yorumlar: page, gecmis: page });

export function parseDetailPages(searchParams: unknown): DetailPages {
  const { yorumlar, gecmis } = searchParamsSchema.parse(searchParams);
  return { comments: yorumlar, history: gecmis };
}

export function requestDetailHref(id: string, { comments = 1, history = 1 }: Partial<DetailPages> = {}) {
  const params = new URLSearchParams();
  if (comments > 1) params.set("yorumlar", String(comments));
  if (history > 1) params.set("gecmis", String(history));
  const query = params.toString();
  return `/panel/talepler/${id}${query && `?${query}`}`;
}
