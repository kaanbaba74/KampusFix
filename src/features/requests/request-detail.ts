import "server-only";
import { notFound } from "next/navigation";
import { cache } from "react";
import { z } from "zod";
import { requireRole } from "@/lib/auth";
import type { RequestCategory, RequestPriority, RequestStatus } from "@/lib/db-enums";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export type RequestDetail = {
  id: string;
  title: string;
  description: string;
  location: string;
  category: RequestCategory;
  priority: RequestPriority;
  status: RequestStatus;
  photo_id: string | null;
  created_at: string;
  updated_at: string;
};

/** self: bakan kişi, owner: talebin sahibi, team: destek ekibi, unknown: hesabı silinmiş */
export type PersonKind = "self" | "owner" | "team" | "unknown";
export type RequestComment = {
  id: string;
  body: string;
  created_at: string;
  author_kind: PersonKind;
  author_name: string | null;
};
export type RequestChange = {
  changed_at: string;
  action: "request.status_changed" | "request.priority_changed" | "request.assignee_changed";
  old_value: string | null;
  new_value: string | null;
  actor_kind: PersonKind;
  actor_name: string | null;
};

const columns = "id, title, description, location, category, priority, status, photo_id, created_at, updated_at";
export const commentPageSize = 20;
export const historyPageSize = 10;

/** Olmayan, başkasına ait veya kimliği bozuk talep aynı "bulunamadı" sayfasını açar. */
export const getRequestDetail = cache(async (requestId: string) => {
  const user = await requireRole("student", "staff", "admin");
  if (!z.uuid().safeParse(requestId).success) notFound();
  const supabase = await createSupabaseServerClient();
  let query = supabase.from("requests").select(columns).eq("id", requestId);
  if (user.role === "student") query = query.eq("created_by", user.id);
  const { data, error } = await query.limit(1).overrideTypes<RequestDetail[], { merge: false }>();
  if (error) throw new Error(`Talep okunamadı (${error.code || "bağlantı"})`);
  return { request: data[0] ?? notFound(), viewer: user };
});

// Kimin neyi görebileceğine veritabanı fonksiyonu karar verir; kişi adı yetkisi olmayana hiç gelmez.
async function readPage<Row>(name: "get_request_comments" | "get_request_history", requestId: string, page: number, size: number) {
  await getRequestDetail(requestId);
  const supabase = await createSupabaseServerClient();
  // Bir kayıt fazla istenir; geldiyse sonraki sayfa vardır.
  const { data, error } = await supabase.rpc(name, {
    for_request: requestId,
    skip_rows: (page - 1) * size,
    take_rows: size + 1,
  });
  if (error) throw new Error(`${name} okunamadı (${error.code || "bağlantı"})`);
  const rows = data as Row[];
  return { rows: rows.slice(0, size), hasNext: rows.length > size };
}

export const getRequestComments = (requestId: string, page: number) =>
  readPage<RequestComment>("get_request_comments", requestId, page, commentPageSize);

export const getRequestHistory = (requestId: string, page: number) =>
  readPage<RequestChange>("get_request_history", requestId, page, historyPageSize);
