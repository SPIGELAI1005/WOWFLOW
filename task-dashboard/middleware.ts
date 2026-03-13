import { NextRequest, NextResponse } from "next/server";
import { basicAuthCheck } from "./src/lib/auth";
import { WOWFLOW_BRAND } from "./src/lib/brand";

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|public).*)"],
};

export function middleware(req: NextRequest) {
  const ok = basicAuthCheck(req.headers.get("authorization"));
  if (ok) return NextResponse.next();

  return new NextResponse("Authentication required", {
    status: 401,
    headers: {
      "WWW-Authenticate": `Basic realm="${WOWFLOW_BRAND.authRealm}"`,
    },
  });
}
