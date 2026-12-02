import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { db } from "./db";
import { COOKIE, verificarToken } from "./sesion";

export type Sesion = { userId: number; nombre: string; rol: "SUPERADMIN" | "ADMIN"; comercioId: number | null };

/**
 * Valida la cookie y que el usuario siga activo en la base de datos.
 * Regla de aislamiento: todo acceso a datos de un comercio filtra por el `comercioId`
 * de la sesión. Un administrador nunca ve otro comercio.
 */
const sesionBase = cache(async () => {
  const t = await verificarToken((await cookies()).get(COOKIE)?.value);
  if (!t) redirect("/login");
  const u = await db.user.findUnique({
    where: { id: t.userId },
    select: { id: true, name: true, rol: true, activo: true, debeCambiarClave: true, comercioId: true, comercio: { select: { activo: true } } },
  });
  if (!u || !u.activo) redirect("/login");
  if (u.rol === "ADMIN" && (!u.comercioId || !u.comercio?.activo)) redirect("/login?suspendido=1");
  return u;
});

export const requerirSesion = cache(async (): Promise<Sesion> => {
  const u = await sesionBase();
  if (u.debeCambiarClave) redirect("/nueva-clave");
  return { userId: u.id, nombre: u.name, rol: u.rol, comercioId: u.comercioId };
});

export async function sesionParaCambioDeClave() {
  const u = await sesionBase();
  return { userId: u.id, nombre: u.name, debeCambiarClave: u.debeCambiarClave };
}

export async function requerirSuper(): Promise<Sesion> {
  const s = await requerirSesion();
  if (s.rol !== "SUPERADMIN") redirect("/");
  return s;
}

/** Administrador de un comercio. Devuelve el id del comercio con el que se filtra todo. */
export async function requerirComercio(opciones: { aunSinConfigurar?: boolean } = {}): Promise<Sesion & { comercioId: number }> {
  const s = await requerirSesion();
  if (s.rol !== "ADMIN" || !s.comercioId) redirect("/comercios");
  if (!opciones.aunSinConfigurar) {
    const c = await db.comercio.findUnique({ where: { id: s.comercioId }, select: { configurado: true } });
    if (!c?.configurado) redirect("/configurar");
  }
  return { ...s, comercioId: s.comercioId };
}

/** Para páginas públicas que muestran algo extra si hay sesión (no redirige). */
export async function sesionOpcional() {
  const t = await verificarToken((await cookies()).get(COOKIE)?.value);
  if (!t) return null;
  const u = await db.user.findUnique({ where: { id: t.userId }, select: { id: true, rol: true, activo: true, comercioId: true } });
  return u && u.activo ? u : null;
}
