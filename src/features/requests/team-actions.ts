"use server";

import { changeRequestAssignee, changeRequestPriority, changeRequestStatus, type ChangeResult } from "./change-request";
import type { ChangeFormState } from "./form-state";
import { changeMessages } from "./messages";

// "$ACTION" ile başlayanlar Next.js'in kendi form alanlarıdır. Oturum, rol ve alan denetimi change-request.ts içindedir.
const fieldsOf = (formData: FormData) => Object.fromEntries([...formData].filter(([name]) => !name.startsWith("$ACTION")));

function toState(result: ChangeResult, saved: string, chosen?: FormDataEntryValue): ChangeFormState {
  if (result === "changed") return { done: true, message: saved };
  if (result === "unchanged") return { done: true, message: changeMessages.unchanged };
  // Kayıt yapılamadıysa seçim korunur; diğer durumlarda ekran talebin güncel hâlini gösterir.
  return { message: changeMessages[result], chosen: result === "failed" && typeof chosen === "string" ? chosen : undefined };
}

export async function changeStatus(_state: ChangeFormState, formData: FormData) {
  return toState(await changeRequestStatus(fieldsOf(formData)), changeMessages.statusChanged);
}

export async function changePriority(_state: ChangeFormState, formData: FormData) {
  const fields = fieldsOf(formData);
  return toState(await changeRequestPriority(fields), changeMessages.priorityChanged, fields.to);
}

export async function changeAssignee(_state: ChangeFormState, formData: FormData) {
  const fields = fieldsOf(formData);
  // Formda "atanmamış" boş metindir.
  const orNull = (value: FormDataEntryValue | undefined) => (value === "" ? null : value);
  const result = await changeRequestAssignee({ ...fields, from: orNull(fields.from), to: orNull(fields.to) });
  const saved = fields.to === "" ? changeMessages.assigneeRemoved : changeMessages.assigneeChanged;
  return toState(result, saved, fields.to);
}
