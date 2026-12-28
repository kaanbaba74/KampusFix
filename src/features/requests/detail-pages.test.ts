import { expect, it } from "vitest";
import { parseDetailPages, requestDetailHref } from "./detail-pages";

it("iki sayfa numarasını ayrı okur, geçersiz değeri 1 sayar", () => {
  expect(parseDetailPages({ yorumlar: "3", gecmis: "2" })).toEqual({ comments: 3, history: 2 });
  for (const value of ["0", "-1", "1e3", "99999", "abc", ["2", "3"], undefined]) {
    expect(parseDetailPages({ yorumlar: value, gecmis: value })).toEqual({ comments: 1, history: 1 });
  }
});

it("adrese yalnızca ilk sayfadan farklı değerleri yazar", () => {
  expect(requestDetailHref("x")).toBe("/panel/talepler/x");
  expect(requestDetailHref("x", { comments: 2, history: 1 })).toBe("/panel/talepler/x?yorumlar=2");
  expect(requestDetailHref("x", { comments: 2, history: 3 })).toBe("/panel/talepler/x?yorumlar=2&gecmis=3");
});
