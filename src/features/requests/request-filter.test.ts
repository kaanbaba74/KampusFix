import { describe, expect, it } from "vitest";
import { parseRequestFilter, requestListHref } from "./request-filter";

describe("parseRequestFilter", () => {
  it("geçerli durum ve sayfayı okur", () => {
    expect(parseRequestFilter({ durum: "progress", sayfa: "3" })).toEqual({ status: "progress", page: 3 });
  });

  it.each([
    {},
    { durum: "silindi", sayfa: "0" },
    { durum: "", sayfa: "" },
    { durum: ["new", "closed"], sayfa: ["2", "3"] },
    { durum: "new,created_by.neq.x", sayfa: "-1" },
    { sayfa: "1.5" },
    { sayfa: "99999" },
    { sayfa: "1e3" },
  ])("geçersiz değerde varsayılana döner: %j", (params) => {
    expect(parseRequestFilter(params)).toEqual({ status: undefined, page: 1 });
  });

  it("kullanıcı kimliği gibi başka parametreleri taşımaz", () => {
    const filter = parseRequestFilter({ created_by: "baskasi", user_id: "baskasi", role: "admin" });
    expect(Object.keys(filter)).toEqual(["status", "page"]);
  });
});

describe("requestListHref", () => {
  it("varsayılan değerleri adrese yazmaz", () => {
    expect(requestListHref()).toBe("/panel/talepler");
    expect(requestListHref({ status: "new", page: 1 })).toBe("/panel/talepler?durum=new");
    expect(requestListHref({ status: "new", page: 2 })).toBe("/panel/talepler?durum=new&sayfa=2");
  });
});
