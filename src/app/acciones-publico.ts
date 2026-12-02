"use server";

import { headers } from "next/headers";
import { z } from "zod";
import { eventoDe, icsReserva, linkGoogleCalendar } from "@/lib/calendario";
import { db } from "@/lib/db";
import { ahora, aHora, esFecha, fechaLarga } from "@/lib/fechas";
import { cargarComercio, disponibilidad, guardarReserva, ReservaError } from "@/lib/reservas";
import { enviarAcuseSolicitud, enviarAvisoSolicitud, enviarConfirmacionReserva, urlApp } from "@/lib/correo";
import { sumarDiasHabiles, TIPOS_SOLICITUD, type TipoSolicitud } from "@/lib/legal";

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

export async function reservarPublico(slug: string, p: { servicioId: number; recursoId: number | null; fecha: string; inicio: number; cliente: string; telefono: string; email: string; nota: string; acepta?: boolean; web?: string }): Promise<ResultadoReserva> {
  if (p.web) return { error: "No se pudo reservar" }; // campo trampa para robots
  const ip = (await headers()).get("x-forwarded-for")?.split(",")[0].trim() || "local";
  if (demasiadas(ip)) return { error: "Hiciste muchas reservas seguidas. Espera unos minutos e intenta de nuevo." };
  const c = await comercioPublico(slug);
  if (!c) return { error: "Este link de reservas no está disponible" };
  if (!esFecha(p.fecha) || !Number.isInteger(p.inicio)) return { error: "Elige día y hora" };
  const d = reservaSchema.safeParse({ cliente: p.cliente ?? "", telefono: p.telefono ?? "", email: p.email ?? "", nota: p.nota ?? "" });
  if (!d.success) return { error: d.error.issues[0].message };
  // Ley 1581 de 2012: sin autorización previa, expresa e informada no se pueden guardar los datos.
  if (p.acepta !== true) return { error: "Para reservar debes autorizar el tratamiento de tus datos personales" };
  // Máximo 3 reservas futuras activas por teléfono en el mismo comercio
  const tel = d.data.telefono.replace(/\D/g, "");
  const activas = await db.reserva.count({ where: { comercioId: c.id, estado: "CONFIRMADA", fecha: { gte: ahora().fecha }, telefono: { contains: tel.slice(-7) } } });
  if (activas >= 3) return { error: "Ya tienes 3 reservas activas en este comercio. Para otra, comunícate con ellos." };
  try {
    const r = await guardarReserva({ c, servicioId: Number(p.servicioId), recursoId: p.recursoId ? Number(p.recursoId) : null, fecha: p.fecha, inicio: p.inicio, datos: d.data, origen: "WEB", paraCliente: true, autorizado: true });
    if (r.email) {
      const ev = eventoDe(r, c, urlApp());
      enviarConfirmacionReserva({
        para: r.email, cliente: r.cliente, comercio: c.nombre, cuando: `${fechaLarga(r.fecha)}, ${aHora(r.inicio)}`,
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

// ---------- Solicitudes de titulares de datos (Ley 1581, art. 14 y 15) ----------
const solicitudSchema = z.object({
  tipo: z.enum(Object.keys(TIPOS_SOLICITUD) as [TipoSolicitud, ...TipoSolicitud[]], { message: "Elige qué necesitas" }),
  nombre: z.string().trim().min(3, "Escribe tu nombre y apellido").max(120),
  documento: z.string().trim().max(30).transform((v) => v || null),
  telefono: z.string().trim().max(40).transform((v) => v || null),
  email: z.string().trim().toLowerCase().email("Escribe un correo válido para responderte").max(190),
  mensaje: z.string().trim().min(5, "Cuéntanos qué necesitas").max(1000),
  comercioTexto: z.string().trim().max(120),
});

export async function enviarSolicitudDatos(_: unknown, form: FormData): Promise<{ error?: string; radicado?: number; vence?: string }> {
  if (form.get("web")) return { error: "No se pudo enviar" }; // campo trampa para robots
  const ip = (await headers()).get("x-forwarded-for")?.split(",")[0].trim() || "local";
  if (demasiadas(ip)) return { error: "Enviaste muchas solicitudes seguidas. Espera unos minutos e intenta de nuevo." };
  const d = solicitudSchema.safeParse(Object.fromEntries(["tipo", "nombre", "documento", "telefono", "email", "mensaje", "comercioTexto"].map((k) => [k, String(form.get(k) ?? "")])));
  if (!d.success) return { error: d.error.issues[0].message };
  const slug = String(form.get("comercio") ?? "").slice(0, 80);
  const c = slug ? await db.comercio.findFirst({ where: { slug, configurado: true }, select: { id: true, nombre: true, email: true } }) : null;
  const { comercioTexto, ...datos } = d.data;
  const fecha = ahora().fecha;
  const vence = sumarDiasHabiles(fecha, TIPOS_SOLICITUD[datos.tipo].plazo);
  // Si el titular escribió el comercio a mano, queda en el mensaje para que W Reserve lo ubique.
  const mensaje = !c && comercioTexto ? `[Comercio: ${comercioTexto}] ${datos.mensaje}`.slice(0, 1000) : datos.mensaje;
  const s = await db.solicitudDatos.create({ data: { ...datos, mensaje, comercioId: c?.id ?? null, fecha, vence } });
  const tipo = TIPOS_SOLICITUD[datos.tipo].nombre;
  const venceTexto = fechaLarga(vence);
  const comercio = c?.nombre ?? (comercioTexto || null);
  const destinos = [...new Set([c?.email, process.env.CORREO_DATOS || process.env.ADMIN_EMAIL].filter((x): x is string => !!x))];
  for (const para of destinos) {
    enviarAvisoSolicitud({ para, comercio, radicado: s.id, tipo, nombre: s.nombre, email: s.email, telefono: s.telefono, documento: s.documento, mensaje: s.mensaje, vence: venceTexto }).catch(() => {});
  }
  enviarAcuseSolicitud({ para: s.email, nombre: s.nombre, radicado: s.id, tipo, comercio: c?.nombre ?? null, vence: venceTexto }).catch(() => {});
  return { radicado: s.id, vence: venceTexto };
}
