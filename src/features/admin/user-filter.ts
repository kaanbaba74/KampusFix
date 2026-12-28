import { z } from "zod";
import { userRoles, type UserRole } from "@/lib/db-enums";
import { pageParam } from "@/lib/page-param";

export type UserFilter = { role?: UserRole; page: number };

export const userListPath = "/panel/yonetim/kullanicilar";

// Geçersiz veya boş değer hata vermez, süzgeç uygulanmamış sayılır.
const searchParamsSchema = z.object({ rol: z.enum(userRoles).optional().catch(undefined), sayfa: pageParam });

export function parseUserFilter(searchParams: unknown): UserFilter {
  const { rol, sayfa } = searchParamsSchema.parse(searchParams);
  return { role: rol, page: sayfa };
}

export function userListHref({ role, page = 1 }: Partial<UserFilter> = {}) {
  const params = new URLSearchParams();
  if (role) params.set("rol", role);
  if (page > 1) params.set("sayfa", String(page));
  const query = params.toString();
  return `${userListPath}${query && `?${query}`}`;
}

export const userHref = (id: string) => `${userListPath}/${id}`;
