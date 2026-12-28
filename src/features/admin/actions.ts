"use server";

import type { ChangeFormState } from "@/components/ui/change-form";
import { fieldsOf } from "@/lib/form-fields";
import { changeUserRole } from "./change-user-role";
import { roleMessages } from "./messages";

// Oturum, rol, parola ve alan denetimi change-user-role.ts içindedir. Parola yanıtta geri gönderilmez.
export async function changeRole(_state: ChangeFormState, formData: FormData): Promise<ChangeFormState> {
  const result = await changeUserRole(fieldsOf(formData));
  return { message: roleMessages[result], ...((result === "changed" || result === "unchanged") && { done: true }) };
}
