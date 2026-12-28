import type { RequestStatus } from "@/lib/db-enums";

// İzin verilen durum geçişleri. Aynı liste veritabanında da denetlenir (private.request_status_transitions).
export const statusTransitions: Record<RequestStatus, readonly RequestStatus[]> = {
  new: ["progress", "closed"],
  progress: ["resolved", "closed"],
  resolved: ["progress", "closed"],
  closed: ["progress"],
};
