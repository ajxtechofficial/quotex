import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

export async function proxy(request: NextRequest) {
  const { host, pathname, protocol } = request.nextUrl;
  if (pathname.startsWith("/api/") && !["GET", "HEAD", "OPTIONS"].includes(request.method)) {
    const requestOrigin = request.headers.get("origin");
    const applicationOrigin = `${protocol}//${request.headers.get("host") ?? host}`;
    const fetchSite = request.headers.get("sec-fetch-site");
    if (
      (requestOrigin !== null && requestOrigin !== applicationOrigin) ||
      fetchSite === "cross-site" ||
      fetchSite === "same-site"
    ) {
      return NextResponse.json(
        { error: "Cross-origin request denied" },
        { status: 403, headers: { "Cache-Control": "private, no-store" } },
      );
    }
  }

  let response = NextResponse.next({ request });
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !anonKey || pathname === "/api/health") {
    return response;
  }

  const supabase = createServerClient(url, anonKey, {
    cookieOptions: { secure: process.env.NODE_ENV === "production" },
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll(cookiesToSet, cacheHeaders) {
        for (const { name, value } of cookiesToSet) {
          request.cookies.set(name, value);
        }

        const refreshedResponse = NextResponse.next({ request });
        for (const cookie of response.cookies.getAll()) {
          refreshedResponse.cookies.set(cookie);
        }
        for (const { name, value, options } of cookiesToSet) {
          refreshedResponse.cookies.set(name, value, options);
        }
        for (const name of ["cache-control", "pragma", "expires"]) {
          const value = response.headers.get(name);
          if (value !== null) refreshedResponse.headers.set(name, value);
        }
        for (const [name, value] of Object.entries(cacheHeaders)) {
          refreshedResponse.headers.set(name, value);
        }
        response = refreshedResponse;
      },
    },
  });

  await supabase.auth.getUser();
  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
