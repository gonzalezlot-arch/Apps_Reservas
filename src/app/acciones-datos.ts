"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { requerirComercio, requerirSesion } from "@/lib/auth";
import { ahora } from "@/lib/fechas";
import { reservasDelTitular } from "@/lib/titulares";
import type { Estado } from "./acciones";

// Habeas data: atender solicitudes de titulares y borrar los datos de un cliente.

/**
 * Supresión (Ley 1581, art. 8 lit. e): borra nombre, celular, correo y nota de las reservas del titular.
 * Las reservas quedan anónimas para no descuadrar la agenda ni el historial; las futuras se cancelan.
 */
export async function borrarDatosCliente(_: Estado, form: FormData): Promise<Estado> {
  const s = await requerirComercio();
  if (form.get("confirmo") !== "on") return { error: "Marca la casilla para confirmar" };
  const lista = await reservasDelTitular(s.comercioId, String(form.get("telefono") ?? ""), String(form.get("email") ?? ""));
  if (!lista.length) return { error: "No hay datos de ese cliente para borrar" };
  const { fecha, minuto } = ahora();
  const ids = lista.map((r) => r.id);
  const futuras = lista.filter((r) => r.estado === "CONFIRMADA" && (r.fecha > fecha || (r.fecha === fecha && r.inicio > minuto))).map((r) => r.id);
  await db.$transaction([
    db.reserva.updateMany({ where: { id: { in: futuras }, comercioId: s.comercioId }, data: { estado: "CANCELADA" } }),
    db.reserva.updateMany({
      where: { id: { in: ids }, comercioId: s.comercioId },
      data: { cliente: "Datos eliminados", telefono: "", email: null, nota: null, anonimizada: true },
    }),
  ]);
  revalidatePath("/", "layout");
  redirect(`/proteccion-datos?borradas=${ids.length}&canceladas=${futuras.length}`);
}

/** Marca una solicitud como respondida (o la reabre). El administrador solo ve las de su comercio. */
export async function marcarSolicitud(form: FormData) {
  const s = await requerirSesion();
  const id = Number(form.get("id"));
  const respondida = form.get("respondida") === "1";
  const where: Prisma.SolicitudDatosWhereInput = s.rol === "SUPERADMIN" ? { id } : { id, comercioId: s.comercioId ?? -1 };
  await db.solicitudDatos.updateMany({ where, data: { respondida, respondidaAt: respondida ? new Date() : null } });
  revalidatePath("/proteccion-datos");
}
