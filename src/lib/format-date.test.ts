import { expect, it } from "vitest";
import { formatDate, formatDateTime } from "./format-date";

it("tarihi Türkçe ve Türkiye saatiyle yazar", () => {
  expect(formatDate("2026-12-28T22:30:00+00:00")).toBe("29 Ara 2026");
  expect(formatDateTime("2026-12-28T22:30:00+00:00")).toBe("29 Ara 2026 01:30");
});
