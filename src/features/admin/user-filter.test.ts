import { expect, it } from "vitest";
import { parseUserFilter, userListHref } from "./user-filter";

it("kullanıcı süzgeci: geçersiz değer yok sayılır, adres geri okunur", () => {
  expect(parseUserFilter({ rol: "owner", sayfa: "-2" })).toEqual({ role: undefined, page: 1 });
  expect(parseUserFilter({ rol: ["admin", "staff"], sayfa: ["2"] })).toEqual({ role: undefined, page: 1 });
  expect(userListHref()).toBe("/panel/yonetim/kullanicilar");
  const href = userListHref({ role: "staff", page: 2 });
  expect(href).toBe("/panel/yonetim/kullanicilar?rol=staff&sayfa=2");
  expect(parseUserFilter(Object.fromEntries(new URL(href, "http://x").searchParams))).toEqual({ role: "staff", page: 2 });
});
