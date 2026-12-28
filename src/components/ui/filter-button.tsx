"use client";

import { useFormStatus } from "react-dom";
import { buttonClass } from "./button-class";

// Devre dışı bırakılmaz: odak kaybolmasın. Süzgeci iki kez göndermek zararsızdır.
export function FilterButton() {
  const { pending } = useFormStatus();
  return (
    <button type="submit" className={buttonClass}>
      {pending ? "Süzülüyor…" : "Süz"}
    </button>
  );
}
