import { useEffect, type RefObject } from "react";

/** Gönderimden sonra odağı ilk hatalı alana, yoksa data-message taşıyan mesaja götürür; ekran okuyucu sonucu okur. */
export function useResultFocus(form: RefObject<HTMLFormElement | null>, result: unknown, pending: boolean) {
  useEffect(() => {
    if (pending) return;
    const target = form.current?.querySelector<HTMLElement>("[aria-invalid=true]");
    (target ?? form.current?.querySelector<HTMLElement>("[data-message]"))?.focus();
  }, [form, result, pending]);
}
