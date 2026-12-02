import type { Prisma } from "@prisma/client";
import { db } from "./db";
import { digitosTelefono } from "./legal";

/** Reservas del comercio que pertenecen a un titular, por celular y/o correo. */
export async function reservasDelTitular(comercioId: number, telefono: string, email: string) {
  const tel = digitosTelefono(telefono);
  const correo = email.trim().toLowerCase();
  const o: Prisma.ReservaWhereInput[] = [];
  if (tel.length >= 7) o.push({ telefono: { contains: tel.slice(-7) } });
  if (correo.includes("@")) o.push({ email: correo });
  if (!o.length) return [];
  const lista = await db.reserva.findMany({ where: { comercioId, anonimizada: false, OR: o }, orderBy: [{ fecha: "desc" }, { inicio: "desc" }], take: 500 });
  // "contains" con los últimos 7 dígitos es amplio: se confirma comparando el número completo.
  return lista.filter((r) => (tel.length >= 7 && digitosTelefono(r.telefono) === tel) || (!!correo && r.email === correo));
}
