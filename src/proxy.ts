import { NextResponse, type NextRequest } from "next/server";
import { getHttpsRedirect } from "@/lib/security-headers";

export function proxy(request: NextRequest) {
  if (process.env.NODE_ENV === "production") {
    const { pathname, search } = request.nextUrl;
    const target = getHttpsRedirect(request.headers, pathname + search);
    if (target) return NextResponse.redirect(target, 308);
  }
  return NextResponse.next();
}

export const config = { matcher: "/((?!_next/static|_next/image).*)" };
