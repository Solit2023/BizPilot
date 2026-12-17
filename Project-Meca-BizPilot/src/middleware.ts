
import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

// Paths reachable without a session (exact match or path-segment prefix).
const PUBLIC_PATHS = [
  "/",
  "/about",
  "/contact",
  "/blog",
  "/features",
  "/privacy",
  "/terms",
  "/pricing",
  "/demo",
  "/solutions",
  "/integrations",
  "/security",
  "/help",
  "/compare",
  "/calculator",
  "/stories",
  "/api/contact",
  "/api/stories",
];

function isPathUnder(pathname: string, prefix: string) {
  return pathname === prefix || pathname.startsWith(`${prefix}/`);
}

function redirectWithSessionCookies(
  request: NextRequest,
  source: NextResponse,
  target: string
) {
  const redirect = NextResponse.redirect(new URL(target, request.url));
  // Preserve any session cookies refreshed by Supabase during getUser().
  source.cookies.getAll().forEach((cookie) => {
    redirect.cookies.set(cookie.name, cookie.value);
  });
  return redirect;
}

export async function middleware(request: NextRequest) {
  let response = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(
          cookiesToSet: {
            name: string;
            value: string;
            options: CookieOptions;
          }[]
        ) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value)
          );

          response = NextResponse.next({ request });

          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options)
          );
        },
      },
    }
  );

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { pathname } = request.nextUrl;

  const isPublicPath = PUBLIC_PATHS.some((prefix) =>
    prefix === "/" ? pathname === "/" : isPathUnder(pathname, prefix)
  );

  const isAuthPage =
    pathname === "/login" ||
    pathname === "/signup" ||
    pathname === "/forgot-password";

  // Password-reset landing page must work with the recovery session from
  // the email link, so it is reachable signed-out AND signed-in.
  const isResetPage = pathname === "/reset-password";

  if (!user && !isAuthPage && !isResetPage && !isPublicPath) {
    const next = encodeURIComponent(pathname);
    return redirectWithSessionCookies(
      request,
      response,
      `/login?next=${next}`
    );
  }

  if (user && isAuthPage) {
    return redirectWithSessionCookies(request, response, "/dashboard");
  }

  return response;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|sw.js|manifest.json|manifest.webmanifest|robots.txt|sitemap.xml|.*\\.(?:svg|png|jpg|jpeg|gif|webp|js|json|txt|xml|ico)$).*)",
  ],
};
