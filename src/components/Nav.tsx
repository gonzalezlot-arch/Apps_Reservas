import Link from "next/link";
import { salir } from "@/app/acciones";
import { BotonTema } from "@/components/BotonTema";
import { NavInferior, NavSuperior } from "@/components/NavLinks";

export function Nav({ nombre, comercio, superadmin }: { nombre: string; comercio: string | null; superadmin: boolean }) {
  return (
    <>
      <header className="sticky top-0 z-10 bg-bosque text-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-4 py-2.5">
          <Link href="/" className="flex min-w-0 items-center gap-2">
            <img src="/icon.svg" alt="" width={32} height={32} className="shrink-0 rounded-lg" />
            <span className="min-w-0 leading-tight">
              <b className="block truncate text-lg font-extrabold tracking-tight">{comercio ?? <><span>W</span> <span className="font-medium">Reserve</span></>}</b>
              {comercio && <span className="block text-xs opacity-75"><b>W</b> Reserve</span>}
            </span>
          </Link>
          <NavSuperior superadmin={superadmin} />
          <form action={salir} className="flex shrink-0 items-center gap-0.5 text-sm font-medium">
            {!superadmin && <Link href="/cuenta" title="Mi cuenta" className="rounded-lg px-2 py-1 hover:bg-white/10">{nombre.split(" ")[0]}</Link>}
            <BotonTema className="hover:!bg-white/30" />
            <button className="rounded-lg px-2 py-1 hover:bg-white/10">Salir</button>
          </form>
        </div>
      </header>
      <NavInferior superadmin={superadmin} />
    </>
  );
}
