"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { requerirComercio } from "@/lib/auth";
import { rubro, RUBROS } from "@/lib/rubros";
import { aSlug } from "@/lib/agenda";
import { slugLibre } from "@/lib/slug";
import { aMinutos, esFecha, esHora } from "@/lib/fechas";
import { cargarComercio, disponibilidad, guardarReserva, ReservaError } from "@/lib/reservas";
import { VERSION_TERMINOS } from "@/lib/legal";
import type { Estado } from "./acciones";

// Regla de aislamiento: todo se filtra por el comercioId de la sesión.

const txt = (max: number) => z.string().trim().max(max).transform((v) => (v === "" ? null : v));

const contactoSchema = z.object({
  nombre: z.string().trim().min(2, "Escribe el nombre del comercio").max(120),
  telefono: txt(40), whatsapp: txt(40), email: z.union([z.literal(""), z.string().trim().toLowerCase().email("Escribe un correo válido").max(190)]).transform((v) => v || null),
  instagram: txt(80), direccion: txt(200),
});

function leerContacto(form: FormData) {
  return contactoSchema.safeParse(Object.fromEntries(["nombre", "telefono", "whatsapp", "email", "instagram", "direccion"].map((k) => [k, String(form.get(k) ?? "")])));
}

/** Lee los 7 días del formulario: h{d}_on, h{d}_desde, h{d}_hasta. */
function leerHorario(form: FormData): { dia: number; abierto: boolean; desde: string; hasta: string }[] | string {
  const out = [];
  for (let dia = 0; dia < 7; dia++) {
    const abierto = form.get(`h${dia}_on`) === "on";
    const desde = String(form.get(`h${dia}_desde`) || "09:00");
    let hasta = String(form.get(`h${dia}_hasta`) || "18:00");
    if (hasta === "00:00" || hasta === "23:59") hasta = "24:00";
    if (!esHora(desde) || !esHora(hasta)) return "Revisa las horas del horario";
    if (abierto && aMinutos(hasta) <= aMinutos(desde)) return "En cada día abierto, la hora de cierre debe ser después de la de apertura";
    out.push({ dia, abierto, desde, hasta });
  }
  if (!out.some((d) => d.abierto)) return "Marca al menos un día de atención";
  return out;
}

async function guardarHorario(comercioId: number, dias: { dia: number; abierto: boolean; desde: string; hasta: string }[]) {
  await db.$transaction(dias.map((d) => db.horario.upsert({ where: { comercioId_dia: { comercioId, dia: d.dia } }, create: { comercioId, ...d }, update: d })));
}

/** Asistente inicial: tipo de comercio, nombre, horarios y contacto. */
export async function configurarComercio(_: Estado, form: FormData): Promise<Estado> {
  const s = await requerirComercio({ aunSinConfigurar: true });
  const tipo = String(form.get("tipo") ?? "");
  if (!RUBROS[tipo]) return { error: "Elige el tipo de comercio" };
  const contacto = leerContacto(form);
  if (!contacto.success) return { error: contacto.error.issues[0].message };
  const horario = leerHorario(form);
  if (typeof horario === "string") return { error: horario };
  let lista: unknown;
  try { lista = JSON.parse(String(form.get("servicios") ?? "[]")); } catch { lista = null; }
  const servicios = z.array(servicioSchema.omit({ color: true }).extend({ precio: z.coerce.number().int().min(0).max(1_000_000_000) }))
    .min(1, "Agrega al menos un servicio").max(50, "Máximo 50 servicios").safeParse(lista);
  if (!servicios.success) return { error: servicios.error.issues[0].message };
  if (form.get("terminos") !== "on") return { error: "Para continuar, acepta los Términos para comercios" };
  const r = rubro(tipo);
  const c = await db.comercio.findUniqueOrThrow({ where: { id: s.comercioId }, include: { _count: { select: { servicios: true, recursos: true } } } });
  await guardarHorario(c.id, horario);
  if (!c._count.servicios) await db.servicio.createMany({ data: servicios.data.map((x, i) => ({ comercioId: c.id, ...x, color: i % 8, orden: i })) });
  if (!c._count.recursos) await db.recurso.createMany({ data: r.nombresRecursos.map((nombre, i) => ({ comercioId: c.id, nombre, orden: i })) });
  await db.comercio.update({
    where: { id: c.id },
    data: {
      ...contacto.data, tipo, intervalo: c.configurado ? c.intervalo : r.intervalo, configurado: true,
      terminosVersion: VERSION_TERMINOS, terminosFecha: new Date(), terminosUserId: s.userId,
      slug: c.configurado ? c.slug : await slugLibre(contacto.data.nombre, c.id),
    },
  });
  redirect("/configurar/listo");
}

/** Datos, horarios y reglas de reserva desde "Mi comercio". */
export async function guardarDatos(_: Estado, form: FormData): Promise<Estado> {
  const s = await requerirComercio();
  const contacto = leerContacto(form);
  if (!contacto.success) return { error: contacto.error.issues[0].message };
  const horario = leerHorario(form);
  if (typeof horario === "string") return { error: horario };
  const tipo = String(form.get("tipo") ?? "");
  const intervalo = Number(form.get("intervalo"));
  const diasMaximo = Number(form.get("diasMaximo"));
  const moneda = String(form.get("moneda") ?? "$").trim().slice(0, 5) || "$";
  if (!RUBROS[tipo]) return { error: "Tipo de comercio inválido" };
  if (![5, 10, 15, 20, 30, 60].includes(intervalo)) return { error: "Intervalo inválido" };
  if (!Number.isInteger(diasMaximo) || diasMaximo < 1 || diasMaximo > 365) return { error: "Los días de anticipación deben estar entre 1 y 365" };
  const slugPedido = aSlug(String(form.get("slug") ?? ""));
  const otro = await db.comercio.findUnique({ where: { slug: slugPedido }, select: { id: true } });
  if (otro && otro.id !== s.comercioId) return { error: `El link "${slugPedido}" ya lo usa otro comercio. Prueba con otro.` };
  await guardarHorario(s.comercioId, horario);
  await db.comercio.update({ where: { id: s.comercioId }, data: { ...contacto.data, tipo, intervalo, diasMaximo, moneda, slug: slugPedido } });
  revalidatePath("/", "layout");
  return { ok: "Cambios guardados" };
}

// ---------- Servicios ----------
const servicioSchema = z.object({
  nombre: z.string().trim().min(2, "Escribe el nombre del servicio").max(120),
  duracion: z.coerce.number().int().min(5, "La duración mínima es 5 minutos").max(720, "La duración máxima es 12 horas"),
  precio: z.string().transform((v) => Number(v.replace(/[^\d]/g, "") || 0)).pipe(z.number().int().min(0)),
  color: z.coerce.number().int().min(0).max(7),
});

export async function guardarServicio(_: Estado, form: FormData): Promise<Estado> {
  const s = await requerirComercio();
  const r = servicioSchema.safeParse({ nombre: form.get("nombre"), duracion: form.get("duracion"), precio: String(form.get("precio") ?? "0"), color: form.get("color") ?? 0 });
  if (!r.success) return { error: r.error.issues[0].message };
  const id = Number(form.get("id") || 0);
  if (id) await db.servicio.update({ where: { id, comercioId: s.comercioId }, data: r.data });
  else await db.servicio.create({ data: { ...r.data, comercioId: s.comercioId, orden: Date.now() % 1_000_000_000 } });
  revalidatePath("/comercio");
  return { ok: id ? "Servicio guardado" : "Servicio agregado" };
}

export async function quitarServicio(form: FormData) {
  const s = await requerirComercio();
  await db.servicio.update({ where: { id: Number(form.get("id")), comercioId: s.comercioId }, data: { activo: false } });
  await db.recursoServicio.deleteMany({ where: { servicioId: Number(form.get("id")), servicio: { comercioId: s.comercioId } } });
  revalidatePath("/comercio");
}

// ---------- Profesionales / canchas ----------
export async function guardarRecurso(_: Estado, form: FormData): Promise<Estado> {
  const s = await requerirComercio();
  const nombre = String(form.get("nombre") ?? "").trim();
  if (nombre.length < 2 || nombre.length > 120) return { error: "Escribe el nombre" };
  const pedidos = form.getAll("servicios").map(Number);
  const validos = (await db.servicio.findMany({ where: { comercioId: s.comercioId, activo: true, id: { in: pedidos } }, select: { id: true } })).map((x) => x.id);
  let id = Number(form.get("id") || 0);
  if (id) await db.recurso.update({ where: { id, comercioId: s.comercioId }, data: { nombre } });
  else id = (await db.recurso.create({ data: { nombre, comercioId: s.comercioId, orden: Date.now() % 1_000_000_000 } })).id;
  await db.$transaction([
    db.recursoServicio.deleteMany({ where: { recursoId: id } }),
    db.recursoServicio.createMany({ data: validos.map((servicioId) => ({ recursoId: id, servicioId })) }),
  ]);
  revalidatePath("/comercio");
  return { ok: "Guardado" };
}

export async function quitarRecurso(form: FormData) {
  const s = await requerirComercio();
  await db.recurso.update({ where: { id: Number(form.get("id")), comercioId: s.comercioId }, data: { activo: false } });
  revalidatePath("/comercio");
}

// ---------- Reservas del comercio ----------
export async function horariosAdmin(servicioId: number, recursoId: number | null, fecha: string, excluir?: number) {
  const s = await requerirComercio();
  if (!esFecha(fecha)) return [];
  const c = await cargarComercio({ id: s.comercioId });
  if (!c) return [];
  return disponibilidad(c, Number(servicioId), recursoId ? Number(recursoId) : null, fecha, { excluir: excluir ? Number(excluir) : undefined });
}

const datosCliente = z.object({
  cliente: z.string().trim().min(2, "Escribe el nombre").max(120),
  telefono: z.string().trim().min(7, "Escribe un teléfono válido").max(40),
  nota: txt(300),
});

export async function reservarAdmin(_: Estado, form: FormData): Promise<Estado> {
  const s = await requerirComercio();
  const fecha = String(form.get("fecha") ?? "");
  const inicio = Number(form.get("inicio"));
  const datos = datosCliente.safeParse({ cliente: form.get("cliente") ?? "", telefono: form.get("telefono") ?? "", nota: form.get("nota") ?? "" });
  if (!esFecha(fecha)) return { error: "Elige una fecha" };
  if (!Number.isInteger(inicio) || !form.get("inicio")) return { error: "Elige un horario" };
  if (!datos.success) return { error: datos.error.issues[0].message };
  const c = await cargarComercio({ id: s.comercioId });
  if (!c) return { error: "Comercio no encontrado" };
  const id = Number(form.get("id") || 0) || undefined;
  if (id && !(await db.reserva.findFirst({ where: { id, comercioId: s.comercioId } }))) return { error: "Reserva no encontrada" };
  // Ley 1581: el comercio confirma que el cliente le dio su autorización (al reprogramar ya existe).
  if (!id && form.get("autoriza") !== "on") return { error: "Confirma que el cliente autorizó el registro de sus datos" };
  try {
    await guardarReserva({ c, id, servicioId: Number(form.get("servicioId")), recursoId: Number(form.get("recursoId")) || null, fecha, inicio, datos: datos.data, origen: "ADMIN", paraCliente: false, autorizado: !id });
  } catch (e) {
    if (e instanceof ReservaError) return { error: e.message };
    throw e;
  }
  revalidatePath("/");
  return { ok: id ? "Reserva reprogramada" : "Reserva creada" };
}

export async function cambiarEstadoReserva(id: number, estado: "CONFIRMADA" | "ATENDIDA" | "NO_VINO" | "CANCELADA") {
  const s = await requerirComercio();
  if (!["CONFIRMADA", "ATENDIDA", "NO_VINO", "CANCELADA"].includes(estado)) return;
  await db.reserva.updateMany({ where: { id: Number(id), comercioId: s.comercioId }, data: { estado } });
  revalidatePath("/");
  revalidatePath("/reservas");
}

// ---------- Términos para comercios ----------
/** El administrador acepta la versión vigente de los Términos (contrato de transmisión de datos). */
export async function aceptarTerminos(_: Estado, form: FormData): Promise<Estado> {
  const s = await requerirComercio({ aunSinConfigurar: true });
  if (form.get("terminos") !== "on") return { error: "Marca la casilla para aceptar los términos" };
  await db.comercio.update({ where: { id: s.comercioId }, data: { terminosVersion: VERSION_TERMINOS, terminosFecha: new Date(), terminosUserId: s.userId } });
  revalidatePath("/", "layout");
  return { ok: "Términos aceptados. Gracias." };
}
