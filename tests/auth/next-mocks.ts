import { vi } from "vitest";

// Server Action'ları Next.js sunucusu olmadan çağırmak için çerez kavanozu ve redirect taklidi.
type Cookie = { name: string; value: string; options?: { maxAge?: number; httpOnly?: boolean } };
export const jar = new Map<string, Cookie>();
export const requestHeaders = new Headers({ "x-forwarded-for": "203.0.113.1" });

export const headersMock = () => ({
  headers: async () => requestHeaders,
  cookies: async () => ({
    getAll: () => [...jar.values()].map(({ name, value }) => ({ name, value })),
    set(name: string, value: string, options?: Cookie["options"]) {
      if (options?.maxAge === 0) jar.delete(name);
      else jar.set(name, { name, value, options });
    },
  }),
});

export class RedirectError extends Error {
  constructor(readonly to: string) {
    super(`redirect ${to}`);
  }
}
export class NotFoundError extends Error {}
export const navigationMock = () => ({
  notFound: vi.fn(() => {
    throw new NotFoundError("bulunamadı");
  }),
  redirect: vi.fn((to: string) => {
    throw new RedirectError(to);
  }),
});

export function form(fields: Record<string, string>) {
  const data = new FormData();
  for (const [name, value] of Object.entries(fields)) data.set(name, value);
  return data;
}
