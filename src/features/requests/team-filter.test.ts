import { describe, expect, it } from "vitest";
import { parseTeamFilter, teamListHref } from "./team-filter";

const person = "00000000-0000-4000-8000-000000000003";

describe("personel süzgeci", () => {
  it.each([
    [{ status: "new", category: "internet", priority: "high", assignee: "mine", page: 3 }],
    [{ assignee: "none", page: 1 }],
    [{ assignee: person, page: 2 }],
    [{ page: 1 }],
  ] as const)("adrese yazılan süzgeç aynen geri okunur: %o", (filter) => {
    const params = Object.fromEntries(new URL(teamListHref(filter), "http://x").searchParams);
    expect(parseTeamFilter(params)).toEqual(filter);
  });

  it("boş form alanları süzgeç sayılmaz", () => {
    expect(parseTeamFilter({ durum: "", kategori: "", oncelik: "", atanan: "" })).toEqual({ page: 1 });
    expect(teamListHref()).toBe("/panel/personel");
  });

  it("geçersiz, tekrarlanan ve tanınmayan değerler hata vermez", () => {
    expect(
      parseTeamFilter({
        durum: ["new", "closed"],
        kategori: "x",
        oncelik: "HIGH",
        atanan: "1' or '1'='1",
        sayfa: "-1",
        rol: "admin",
      }),
    ).toEqual({ page: 1 });
  });
});
