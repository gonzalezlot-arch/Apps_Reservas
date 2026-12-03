import type { Metadata } from "next";
import { cargarComercio } from "@/lib/reservas";
import { rubro } from "@/lib/rubros";
import { ahora } from "@/lib/fechas";
import { modoDe } from "@/lib/agenda";
import { ReservaPublica } from "@/components/ReservaPublica";
import { CabeceraPublica, InfoComercio } from "@/components/CabeceraPublica";

export const dynamic = "force-dynamic";

// Página pública de un solo comercio: no muestra nada de otros comercios ni datos de otras reservas.
async function comercio(slug: string) {
  const c = await cargarComercio({ slug });
  return c && c.activo && c.configurado ? c : null;
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const c = await comercio((await params).slug);
  return { title: c ? `Reservar en ${c.nombre}` : "W Reserve", description: c ? `Reserva tu turno en ${c.nombre} en línea` : undefined };
}

export default async function PaginaPublica({ params }: { params: Promise<{ slug: string }> }) {
  const c = await comercio((await params).slug);
  if (!c) {
    return (
      <main className="flex min-h-screen items-center justify-center p-4">
        <div className="tarjeta max-w-sm text-center"><h1 className="mb-2 text-xl font-extrabold">Este link de reservas no está disponible</h1><p className="text-sm text-slate-500">Pídele al comercio que te comparta el link actualizado.</p></div>
      </main>
    );
  }
  const r = rubro(c.tipo);
  const datos = { ...c, tipoNombre: r.nombre };
  return (
    <div className="min-h-screen">
      <CabeceraPublica c={datos} />
      <main className="mx-auto grid max-w-5xl items-start gap-6 px-4 py-6 lg:grid-cols-[minmax(0,1fr)_18rem]">
        <div>
          <h2 className="mb-4 text-2xl font-extrabold tracking-tight">{modoDe(c.modo) === "dia" ? "Reserva tu fecha" : "Reserva tu turno"}</h2>
          {c.servicios.length && c.recursos.length ? (
            <ReservaPublica slug={c.slug} modo={modoDe(c.modo)} moneda={c.moneda} hoy={ahora().fecha} diasMaximo={c.diasMaximo} diasAbiertos={c.horarios.filter((h) => h.abierto).map((h) => h.dia)}
              servicios={c.servicios.map(({ id, nombre, duracion, precio, color, detalles }) => ({ id, nombre, duracion, precio, color, detalles }))}
              recursos={c.recursos.map((x) => ({ id: x.id, nombre: x.nombre, servicios: x.servicios.map((y) => y.servicioId) }))} etiquetaRecurso={r.recurso} />
          ) : <p className="tarjeta">Este comercio todavía no tiene servicios disponibles para reservar.</p>}
        </div>
        <InfoComercio c={datos} />
      </main>
    </div>
  );
}
