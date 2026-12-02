import Link from "next/link";
import { requerirComercio } from "@/lib/auth";
import { cargarComercio } from "@/lib/reservas";
import { urlApp } from "@/lib/correo";
import { dinero, duracionTexto } from "@/lib/fechas";
import { LinkPublico } from "@/components/MiComercio";
import { PasosConfig } from "@/components/PasosConfig";
import { Marca } from "@/components/Marca";
import { BotonTema } from "@/components/BotonTema";

export const dynamic = "force-dynamic";
export const metadata = { title: "Comparte tu link" };

// Etapa 4 del asistente: compartir el link de reservas.
export default async function ConfigListo() {
  const s = await requerirComercio();
  const c = (await cargarComercio({ id: s.comercioId }))!;
  const abiertos = c.horarios.filter((h) => h.abierto).length;
  return (
    <main className="min-h-screen px-4 py-6">
      <div className="mx-auto mb-6 flex max-w-3xl items-center justify-between"><Marca /><BotonTema /></div>
      <div className="mx-auto max-w-3xl">
        <h1 className="text-3xl font-extrabold tracking-tight">Configura tu comercio</h1>
        <p className="mt-1 text-slate-500">Última etapa: comparte tu link y empieza a recibir reservas.</p>
        <PasosConfig paso={3} />
        <LinkPublico url={`${urlApp()}/r/${c.slug}`} nuevo nombre={c.nombre} />
        <section className="tarjeta mt-4">
          <h2 className="text-lg font-bold">Resumen de {c.nombre}</h2>
          <p className="mt-1 text-sm text-slate-500">Atiendes {abiertos} {abiertos === 1 ? "día" : "días"} a la semana y ofreces {c.servicios.length} {c.servicios.length === 1 ? "servicio" : "servicios"}:</p>
          <ul className="mt-2 divide-y divide-slate-100">
            {c.servicios.map((x) => (
              <li key={x.id} className="flex justify-between gap-3 py-1.5 text-sm"><span className="font-medium">{x.nombre}</span><span className="text-slate-500">{duracionTexto(x.duracion)}{x.precio ? ` · ${dinero(x.precio, c.moneda)}` : ""}</span></li>
            ))}
          </ul>
          <div className="mt-4 flex flex-wrap gap-2">
            <Link href="/" className="btn">Ir a mi agenda</Link>
            <Link href="/comercio" className="btn-sec">Ajustar mi comercio</Link>
          </div>
        </section>
      </div>
    </main>
  );
}
