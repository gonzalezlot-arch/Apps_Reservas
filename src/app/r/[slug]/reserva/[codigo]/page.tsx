import Link from "next/link";
import { db } from "@/lib/db";
import { rubro } from "@/lib/rubros";
import { ahora, aHora, dinero, duracionTexto, fechaLarga } from "@/lib/fechas";
import { ESTADOS } from "@/lib/estados";
import { CabeceraPublica, InfoComercio } from "@/components/CabeceraPublica";
import { CancelarReserva } from "@/components/CancelarReserva";
import { eventoDe, linkGoogleCalendar } from "@/lib/calendario";
import { urlApp } from "@/lib/correo";

export const dynamic = "force-dynamic";
export const metadata = { title: "Tu reserva", robots: { index: false } };

// Se llega con el código secreto de la reserva: solo quien lo tiene ve estos datos.
export default async function MiReserva({ params, searchParams }: { params: Promise<{ slug: string; codigo: string }>; searchParams: Promise<{ nueva?: string }> }) {
  const { slug, codigo } = await params;
  const { nueva } = await searchParams;
  const r = await db.reserva.findUnique({ where: { codigo }, include: { servicio: { select: { detalles: true } }, comercio: { include: { horarios: { orderBy: { dia: "asc" } } } } } });
  if (!r || r.comercio.slug !== slug) {
    return <main className="flex min-h-screen items-center justify-center p-4"><div className="tarjeta max-w-sm text-center"><h1 className="text-xl font-extrabold">Reserva no encontrada</h1></div></main>;
  }
  const c = { ...r.comercio, tipoNombre: rubro(r.comercio.tipo).nombre };
  const { fecha, minuto } = ahora();
  const porDia = r.comercio.modo === "dia";
  const futura = r.fecha > fecha || (r.fecha === fecha && r.inicio > minuto);
  const fila = (k: string, v: React.ReactNode) => <><dt className="text-slate-500">{k}</dt><dd className="min-w-0 break-words font-medium">{v}</dd></>;
  return (
    <div className="min-h-screen">
      <CabeceraPublica c={c} />
      <main className="mx-auto grid max-w-5xl items-start gap-6 px-4 py-6 lg:grid-cols-[minmax(0,1fr)_18rem]">
        <section className={`rounded-xl border-2 border-marca-oscuro p-5 ${r.estado === "CANCELADA" ? "bg-rosa text-rosa-texto" : "bg-emerald-100"}`}>
          <h2 className="text-3xl font-extrabold tracking-tight">{r.estado === "CANCELADA" ? "Reserva cancelada" : nueva ? "¡Reserva confirmada!" : "Tu reserva"}</h2>
          {r.estado !== "CANCELADA" && nueva && <p className="mt-1">Te esperamos, {r.cliente.split(" ")[0]}. Guarda este link para ver o cancelar tu reserva.</p>}
          <dl className="mt-4 grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-1.5">
            {fila("Cuándo", porDia ? fechaLarga(r.fecha) : `${fechaLarga(r.fecha)}, ${aHora(r.inicio)}`)}
            {fila("Servicio", `${r.servicioNombre} · ${duracionTexto(r.duracion)}`)}
            {r.servicio.detalles && fila("Detalles", <span className="whitespace-pre-line font-normal">{r.servicio.detalles}</span>)}
            {fila(rubro(r.comercio.tipo).recurso, r.recursoNombre)}
            {r.precio > 0 && fila("Precio", dinero(r.precio, r.comercio.moneda))}
            {fila("A nombre de", r.cliente)}
            {fila("Estado", ESTADOS[r.estado])}
          </dl>
          {r.estado === "CONFIRMADA" && futura && (
            <div className="mt-5">
              <p className="text-sm font-bold">Agrégala a tu calendario</p>
              <div className="mt-2 flex flex-wrap gap-2">
                <a href={linkGoogleCalendar(eventoDe(r, r.comercio, urlApp()))} target="_blank" rel="noopener noreferrer" className="btn-sec">Google Calendar</a>
                <a href={`/r/${slug}/reserva/${r.codigo}/calendario`} className="btn-sec">iPhone u Outlook</a>
              </div>
            </div>
          )}
          <div className="mt-5 flex flex-wrap items-start gap-3">
            {r.estado === "CONFIRMADA" && futura && <CancelarReserva codigo={r.codigo} />}
            <Link href={`/r/${slug}`} className="btn-sec">Hacer otra reserva</Link>
          </div>
        </section>
        <InfoComercio c={c} />
      </main>
    </div>
  );
}
