import { defineConfig } from "vitest/config";
import base from "./vitest.config";

// Gerçek Supabase projesine bağlanır; yalnızca `npm run db:check` ile çalışır, `npm test` kapsamında değildir.
export default defineConfig({
  ...base,
  test: { environment: "node", include: ["tests/remote/**/*.test.ts"], testTimeout: 15_000 },
});
