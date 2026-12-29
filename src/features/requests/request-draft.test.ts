import { describe, expect, it } from "vitest";
import { parseDraft } from "./request-draft";

const draft = { category: "electrical", location: "A Blok 2. kat", title: "Lamba yanmıyor", description: "Koridordaki lamba yanmıyor." };

describe("parseDraft", () => {
  it("geçerli taslağı okur", () => expect(parseDraft(JSON.stringify(draft))).toEqual(draft));

  it.each([
    ["boş", null],
    ["bozuk JSON", "{"],
    ["nesne değil", "[]"],
    ["izinsiz alan", JSON.stringify({ ...draft, status: "closed" })],
    ["geçersiz kategori", JSON.stringify({ ...draft, category: "<script>" })],
    ["çok uzun başlık", JSON.stringify({ ...draft, title: "a".repeat(121) })],
  ])("%s taslağı yok sayar", (_name, stored) => expect(parseDraft(stored)).toBeNull());
});
