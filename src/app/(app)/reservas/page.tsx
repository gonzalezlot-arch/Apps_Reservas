import Link from "next/link";
import type { Prisma } from "@prisma/client";
import { requerirComercio } from "@/lib/auth";
import { db } from "@/lib/db";
import { ahora, aHora, fechaLarga } from "@/lib/fechas";
import { COLOR_ESTADO, ESTADOS } from "@/lib/estados";

export const metadata = { title: "Reservas" };

const FILTROS = { proximas: "Próximas", pasadas: "Pasadas", canceladas: "Canceladas", web: "Hechas desde el link", todas: "Todas" } as const;

export default async function Reservas({ searchParams }: { searchParams: Promise<{ q?: string; f?: string }> }) {
  const s = await requerirComercio();
  const porDia = (await db.comercio.findUnique({ where: { id: s.comercioId }, select: { modo: true } }))?.modo === "dia";
  const sp = await searchParams;
  const f = (sp.f && sp.f in FILTROS ? sp.f : "proximas") as keyof typeof FILTROS;
  const q = (sp.q ?? "").trim().slice(0, 80);
  const { fecha: hoy } = ahora();
  const where: Prisma.ReservaWhereInput = { comercioId: s.comercioId };
  if (f === "proximas") Object.assign(where, { fecha: { gte: hoy }, estado: "CONFIRMADA" });
  if (f === "pasadas") Object.assign(where, { fecha: { lt: hoy }, estado: { not: "CANCELADA" } });
  if (f === "canceladas") where.estado = "CANCELADA";
  if (f === "web") where.origen = "WEB";
  if (q) where.OR = [{ cliente: { contains: q } }, { telefono: { contains: q } }, { servicioNombre: { contains: q } }, { recursoNombre: { contains: q } }];
  const asc = f === "proximas";
  const lista = await db.reserva.findMany({ where, orderBy: [{ fecha: asc ? "asc" : "desc" }, { inicio: asc ? "asc" : "desc" }], take: 300 });
  const grupos = new Map<string, typeof lista>();
  for (const r of lista) grupos.set(r.fecha, [...(grupos.get(r.fecha) ?? []), r]);
  return (
    <div className="space-y-4">
      <h1 className="text-3xl font-extrabold tracking-tight">Reservas</h1>
      <form className="flex flex-wrap gap-2">
        <input name="q" defaultValue={q} placeholder="Buscar por nombre, teléfono o servicio" className="campo !mt-0 min-w-56 flex-1" type="search" />
        <select name="f" defaultValue={f} className="campo !mt-0 !w-auto">{Object.entries(FILTROS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
        <button className="btn">Buscar</button>
      </form>
      {!lista.length && <div className="rounded-xl border-2 border-dashed border-slate-300 p-8 text-center text-slate-500">{q || f !== "proximas" ? "Nada coincide con la búsqueda." : "No hay reservas próximas. Comparte tu link para que lleguen."}</div>}
      {[...grupos].map(([fecha, rs]) => (
        <section key={fecha}>
          <h2 className="mb-1 border-b-2 border-marca-oscuro pb-1 font-extrabold">{fechaLarga(fecha)}{fecha === hoy ? " · hoy" : ""}</h2>
          <ul>
            {rs.map((r) => (
              <li key={r.id}>
                <Link href={`/?fecha=${r.fecha}&reserva=${r.id}`} className="grid grid-cols-[3.5rem_minmax(0,1fr)_auto] items-center gap-3 border-b border-slate-200 px-1 py-2.5 hover:bg-white">
                  <b className="text-lg tabular-nums">{porDia ? <span className="text-sm text-slate-500">Día</span> : aHora(r.inicio)}</b>
                  <span className="min-w-0"><b className="block truncate">{r.cliente}</b><span className="block truncate text-sm text-slate-500">{r.servicioNombre} · {r.recursoNombre} · {r.telefono}</span></span>
                  <span className={`chip ${COLOR_ESTADO[r.estado]}`}>{ESTADOS[r.estado]}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
