import { useMemo } from "react";
import { useStoredDraft } from "./draft-storage";
import { requestSchema } from "./schemas";

/** Öncelik ve fotoğraf girişten sonra sorulur. */
export const draftSchema = requestSchema.omit({ priority: true });
export type RequestDraft = ReturnType<typeof draftSchema.parse>;

/** Saklanan metin elle değiştirilmiş olabilir; kurallara uymayan taslak yok sayılır. */
export function parseDraft(stored: string | null): RequestDraft | null {
  if (!stored) return null;
  try {
    return draftSchema.safeParse(JSON.parse(stored)).data ?? null;
  } catch {
    return null;
  }
}

export function useDraft() {
  const stored = useStoredDraft();
  return useMemo(() => parseDraft(stored), [stored]);
}
