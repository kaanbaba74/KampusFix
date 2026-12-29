import { useSyncExternalStore } from "react";
import type { RequestDraft } from "./request-draft";

// Giriş yapmadan yazılan talep yalnızca bu sekmede (sessionStorage) durur; sunucuya ancak girişten sonra, normal formla gider.
const key = "talep-taslagi";
const changed = "talep-taslagi-degisti";

/** Tarayıcı saklamaya izin vermiyorsa false döner. */
export function saveDraft(draft: RequestDraft) {
  try {
    sessionStorage.setItem(key, JSON.stringify(draft));
    window.dispatchEvent(new Event(changed));
    return true;
  } catch {
    return false;
  }
}

export function clearDraft() {
  try {
    sessionStorage.removeItem(key);
    window.dispatchEvent(new Event(changed));
  } catch {
    // Depolama kapalıysa taslak da yoktur.
  }
}

function readStored() {
  try {
    return sessionStorage.getItem(key);
  } catch {
    return null;
  }
}

function subscribe(onChange: () => void) {
  window.addEventListener(changed, onChange);
  return () => window.removeEventListener(changed, onChange);
}

/** Saklanan ham metin, yoksa null. Giriş sayfaları yalnızca varlığına bakar; Zod bu yüzden burada yüklenmez. */
export const useStoredDraft = () => useSyncExternalStore(subscribe, readStored, () => null);
