import { redirect } from "next/navigation";
import { requerirComercio, requerirSesion } from "@/lib/auth";
import { db } from "@/lib/db";
import { cargarComercio, horarioDelDia } from "@/lib/reservas";
import { ahora, esFecha, esMes, mesDe, sumarDias, diaSemana, aMinutos, diasDelMes } from "@/lib/fechas";
import { modoDe } from "@/lib/agenda";
import { AgendaMes } from "@/components/AgendaMes";
import { rubro } from "@/lib/rubros";
import { AgendaDia } from "@/components/AgendaDia";

export const metadata = { title: "Agenda" };

export default async function Agenda({ searchParams }: { searchParams: Promise<{ fecha?: string; reserva?: string; mes?: string }> }) {
  const sesion = await requerirSesion();
  if (sesion.rol === "SUPERADMIN") redirect("/comercios");
  const s = await requerirComercio();
  const c = (await cargarComercio({ id: s.comercioId }))!;
  const sp = await searchParams;
  const { fecha: hoy, minuto } = ahora();
  const fecha = esFecha(sp.fecha) ? sp.fecha : hoy;
  const rb = rubro(c.tipo);
  const recursosUI = c.recursos.map((r) => ({ id: r.id, nombre: r.nombre, servicios: r.servicios.map((x) => x.servicioId) }));
  const serviciosUI = c.servicios.map(({ id, nombre, duracion, precio, color, detalles }) => ({ id, nombre, duracion, precio, color, detalles }));

  // Comercios que reservan por fecha: calendario del mes en lugar de la agenda por horas
  if (modoDe(c.modo) === "dia") {
    const mes = esMes(sp.mes) ? sp.mes : mesDe(fecha);
    const dias = diasDelMes(mes);
    const reservas = await db.reserva.findMany({ where: { comercioId: c.id, fecha: { gte: dias[0], lte: dias[dias.length - 1] } }, orderBy: [{ fecha: "asc" }, { id: "asc" }] });
    return (
      <AgendaMes key={mes} mes={mes} hoy={hoy} comercio={c.nombre} moneda={c.moneda} diasAbiertos={c.horarios.filter((h) => h.abierto).map((h) => h.dia)}
        servicios={serviciosUI} recursos={recursosUI} reservas={reservas.map((r) => ({ ...r, createdAt: undefined }))}
        etiquetas={{ recurso: rb.recurso, recursos: rb.recursos, cliente: rb.cliente }} abrir={Number(sp.reserva) || undefined} fechaInicial={esFecha(sp.fecha) ? sp.fecha : undefined} />
    );
  }

  const lunes = sumarDias(fecha, -((diaSemana(fecha) + 6) % 7));
  const [reservas, conteo] = await Promise.all([
    db.reserva.findMany({ where: { comercioId: c.id, fecha }, orderBy: { inicio: "asc" } }),
    db.reserva.groupBy({ by: ["fecha"], where: { comercioId: c.id, fecha: { gte: lunes, lte: sumarDias(lunes, 6) }, estado: { not: "CANCELADA" } }, _count: true }),
  ]);
  // Reservas de recursos que ya se quitaron siguen apareciendo en una columna aparte
  const recursos = recursosUI;
  for (const r of reservas) if (r.estado !== "CANCELADA" && !recursos.some((x) => x.id === r.recursoId)) recursos.push({ id: r.recursoId, nombre: `${r.recursoNombre} (quitado)`, servicios: [-1] });
  const abiertos = c.horarios.filter((h) => h.abierto);
  return (
    <AgendaDia
      fecha={fecha} hoy={hoy} minutoAhora={minuto} comercio={c.nombre} moneda={c.moneda}
      horario={horarioDelDia(c, fecha)}
      horarioBase={{ desde: Math.min(...abiertos.map((h) => aMinutos(h.desde)), 8 * 60), hasta: Math.max(...abiertos.map((h) => aMinutos(h.hasta)), 18 * 60) }}
      intervalo={c.intervalo}
      servicios={serviciosUI}
      recursos={recursos}
      reservas={reservas.map((r) => ({ ...r, createdAt: undefined }))}
      semana={Array.from({ length: 7 }, (_, i) => { const f = sumarDias(lunes, i); return { fecha: f, n: conteo.find((x) => x.fecha === f)?._count ?? 0 }; })}
      etiquetas={{ recurso: rb.recurso, recursos: rb.recursos, cliente: rb.cliente }}
      abrir={Number(sp.reserva) || undefined}
    />
  );
}
