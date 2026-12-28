import { describe, expect, it } from "vitest";
import { appName } from "./app-info";

describe("app-info", () => {
  it("names the product", () => {
    expect(appName).toBe("KampüsFix");
  });
});
