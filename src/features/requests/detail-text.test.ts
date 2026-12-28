import { expect, it } from "vitest";
import { describeChange, personLabel } from "./detail-text";

const change = (action: string, old_value: string | null, new_value: string | null) =>
  describeChange({ action: `request.${action}_changed`, old_value, new_value } as Parameters<typeof describeChange>[0]);

it("değişikliği eski ve yeni değerle yazar", () => {
  expect(change("status", "new", "progress")).toBe("Durum “Yeni” iken “Devam ediyor” oldu.");
  expect(change("priority", "normal", "high")).toBe("Öncelik “Normal” iken “Yüksek” oldu.");
  expect(change("assignee", null, "Ayşe Usta")).toBe("Atanan kişi: Ayşe Usta.");
  expect(change("assignee", "Ayşe Usta", "")).toBe("Atanan kişi: adı bilinmeyen kişi. Önceki kişi: Ayşe Usta.");
  expect(change("assignee", "Ayşe Usta", null)).toBe("Atama kaldırıldı. Önceki kişi: Ayşe Usta.");
});

it("kişiyi rolüyle, ad geldiyse adıyla yazar", () => {
  expect(personLabel("team", null)).toBe("Destek ekibi");
  expect(personLabel("team", "Ayşe Usta")).toBe("Destek ekibi · Ayşe Usta");
  expect(personLabel("self", "Ayşe Usta")).toBe("Sen");
});
