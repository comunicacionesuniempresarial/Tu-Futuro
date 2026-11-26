import { auth } from "@/lib/auth";

export default auth((request) => {
  const { pathname, search } = request.nextUrl;
  if (pathname === "/admin/login" || request.auth) return;

  const loginUrl = new URL("/admin/login", request.nextUrl.origin);
  loginUrl.searchParams.set("callbackUrl", pathname + search);
  return Response.redirect(loginUrl);
});

export const config = {
  // Los Route Handlers de administración validan su sesión y rol.
  matcher: ["/admin/:path*"],
};
