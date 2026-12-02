import { randomBytes } from "node:crypto";
import { Prisma } from "@prisma/client";
import { db } from "./db";
import { horariosLibres, recursosDelServicio, recursoLibre } from "./agenda";
import { aMinutos, ahora, diaSemana, diasEntre } from "./fechas";
import { VERSION_POLITICA } from "./legal";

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

async function ocupados(comercioId: number, fecha: string, excluir?: number, tx: Prisma.TransactionClient = db) {
  const r = await tx.reserva.findMany({
    where: { comercioId, fecha, estado: ACTIVAS, ...(excluir ? { NOT: { id: excluir } } : {}) },
    select: { recursoId: true, inicio: true, duracion: true },
  });
  return r;
}

/**
 * Horarios libres para un servicio en una fecha. recursoId null = cualquiera.
 * paraCliente: aplica las reglas de la página pública (no fechas pasadas ni más allá de diasMaximo).
 */
export async function disponibilidad(c: ComercioCompleto, servicioId: number, recursoId: number | null, fecha: string, opciones: { paraCliente?: boolean; excluir?: number } = {}) {
  const s = c.servicios.find((x) => x.id === servicioId);
  if (!s) return [];
  const { fecha: hoyF, minuto } = ahora();
  const dias = diasEntre(hoyF, fecha);
  if (opciones.paraCliente && (dias < 0 || dias > c.diasMaximo)) return [];
  let recursos = recursosDelServicio(c.recursos, s.id);
  if (recursoId) recursos = recursos.filter((r) => r.id === recursoId);
  return horariosLibres({
    horario: horarioDelDia(c, fecha),
    intervalo: c.intervalo,
    duracion: s.duracion,
    recursos: recursos.map((r) => r.id),
    ocupados: await ocupados(c.id, fecha, opciones.excluir),
    minimo: dias === 0 ? minuto : dias < 0 ? 24 * 60 : -1,
  });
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
  /** El titular aceptó la política de tratamiento de datos (o el comercio confirma que lo autorizó). */
  autorizado?: boolean;
}) {
  const s = p.c.servicios.find((x) => x.id === p.servicioId);
  if (!s) throw new ReservaError("El servicio ya no está disponible");
  const libres = await disponibilidad(p.c, s.id, p.recursoId, p.fecha, { paraCliente: p.paraCliente, excluir: p.id });
  const hueco = libres.find((x) => x.inicio === p.inicio);
  if (!hueco) throw new ReservaError("Ese horario ya no está disponible. Elige otro.");
  const candidatos = hueco.libres;
  return db.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT id FROM Recurso WHERE id IN (${Prisma.join(candidatos)}) FOR UPDATE`;
    const ocup = await ocupados(p.c.id, p.fecha, p.id, tx);
    const recursoId = candidatos.find((r) => recursoLibre(r, p.inicio, s.duracion, ocup));
    if (!recursoId) throw new ReservaError("Ese horario se acaba de ocupar. Elige otro.");
    const recurso = p.c.recursos.find((r) => r.id === recursoId)!;
    const data = {
      servicioId: s.id, recursoId, fecha: p.fecha, inicio: p.inicio, duracion: s.duracion,
      servicioNombre: s.nombre, recursoNombre: recurso.nombre, precio: s.precio,
      cliente: p.datos.cliente, telefono: p.datos.telefono, email: p.datos.email ?? null, nota: p.datos.nota ?? null,
    };
    if (p.id) return tx.reserva.update({ where: { id: p.id, comercioId: p.c.id }, data });
    const autorizacion = p.autorizado ? { autorizacionVersion: VERSION_POLITICA, autorizacionFecha: new Date() } : {};
    return tx.reserva.create({ data: { ...data, ...autorizacion, comercioId: p.c.id, origen: p.origen, codigo: nuevoCodigo() } });
  });
}
