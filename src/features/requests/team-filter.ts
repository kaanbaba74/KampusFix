import { z } from "zod";
import {
  requestCategories,
  requestPriorities,
  requestStatuses,
  type RequestCategory,
  type RequestPriority,
  type RequestStatus,
} from "@/lib/db-enums";

/** mine: bana atananlar, none: atanmamış, diğerleri çalışanın kimliği */
export type AssigneeFilter = string;
export type TeamFilter = {
  status?: RequestStatus;
  category?: RequestCategory;
  priority?: RequestPriority;
  assignee?: AssigneeFilter;
  page: number;
};

export const teamListPath = "/panel/personel";
export const assigneeParams = { mine: "bana", none: "yok" } as const;

// Geçersiz veya boş değer hata vermez, süzgeç uygulanmamış sayılır.
const searchParamsSchema = z.object({
  durum: z.enum(requestStatuses).optional().catch(undefined),
  kategori: z.enum(requestCategories).optional().catch(undefined),
  oncelik: z.enum(requestPriorities).optional().catch(undefined),
  atanan: z.union([z.enum(assigneeParams), z.uuid()]).optional().catch(undefined),
  sayfa: z
    .string()
    .regex(/^[1-9]\d{0,3}$/)
    .transform(Number)
    .catch(1),
});

export function parseTeamFilter(searchParams: unknown): TeamFilter {
  const { durum, kategori, oncelik, atanan, sayfa } = searchParamsSchema.parse(searchParams);
  const assignee = atanan === assigneeParams.mine ? "mine" : atanan === assigneeParams.none ? "none" : atanan;
  return { status: durum, category: kategori, priority: oncelik, assignee, page: sayfa };
}

/** Süzgecin adresteki ve formdaki karşılığı */
export const assigneeParam = (assignee: AssigneeFilter = "") =>
  assignee === "mine" ? assigneeParams.mine : assignee === "none" ? assigneeParams.none : assignee;

export function teamListHref({ status, category, priority, assignee, page = 1 }: Partial<TeamFilter> = {}) {
  const params = new URLSearchParams();
  if (status) params.set("durum", status);
  if (category) params.set("kategori", category);
  if (priority) params.set("oncelik", priority);
  if (assignee) params.set("atanan", assigneeParam(assignee));
  if (page > 1) params.set("sayfa", String(page));
  const query = params.toString();
  return `${teamListPath}${query && `?${query}`}`;
}
