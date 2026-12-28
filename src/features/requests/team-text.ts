import type { Assignee, TeamMember, TeamRequest } from "./team-requests";

const nameless = (id: string) => `Adı girilmemiş çalışan (${id.slice(0, 4)})`;

export const memberLabel = ({ id, full_name }: TeamMember) => full_name ?? nameless(id);

/** Listede olmayan kişi artık çalışan değildir; adı yalnızca yöneticiye gelir. */
export const formerMemberLabel = ({ assignee_name }: Assignee) => `${assignee_name ?? "Adı görünmeyen kişi"} (artık çalışan değil)`;

export function assigneeLabel({ assignee_kind: kind, assignee_name: name }: Pick<TeamRequest, "assignee_kind" | "assignee_name">) {
  if (kind === null) return "Atanmamış";
  return kind === "self" ? "Sen" : (name ?? "Adı görünmeyen kişi");
}
