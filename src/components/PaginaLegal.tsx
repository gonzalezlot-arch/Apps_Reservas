import Link from "next/link";
import { Marca } from "@/components/Marca";
import { BotonTema } from "@/components/BotonTema";
import { PieLegal } from "@/components/PieLegal";

/** Marco de las páginas legales públicas: política de datos, términos y solicitudes. */
export function PaginaLegal({ titulo, subtitulo, slug, children }: { titulo: string; subtitulo?: React.ReactNode; slug?: string; children: React.ReactNode }) {
  return (
    <div className="min-h-screen">
      <header className="mx-auto flex max-w-3xl items-center justify-between px-4 py-4">
        <Link href={slug ? `/r/${slug}` : "/login"}><Marca /></Link>
        <BotonTema />
      </header>
      <main className="mx-auto max-w-3xl px-4 pb-8">
        <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">{titulo}</h1>
        {subtitulo && <div className="mt-1 text-sm text-slate-500">{subtitulo}</div>}
        <div className="legal mt-6">{children}</div>
      </main>
      <footer className="border-t border-slate-200 py-4"><PieLegal slug={slug} /></footer>
    </div>
  );
}
