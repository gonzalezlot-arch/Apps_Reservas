import { numeroWhatsApp } from "@/lib/agenda";
import { DIAS } from "@/lib/fechas";
import { BotonTema } from "@/components/BotonTema";

type C = { nombre: string; tipoNombre: string; direccion: string | null; telefono: string | null; whatsapp: string | null; email: string | null; instagram: string | null; horarios: { dia: number; abierto: boolean; desde: string; hasta: string }[] };

export function CabeceraPublica({ c }: { c: C }) {
  const wa = numeroWhatsApp(c.whatsapp);
  return (
    <header className="bg-[#00A86B] px-4 pb-6 pt-[calc(env(safe-area-inset-top)+1.25rem)] text-[#04140D]">
      <div className="mx-auto flex max-w-5xl items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-3xl font-extrabold leading-tight tracking-tight sm:text-5xl">{c.nombre}</h1>
          <p className="mt-1 text-sm font-medium opacity-80">{c.tipoNombre}{c.direccion ? ` · ${c.direccion}` : ""}</p>
        </div>
        <div className="flex shrink-0 items-center gap-1">
          {wa && <a href={`https://wa.me/${wa}`} target="_blank" rel="noopener" className="hidden rounded-lg bg-[#04140D] px-4 py-2.5 text-sm font-bold text-white sm:inline-flex">Escribir por WhatsApp</a>}
          <BotonTema className="hover:!bg-white/30" />
        </div>
      </div>
    </header>
  );
}

export function InfoComercio({ c }: { c: C }) {
  const wa = numeroWhatsApp(c.whatsapp);
  const fila = (k: string, v: React.ReactNode) => <><dt className="text-slate-500">{k}</dt><dd className="min-w-0 break-words">{v}</dd></>;
  return (
    <aside className="tarjeta space-y-4 text-sm lg:sticky lg:top-4">
      <div>
        <h2 className="mb-2 font-extrabold">Horarios</h2>
        <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-1">
          {[1, 2, 3, 4, 5, 6, 0].map((d) => {
            const h = c.horarios.find((x) => x.dia === d);
            return fila(DIAS[d][0].toUpperCase() + DIAS[d].slice(1), h?.abierto ? `${h.desde} a ${h.hasta === "24:00" ? "00:00" : h.hasta}` : "Cerrado");
          })}
        </dl>
      </div>
      {(c.telefono || wa || c.email || c.instagram || c.direccion) && (
        <div>
          <h2 className="mb-2 font-extrabold">Contacto</h2>
          <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-1">
            {c.direccion && fila("Dirección", c.direccion)}
            {c.telefono && fila("Teléfono", <a className="font-bold text-marca" href={`tel:${c.telefono.replace(/[^\d+]/g, "")}`}>{c.telefono}</a>)}
            {wa && fila("WhatsApp", <a className="font-bold text-marca" href={`https://wa.me/${wa}`} target="_blank" rel="noopener">{c.whatsapp}</a>)}
            {c.email && fila("Correo", c.email)}
            {c.instagram && fila("Instagram", <a className="font-bold text-marca" href={`https://instagram.com/${c.instagram.replace(/^@/, "")}`} target="_blank" rel="noopener">{c.instagram}</a>)}
          </dl>
        </div>
      )}
    </aside>
  );
}
