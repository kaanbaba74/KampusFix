import type { RequestCategory, RequestPriority, RequestStatus } from "@/lib/db-enums";

export const statusLabels: Record<RequestStatus, string> = {
  new: "Yeni",
  progress: "Devam ediyor",
  resolved: "Çözüldü",
  closed: "Kapandı",
};

export const categoryLabels: Record<RequestCategory, string> = {
  electrical: "Elektrik",
  plumbing: "Su tesisatı",
  furniture: "Mobilya",
  internet: "İnternet",
  cleaning: "Temizlik",
  other: "Diğer",
};

export const priorityLabels: Record<RequestPriority, string> = { low: "Düşük", normal: "Normal", high: "Yüksek" };
