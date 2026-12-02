import Link from "next/link";

/** Enlaces legales del pie: política de datos, términos y canal de solicitudes de titulares. */
export function PieLegal({ slug, className = "" }: { slug?: string; className?: string }) {
  const q = slug ? `?comercio=${encodeURIComponent(slug)}` : "";
  return (
    <nav aria-label="Información legal" className={`flex flex-wrap justify-center gap-x-4 gap-y-1 text-xs text-slate-500 ${className}`}>
      <Link href={`/privacidad${q}`} className="hover:underline">Política de tratamiento de datos</Link>
      <Link href={`/datos${q}`} className="hover:underline">Solicitudes sobre tus datos</Link>
      <Link href="/terminos" className="hover:underline">Términos para comercios</Link>
    </nav>
  );
}

/** Pie de las páginas públicas de reserva. */
export function PiePublico({ slug }: { slug: string }) {
  return (
    <footer className="mx-auto max-w-5xl space-y-1 border-t border-slate-200 px-4 py-4">
      <PieLegal slug={slug} />
      <p className="text-center text-xs text-slate-400">Reservas con <b>W</b> Reserve</p>
    </footer>
  );
}
