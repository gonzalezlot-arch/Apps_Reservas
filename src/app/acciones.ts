"use server";

import bcrypt from "bcryptjs";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { requerirSesion, requerirSuper, sesionParaCambioDeClave } from "@/lib/auth";
import { COOKIE, cookieOpciones, crearToken } from "@/lib/sesion";
import { claveTemporal, validarClave } from "@/lib/claves";
import { enviarClaveTemporal } from "@/lib/correo";
import { slugLibre } from "@/lib/slug";

export type Estado = { error?: string; ok?: string; aviso?: string; clave?: string } | undefined;

// ---------- Sesión ----------
const intentos = new Map<string, { n: number; hasta: number }>();

export async function entrar(_: Estado, form: FormData): Promise<Estado> {
  const username = String(form.get("username") ?? "").trim().toLowerCase();
  const password = String(form.get("password") ?? "");
  const bloqueo = intentos.get(username);
  if (bloqueo && bloqueo.n >= 5 && bloqueo.hasta > Date.now()) return { error: "Demasiados intentos. Espera unos minutos." };
  const user = await db.user.findFirst({ where: { OR: [{ username }, { email: username }] }, include: { comercio: { select: { activo: true } } } });
  if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
    const n = (bloqueo && bloqueo.hasta > Date.now() ? bloqueo.n : 0) + 1;
    intentos.set(username, { n, hasta: Date.now() + 10 * 60_000 });
    return { error: "Usuario o contraseña incorrectos" };
  }
  if (!user.activo) return { error: "Esta cuenta está desactivada." };
  if (user.rol === "ADMIN" && !user.comercio?.activo) return { error: "Este comercio está suspendido. Comunícate con el administrador de la plataforma." };
  intentos.delete(username);
  (await cookies()).set(COOKIE, await crearToken(user.id, user.name), cookieOpciones);
  redirect(user.debeCambiarClave ? "/nueva-clave" : "/");
}

export async function salir() {
  (await cookies()).delete(COOKIE);
  redirect("/login");
}

export async function cambiarClave(_: Estado, form: FormData): Promise<Estado> {
  const s = await requerirSesion();
  const actual = String(form.get("actual") ?? "");
  const nueva = String(form.get("nueva") ?? "");
  const invalida = validarClave(nueva);
  if (invalida) return { error: invalida };
  const user = await db.user.findUnique({ where: { id: s.userId } });
  if (!user || !(await bcrypt.compare(actual, user.passwordHash))) return { error: "La contraseña actual no es correcta" };
  await db.user.update({ where: { id: user.id }, data: { passwordHash: await bcrypt.hash(nueva, 12) } });
  return { ok: "Contraseña actualizada" };
}

export async function establecerClave(_: Estado, form: FormData): Promise<Estado> {
  const s = await sesionParaCambioDeClave();
  const nueva = String(form.get("nueva") ?? "");
  const confirmar = String(form.get("confirmar") ?? "");
  const invalida = validarClave(nueva);
  if (invalida) return { error: invalida };
  if (nueva !== confirmar) return { error: "Las dos contraseñas no coinciden" };
  const user = await db.user.findUnique({ where: { id: s.userId } });
  if (!user) redirect("/login");
  if (await bcrypt.compare(nueva, user.passwordHash)) return { error: "La nueva contraseña debe ser distinta a la clave temporal" };
  await db.user.update({ where: { id: user.id }, data: { passwordHash: await bcrypt.hash(nueva, 12), debeCambiarClave: false } });
  redirect("/");
}

// ---------- Comercios (solo superadministrador) ----------
const correoSchema = z.string().trim().toLowerCase().email("Escribe un correo válido").max(190);

async function enviarYResponder(u: { email: string; name: string; username: string }, clave: string, esNueva: boolean, comercio: string, okTexto: string): Promise<Estado> {
  const fallo = await enviarClaveTemporal({ para: u.email, nombre: u.name, usuario: u.username, clave, esNueva, comercio });
  if (!fallo) return { ok: `${okTexto}. La clave temporal se envió a ${u.email}.` };
  return { ok: okTexto, aviso: `No se pudo enviar el correo (${fallo}). Entrégale esta clave temporal; deberá cambiarla al ingresar:`, clave };
}

export async function crearComercio(_: Estado, form: FormData): Promise<Estado> {
  await requerirSuper();
  const comercio = String(form.get("comercio") ?? "").trim();
  const name = String(form.get("name") ?? "").trim();
  const correo = correoSchema.safeParse(form.get("email") ?? "");
  if (comercio.length < 2) return { error: "Escribe el nombre del comercio" };
  if (name.length < 3) return { error: "Escribe el nombre completo del administrador" };
  if (!correo.success) return { error: correo.error.issues[0].message };
  const email = correo.data;
  if (await db.user.findFirst({ where: { OR: [{ email }, { username: email }] } })) return { error: "Ya existe un usuario con ese correo" };
  const clave = claveTemporal();
  const c = await db.comercio.create({ data: { nombre: comercio, slug: await slugLibre(comercio) } });
  await db.user.create({ data: { name, email, username: email, rol: "ADMIN", comercioId: c.id, debeCambiarClave: true, passwordHash: await bcrypt.hash(clave, 12) } });
  revalidatePath("/comercios");
  return enviarYResponder({ email, name, username: email }, clave, true, comercio, `Comercio "${comercio}" creado con su administrador`);
}

export async function cambiarEstadoComercio(form: FormData) {
  await requerirSuper();
  const id = Number(form.get("id"));
  const c = await db.comercio.findUnique({ where: { id } });
  if (!c) return;
  await db.comercio.update({ where: { id }, data: { activo: !c.activo } });
  revalidatePath("/comercios");
}

export async function reenviarClave(_: Estado, form: FormData): Promise<Estado> {
  await requerirSuper();
  const u = await db.user.findUnique({ where: { id: Number(form.get("userId")) }, include: { comercio: true } });
  if (!u || u.rol !== "ADMIN" || !u.email) return { error: "Usuario no encontrado" };
  const clave = claveTemporal();
  await db.user.update({ where: { id: u.id }, data: { passwordHash: await bcrypt.hash(clave, 12), debeCambiarClave: true } });
  revalidatePath("/comercios");
  return enviarYResponder({ email: u.email, name: u.name, username: u.username }, clave, false, u.comercio?.nombre ?? "", "Clave temporal nueva generada");
}

export async function agregarAdministrador(_: Estado, form: FormData): Promise<Estado> {
  await requerirSuper();
  const comercioId = Number(form.get("comercioId"));
  const c = await db.comercio.findUnique({ where: { id: comercioId } });
  const name = String(form.get("name") ?? "").trim();
  const correo = correoSchema.safeParse(form.get("email") ?? "");
  if (!c) return { error: "Comercio no encontrado" };
  if (name.length < 3) return { error: "Escribe el nombre completo" };
  if (!correo.success) return { error: correo.error.issues[0].message };
  const email = correo.data;
  if (await db.user.findFirst({ where: { OR: [{ email }, { username: email }] } })) return { error: "Ya existe un usuario con ese correo" };
  const clave = claveTemporal();
  await db.user.create({ data: { name, email, username: email, rol: "ADMIN", comercioId, debeCambiarClave: true, passwordHash: await bcrypt.hash(clave, 12) } });
  revalidatePath("/comercios");
  return enviarYResponder({ email, name, username: email }, clave, true, c.nombre, `Administrador agregado a ${c.nombre}`);
}

