import { redirect } from "next/navigation";
import { requerirComercio, requerirSesion } from "@/lib/auth";
import { db } from "@/lib/db";
import { cargarComercio, horarioDelDia } from "@/lib/reservas";
import { ahora, esFecha, sumarDias, diaSemana, aMinutos } from "@/lib/fechas";
import { rubro } from "@/lib/rubros";
import { AgendaDia } from "@/components/AgendaDia";

export const metadata = { title: "Agenda" };

export default async function Agenda({ searchParams }: { searchParams: Promise<{ fecha?: string; reserva?: string }> }) {
  const sesion = await requerirSesion();
  if (sesion.rol === "SUPERADMIN") redirect("/comercios");
  const s = await requerirComercio();
  const c = (await cargarComercio({ id: s.comercioId }))!;
  const sp = await searchParams;
  const { fecha: hoy, minuto } = ahora();
  const fecha = esFecha(sp.fecha) ? sp.fecha : hoy;
  const lunes = sumarDias(fecha, -((diaSemana(fecha) + 6) % 7));
  const [reservas, conteo] = await Promise.all([
    db.reserva.findMany({ where: { comercioId: c.id, fecha }, orderBy: { inicio: "asc" } }),
    db.reserva.groupBy({ by: ["fecha"], where: { comercioId: c.id, fecha: { gte: lunes, lte: sumarDias(lunes, 6) }, estado: { not: "CANCELADA" } }, _count: true }),
  ]);
  // Reservas de recursos que ya se quitaron siguen apareciendo en una columna aparte
  const recursos = c.recursos.map((r) => ({ id: r.id, nombre: r.nombre, servicios: r.servicios.map((x) => x.servicioId) }));
  for (const r of reservas) if (r.estado !== "CANCELADA" && !recursos.some((x) => x.id === r.recursoId)) recursos.push({ id: r.recursoId, nombre: `${r.recursoNombre} (quitado)`, servicios: [-1] });
  const rb = rubro(c.tipo);
  const abiertos = c.horarios.filter((h) => h.abierto);
  return (
    <AgendaDia
      fecha={fecha} hoy={hoy} minutoAhora={minuto} comercio={c.nombre} moneda={c.moneda}
      horario={horarioDelDia(c, fecha)}
      horarioBase={{ desde: Math.min(...abiertos.map((h) => aMinutos(h.desde)), 8 * 60), hasta: Math.max(...abiertos.map((h) => aMinutos(h.hasta)), 18 * 60) }}
      intervalo={c.intervalo}
      servicios={c.servicios.map(({ id, nombre, duracion, precio, color }) => ({ id, nombre, duracion, precio, color }))}
      recursos={recursos}
      reservas={reservas.map((r) => ({ ...r, createdAt: undefined }))}
      semana={Array.from({ length: 7 }, (_, i) => { const f = sumarDias(lunes, i); return { fecha: f, n: conteo.find((x) => x.fecha === f)?._count ?? 0 }; })}
      etiquetas={{ recurso: rb.recurso, recursos: rb.recursos, cliente: rb.cliente, salud: rb.salud }}
      abrir={Number(sp.reserva) || undefined}
    />
  );
}
