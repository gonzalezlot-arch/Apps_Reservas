import { randomBytes } from "node:crypto";
import { Prisma } from "@prisma/client";
import { db } from "./db";
import { bloquesSegunModo, libresSegunModo, recursosDelServicio, recursoLibre } from "./agenda";
import { aMinutos, ahora, diaSemana, diasEntre } from "./fechas";

/** Comercio con todo lo necesario para la agenda y las reservas. */
export async function cargarComercio(where: { id: number } | { slug: string }) {
  return db.comercio.findUnique({
    where,
    include: {
      horarios: { orderBy: { dia: "asc" } },
      servicios: { where: { activo: true }, orderBy: [{ orden: "asc" }, { id: "asc" }] },
      recursos: { where: { activo: true }, orderBy: [{ orden: "asc" }, { id: "asc" }], include: { servicios: { select: { servicioId: true } } } },
    },
  });
}
export type ComercioCompleto = NonNullable<Awaited<ReturnType<typeof cargarComercio>>>;

export function horarioDelDia(c: Pick<ComercioCompleto, "horarios">, fecha: string) {
  const h = c.horarios.find((x) => x.dia === diaSemana(fecha));
  return h && h.abierto ? { abierto: true, desde: aMinutos(h.desde), hasta: aMinutos(h.hasta) } : { abierto: false, desde: 0, hasta: 0 };
}

const ACTIVAS = { not: "CANCELADA" as const };

async function ocupados(comercioId: number, fecha: string | { gte: string; lte: string }, excluir?: number, tx: Prisma.TransactionClient = db) {
  const r = await tx.reserva.findMany({
    where: { comercioId, fecha, estado: ACTIVAS, ...(excluir ? { NOT: { id: excluir } } : {}) },
    select: { recursoId: true, inicio: true, duracion: true, fecha: true },
  });
  return r;
}

/**
 * Horarios libres para un servicio en una fecha. recursoId null = cualquiera.
 * paraCliente: aplica las reglas de la página pública (no fechas pasadas ni más allá de diasMaximo).
 */
export async function disponibilidad(c: ComercioCompleto, servicioId: number, recursoId: number | null, fecha: string, opciones: { paraCliente?: boolean; excluir?: number } = {}) {
  return (await disponibilidadDias(c, servicioId, recursoId, [fecha], opciones)).get(fecha) ?? [];
}

/**
 * Lo mismo que disponibilidad para varias fechas con una sola consulta (calendario del modo por fecha).
 * Devuelve, por fecha, los horarios libres (en modo por fecha, como mucho uno: la hora de apertura).
 */
export async function disponibilidadDias(c: ComercioCompleto, servicioId: number, recursoId: number | null, fechas: string[], opciones: { paraCliente?: boolean; excluir?: number } = {}) {
  const out = new Map<string, { inicio: number; libres: number[] }[]>();
  const s = c.servicios.find((x) => x.id === servicioId);
  if (!s || !fechas.length) return out;
  const { fecha: hoyF, minuto } = ahora();
  const validas = fechas.filter((f) => {
    const dias = diasEntre(hoyF, f);
    return !opciones.paraCliente || (dias >= 0 && dias <= c.diasMaximo);
  });
  if (!validas.length) return out;
  let recursos = recursosDelServicio(c.recursos, s.id);
  if (recursoId) recursos = recursos.filter((r) => r.id === recursoId);
  const orden = [...validas].sort();
  const todas = await ocupados(c.id, orden.length === 1 ? orden[0] : { gte: orden[0], lte: orden[orden.length - 1] }, opciones.excluir);
  for (const fecha of validas) {
    const dias = diasEntre(hoyF, fecha);
    out.set(fecha, libresSegunModo(c.modo, {
      horario: horarioDelDia(c, fecha),
      intervalo: c.intervalo,
      duracion: s.duracion,
      recursos: recursos.map((r) => r.id),
      ocupados: todas.filter((o) => o.fecha === fecha),
      minimo: dias === 0 ? minuto : dias < 0 ? 24 * 60 : -1,
    }));
  }
  return out;
}

export const nuevoCodigo = () => randomBytes(12).toString("base64url");

export class ReservaError extends Error {}

/**
 * Crea (o mueve, con `id`) una reserva comprobando dentro de una transacción que el horario siga libre.
 * Bloquea las filas de los recursos para que dos personas no tomen el mismo horario a la vez.
 */
export async function guardarReserva(p: {
  c: ComercioCompleto;
  id?: number;
  servicioId: number;
  recursoId: number | null;
  fecha: string;
  inicio: number;
  datos: { cliente: string; telefono: string; email?: string | null; nota?: string | null };
  origen: "WEB" | "ADMIN";
  paraCliente: boolean;
}) {
  const s = p.c.servicios.find((x) => x.id === p.servicioId);
  if (!s) throw new ReservaError("El servicio ya no está disponible");
  const libres = await disponibilidad(p.c, s.id, p.recursoId, p.fecha, { paraCliente: p.paraCliente, excluir: p.id });
  const hueco = libres.find((x) => x.inicio === p.inicio);
  if (!hueco) throw new ReservaError("Ese horario ya no está disponible. Elige otro.");
  const candidatos = hueco.libres;
  return db.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT id FROM Recurso WHERE id IN (${Prisma.join(candidatos)}) FOR UPDATE`;
    const ocup = bloquesSegunModo(p.c.modo, await ocupados(p.c.id, p.fecha, p.id, tx));
    const recursoId = candidatos.find((r) => recursoLibre(r, p.inicio, s.duracion, ocup));
    if (!recursoId) throw new ReservaError("Ese horario se acaba de ocupar. Elige otro.");
    const recurso = p.c.recursos.find((r) => r.id === recursoId)!;
    const data = {
      servicioId: s.id, recursoId, fecha: p.fecha, inicio: p.inicio, duracion: s.duracion,
      servicioNombre: s.nombre, recursoNombre: recurso.nombre, precio: s.precio,
      cliente: p.datos.cliente, telefono: p.datos.telefono, email: p.datos.email ?? null, nota: p.datos.nota ?? null,
    };
    if (p.id) return tx.reserva.update({ where: { id: p.id, comercioId: p.c.id }, data });
    return tx.reserva.create({ data: { ...data, comercioId: p.c.id, origen: p.origen, codigo: nuevoCodigo() } });
  });
}
