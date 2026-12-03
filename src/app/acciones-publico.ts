"use server";

import { headers } from "next/headers";
import { z } from "zod";
import { eventoDe, icsReserva, linkGoogleCalendar } from "@/lib/calendario";
import { db } from "@/lib/db";
import { ahora, aHora, diasEntre, esFecha, fechaLarga, sumarDias } from "@/lib/fechas";
import { cargarComercio, disponibilidad, disponibilidadDias, guardarReserva, ReservaError } from "@/lib/reservas";
import { modoDe } from "@/lib/agenda";
import { enviarConfirmacionReserva, urlApp } from "@/lib/correo";

// Acciones de la página pública /r/<slug>. No requieren cuenta y solo tocan el comercio del link.

async function comercioPublico(slug: string) {
  const c = await cargarComercio({ slug: String(slug) });
  return c && c.activo && c.configurado ? c : null;
}

export async function horariosPublicos(slug: string, servicioId: number, recursoId: number | null, fecha: string) {
  if (!esFecha(fecha)) return [];
  const c = await comercioPublico(slug);
  if (!c) return [];
  // Solo se devuelven horas: nunca nombres ni datos de otras reservas.
  return (await disponibilidad(c, Number(servicioId), recursoId ? Number(recursoId) : null, fecha, { paraCliente: true })).map((x) => x.inicio);
}

/** Modo por fecha: fechas libres entre `desde` y `hasta` (máximo 62 días), cada una con su hora de inicio. */
export async function fechasLibresPublicas(slug: string, servicioId: number, recursoId: number | null, desde: string, hasta: string) {
  if (!esFecha(desde) || !esFecha(hasta)) return [];
  const n = diasEntre(desde, hasta);
  if (n < 0 || n > 62) return [];
  const c = await comercioPublico(slug);
  if (!c) return [];
  const fechas = Array.from({ length: n + 1 }, (_, i) => sumarDias(desde, i));
  const libres = await disponibilidadDias(c, Number(servicioId), recursoId ? Number(recursoId) : null, fechas, { paraCliente: true });
  return [...libres].filter(([, l]) => l.length).map(([fecha, l]) => ({ fecha, inicio: l[0].inicio }));
}

const porIp = new Map<string, number[]>();
function demasiadas(ip: string) {
  const t = Date.now();
  const l = (porIp.get(ip) ?? []).filter((x) => t - x < 15 * 60_000);
  l.push(t);
  porIp.set(ip, l);
  return l.length > 8;
}

const reservaSchema = z.object({
  cliente: z.string().trim().min(3, "Escribe tu nombre y apellido").max(120),
  telefono: z.string().trim().regex(/^[\d\s+()-]{7,20}$/, "Escribe un teléfono válido"),
  email: z.union([z.literal(""), z.string().trim().toLowerCase().email("Escribe un correo válido").max(190)]).transform((v) => v || null),
  nota: z.string().trim().max(300).transform((v) => v || null),
});

export type ResultadoReserva = { error?: string; codigo?: string };

export async function reservarPublico(slug: string, p: { servicioId: number; recursoId: number | null; fecha: string; inicio: number; cliente: string; telefono: string; email: string; nota: string; web?: string }): Promise<ResultadoReserva> {
  if (p.web) return { error: "No se pudo reservar" }; // campo trampa para robots
  const ip = (await headers()).get("x-forwarded-for")?.split(",")[0].trim() || "local";
  if (demasiadas(ip)) return { error: "Hiciste muchas reservas seguidas. Espera unos minutos e intenta de nuevo." };
  const c = await comercioPublico(slug);
  if (!c) return { error: "Este link de reservas no está disponible" };
  if (!esFecha(p.fecha) || !Number.isInteger(p.inicio)) return { error: modoDe(c.modo) === "dia" ? "Elige la fecha" : "Elige día y hora" };
  const d = reservaSchema.safeParse({ cliente: p.cliente ?? "", telefono: p.telefono ?? "", email: p.email ?? "", nota: p.nota ?? "" });
  if (!d.success) return { error: d.error.issues[0].message };
  // Máximo 3 reservas futuras activas por teléfono en el mismo comercio
  const tel = d.data.telefono.replace(/\D/g, "");
  const activas = await db.reserva.count({ where: { comercioId: c.id, estado: "CONFIRMADA", fecha: { gte: ahora().fecha }, telefono: { contains: tel.slice(-7) } } });
  if (activas >= 3) return { error: "Ya tienes 3 reservas activas en este comercio. Para otra, comunícate con ellos." };
  try {
    const r = await guardarReserva({ c, servicioId: Number(p.servicioId), recursoId: p.recursoId ? Number(p.recursoId) : null, fecha: p.fecha, inicio: p.inicio, datos: d.data, origen: "WEB", paraCliente: true });
    if (r.email) {
      const ev = eventoDe(r, c, urlApp());
      enviarConfirmacionReserva({
        para: r.email, cliente: r.cliente, comercio: c.nombre, cuando: modoDe(c.modo) === "dia" ? fechaLarga(r.fecha) : `${fechaLarga(r.fecha)}, ${aHora(r.inicio)}`,
        servicio: r.servicioNombre, recurso: r.recursoNombre, link: ev.url, ics: icsReserva(ev), google: linkGoogleCalendar(ev),
      }).catch(() => {});
    }
    return { codigo: r.codigo };
  } catch (e) {
    if (e instanceof ReservaError) return { error: e.message };
    throw e;
  }
}

export async function cancelarPublico(codigo: string): Promise<{ error?: string }> {
  const r = await db.reserva.findUnique({ where: { codigo: String(codigo) } });
  if (!r) return { error: "Reserva no encontrada" };
  const { fecha, minuto } = ahora();
  if (r.estado !== "CONFIRMADA") return { error: "Esta reserva ya no se puede cancelar" };
  if (r.fecha < fecha || (r.fecha === fecha && r.inicio <= minuto)) return { error: "La hora de la reserva ya pasó" };
  await db.reserva.update({ where: { id: r.id }, data: { estado: "CANCELADA" } });
  return {};
}
