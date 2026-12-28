import { describe, expect, it } from "vitest";
import { requestFieldErrors, requestSchema } from "./schemas";

const valid = {
  category: "electrical",
  location: "A Blok 2. kat",
  title: "Lamba yanmıyor",
  description: "Koridordaki lamba iki gündür yanmıyor.",
  priority: "normal",
};
const parse = (fields: Record<string, unknown>) => requestSchema.safeParse({ ...valid, ...fields });
const errorsOf = (fields: Record<string, unknown>) => {
  const result = parse(fields);
  return result.success ? {} : requestFieldErrors(result.error);
};

describe("talep doğrulama", () => {
  it("geçerli talebi kabul eder, kenar boşluklarını ve satır sonlarını düzeltir", () => {
    expect(parse({}).data).toEqual(valid);
    expect(parse({ title: "  Lamba   yanmıyor ", description: "\r\nBirinci satır\r\nİkinci satır\n" }).data).toMatchObject({
      title: "Lamba yanmıyor",
      description: "Birinci satır\nİkinci satır",
    });
  });

  it("sınırdaki uzunlukları kabul eder; emoji tek karakter sayılır", () => {
    for (const fields of [
      { title: "a".repeat(5), location: "B1", description: "a".repeat(10) },
      { title: `a${"💡".repeat(119)}`, location: "a".repeat(120), description: "a".repeat(2000) },
      { title: "Aile odası 👨‍👩‍👧" },
    ]) {
      expect(parse(fields).success).toBe(true);
    }
  });

  it.each([
    ["title", ["", "    ", "abcd", " abcd ", "a".repeat(121), "a".repeat(5000), "satır\nsonu", "ters\u202emetin", "sıfır\0bayt", "\u200b".repeat(6), "-----"]],
    ["location", ["", "A", "a".repeat(121), "A\tBlok", "??"]],
    ["description", ["", "kısa", "\n".repeat(20), "a".repeat(2001), "sıfır bayt \0 içeren", "..............."]],
    ["category", ["", "Elektrik", "ELECTRICAL", "constructor"]],
    ["priority", ["", "urgent", "1"]],
  ])("%s alanındaki geçersiz değerleri reddeder", (field, values) => {
    for (const value of [...values, undefined, null, 5, ["a"], new File(["x"], "x.txt")]) {
      expect(Object.keys(errorsOf({ [field]: value })), JSON.stringify(value)).toEqual([field]);
    }
  });

  it.each(["created_by", "status", "assigned_to", "id", "created_at", "role"])("izinsiz %s alanını reddeder", (field) => {
    expect(parse({ [field]: "x" }).success).toBe(false);
  });

  it("HTML ve SQL metnini değiştirmeden veri olarak geçirir", () => {
    const text = `<script>alert(1)</script> '); drop table public.requests; --`;
    expect(parse({ title: text, location: text, description: text }).data).toMatchObject({
      title: text,
      location: text,
      description: text,
    });
  });
});
