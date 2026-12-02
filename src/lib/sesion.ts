import { SignJWT, jwtVerify } from "jose";

export const COOKIE = "sesion";
const DURACION_DIAS = 30;

function clave() {
  const s = process.env.SESSION_SECRET;
  if (!s || s.length < 32) throw new Error("SESSION_SECRET debe tener al menos 32 caracteres");
  return new TextEncoder().encode(s);
}

export async function crearToken(userId: number, nombre: string) {
  return new SignJWT({ nombre })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(String(userId))
    .setIssuedAt()
    .setExpirationTime(`${DURACION_DIAS}d`)
    .sign(clave());
}

export async function verificarToken(token: string | undefined) {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, clave());
    return { userId: Number(payload.sub), nombre: String(payload.nombre ?? "") };
  } catch {
    return null;
  }
}

export const cookieOpciones = {
  httpOnly: true,
  sameSite: "lax" as const,
  secure: process.env.COOKIE_SECURE !== "false" && process.env.NODE_ENV === "production",
  path: "/",
  maxAge: DURACION_DIAS * 86400,
};
