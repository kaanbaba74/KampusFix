import "server-only";
import { requireRole } from "@/lib/auth";
import type { RequestCategory, RequestStatus } from "@/lib/db-enums";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { RequestFilter } from "./request-filter";

export type RequestSummary = {
  id: string;
  title: string;
  location: string;
  category: RequestCategory;
  status: RequestStatus;
  photo_id: string | null;
  created_at: string;
  updated_at: string;
};

const columns = "id, title, location, category, status, photo_id, created_at, updated_at";
export const requestPageSize = 20;
const overviewSize = 5;

function check(error: { code: string } | null) {
  if (error) throw new Error(`Talepler okunamadı (${error.code || "bağlantı"})`);
}

// Bu dosyadaki fonksiyonlar kimlik parametresi almaz. Sahip oturumdan gelir; RLS aynı kuralı ayrıca uygular.
export async function getOwnRequestPage({ status, page }: RequestFilter) {
  const user = await requireRole("student");
  const supabase = await createSupabaseServerClient();
  const from = (page - 1) * requestPageSize;
  let query = supabase.from("requests").select(columns).eq("created_by", user.id);
  if (status) query = query.eq("status", status);
  // Bir kayıt fazla istenir; geldiyse sonraki sayfa vardır.
  const { data, error } = await query
    .order("created_at", { ascending: false })
    .order("id", { ascending: false })
    .range(from, from + requestPageSize);
  check(error);
  const rows: RequestSummary[] = data ?? [];
  return { requests: rows.slice(0, requestPageSize), hasNext: rows.length > requestPageSize };
}

export async function getOwnRequestOverview() {
  const user = await requireRole("student");
  const supabase = await createSupabaseServerClient();
  const latest = (statuses: RequestStatus[]) =>
    supabase
      .from("requests")
      .select(columns, { count: "exact" })
      .eq("created_by", user.id)
      .in("status", statuses)
      .order("updated_at", { ascending: false })
      .order("id", { ascending: false })
      .limit(overviewSize);
  const [open, finished] = await Promise.all([latest(["new", "progress"]), latest(["resolved", "closed"])]);
  check(open.error ?? finished.error);
  const openRequests: RequestSummary[] = open.data ?? [];
  const finishedRequests: RequestSummary[] = finished.data ?? [];
  return { open: openRequests, openCount: open.count ?? openRequests.length, finished: finishedRequests };
}
