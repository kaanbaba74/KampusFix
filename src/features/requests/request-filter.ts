import { z } from "zod";
import { requestStatuses, type RequestStatus } from "@/lib/db-enums";

export type RequestFilter = { status?: RequestStatus; page: number };

// Adreste yalnızca bu iki değer okunur. Geçersiz değer hata vermez, varsayılana döner.
const searchParamsSchema = z.object({
  durum: z.enum(requestStatuses).optional().catch(undefined),
  sayfa: z
    .string()
    .regex(/^[1-9]\d{0,3}$/)
    .transform(Number)
    .catch(1),
});

export function parseRequestFilter(searchParams: unknown): RequestFilter {
  const { durum, sayfa } = searchParamsSchema.parse(searchParams);
  return { status: durum, page: sayfa };
}

export function requestListHref({ status, page = 1 }: Partial<RequestFilter> = {}) {
  const params = new URLSearchParams();
  if (status) params.set("durum", status);
  if (page > 1) params.set("sayfa", String(page));
  const query = params.toString();
  return `/panel/talepler${query && `?${query}`}`;
}
