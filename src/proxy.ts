import { NextResponse, type NextRequest } from "next/server";
import { buildCsp, getHttpsRedirect } from "@/lib/security-headers";

const isProduction = process.env.NODE_ENV === "production";

export function proxy(request: NextRequest) {
  if (isProduction) {
    const { pathname, search } = request.nextUrl;
    const target = getHttpsRedirect(request.headers, pathname + search);
    if (target) return NextResponse.redirect(target, 308);
  }

  const csp = buildCsp(btoa(crypto.randomUUID()), !isProduction);
  // Next.js nonce'u istek başlığından okuyup kendi betiklerine ekler.
  const headers = new Headers(request.headers);
  headers.set("Content-Security-Policy", csp);
  const response = NextResponse.next({ request: { headers } });
  response.headers.set("Content-Security-Policy", csp);
  return response;
}

export const config = { matcher: "/((?!_next/static|_next/image).*)" };
