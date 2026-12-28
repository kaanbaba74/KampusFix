import { expect, it } from "vitest";
import { assigneeLabel, formerMemberLabel, memberLabel } from "./team-text";

it.each([
  [null, null, "Atanmamış"],
  ["self", "Derya Usta", "Sen"],
  ["team", "Ekin Usta", "Ekin Usta"],
  ["team", null, "Adı görünmeyen kişi"],
] as const)("atanan kişi: %s %s", (assignee_kind, assignee_name, expected) => {
  expect(assigneeLabel({ assignee_kind, assignee_name })).toBe(expected);
});

it("adı olmayan çalışanlar birbirinden ayırt edilir", () => {
  expect(memberLabel({ id: "ab12cd", full_name: null })).toBe("Adı girilmemiş çalışan (ab12)");
  expect(memberLabel({ id: "ab12cd", full_name: "Ekin Usta" })).toBe("Ekin Usta");
  expect(formerMemberLabel({ assignee_id: "x", assignee_name: null })).toBe("Adı görünmeyen kişi (artık çalışan değil)");
});
