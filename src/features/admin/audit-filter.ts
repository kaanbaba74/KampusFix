import { z } from "zod";
import { pageParam } from "@/lib/page-param";

export const auditActions = [
  "request.status_changed",
  "request.priority_changed",
  "request.assignee_changed",
  "profile.role_changed",
] as const;
export type AuditAction = (typeof auditActions)[number];

/** Adreste kısa ve Türkçe karşılıkları kullanılır. */
export const auditActionParams: Record<AuditAction, string> = {
  "request.status_changed": "durum",
  "request.priority_changed": "oncelik",
  "request.assignee_changed": "atama",
  "profile.role_changed": "rol",
};

/** from ve to: YYYY-AA-GG, Türkiye saatiyle; son gün dahil */
export type AuditFilter = { action?: AuditAction; actor?: string; from?: string; to?: string; page: number };

export const auditPath = "/panel/yonetim/denetim";

const day = z.iso.date().optional().catch(undefined);
// Geçersiz veya boş değer hata vermez, süzgeç uygulanmamış sayılır.
const searchParamsSchema = z.object({
  islem: z.string().optional().catch(undefined),
  kisi: z.uuid().optional().catch(undefined),
  baslangic: day,
  bitis: day,
  sayfa: pageParam,
});

export function parseAuditFilter(searchParams: unknown): AuditFilter {
  const { islem, kisi, baslangic, bitis, sayfa } = searchParamsSchema.parse(searchParams);
  const action = auditActions.find((value) => auditActionParams[value] === islem);
  return { action, actor: kisi, from: baslangic, to: bitis, page: sayfa };
}

export function auditHref({ action, actor, from, to, page = 1 }: Partial<AuditFilter> = {}) {
  const params = new URLSearchParams();
  if (action) params.set("islem", auditActionParams[action]);
  if (actor) params.set("kisi", actor);
  if (from) params.set("baslangic", from);
  if (to) params.set("bitis", to);
  if (page > 1) params.set("sayfa", String(page));
  const query = params.toString();
  return `${auditPath}${query && `?${query}`}`;
}
