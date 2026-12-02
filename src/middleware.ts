import { NextResponse, type NextRequest } from "next/server";
import { COOKIE, verificarToken } from "@/lib/sesion";

// Todo requiere sesión salvo el login, la página pública de reservas (/r/...), las páginas legales
// (/privacidad, /terminos, /datos) y los archivos estáticos.
export async function middleware(req: NextRequest) {
  const sesion = await verificarToken(req.cookies.get(COOKIE)?.value);
  if (!sesion) {
    // Detrás de Nginx, req.url trae la dirección interna; se usa la pública de X-Forwarded-*.
    const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host") ?? req.nextUrl.host;
    const proto = req.headers.get("x-forwarded-proto") ?? req.nextUrl.protocol.replace(":", "");
    return NextResponse.redirect(new URL("/login", `${proto}://${host}`));
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!login|r/|privacidad|terminos|datos|api/salud|_next/static|_next/image|favicon.ico|icon.svg|manifest.webmanifest|sw.js).*)"],
};
