import { Nav } from "@/components/Nav";
import { Version } from "@/components/Version";
import { PieLegal } from "@/components/PieLegal";
import { requerirSesion } from "@/lib/auth";
import { db } from "@/lib/db";
import { VERSION_TERMINOS } from "@/lib/legal";
import Link from "next/link";

export const dynamic = "force-dynamic";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const s = await requerirSesion();
  const comercio = s.comercioId ? await db.comercio.findUnique({ where: { id: s.comercioId }, select: { nombre: true, terminosVersion: true } }) : null;
  return (
    <div className="flex min-h-screen flex-col">
      <Nav nombre={s.nombre} comercio={comercio?.nombre ?? null} superadmin={s.rol === "SUPERADMIN"} />
      {comercio && comercio.terminosVersion !== VERSION_TERMINOS && (
        <div className="bg-rosa px-4 py-2.5 text-center text-sm text-rosa-texto">
          {comercio.terminosVersion ? "Actualizamos los Términos para comercios." : "Falta aceptar los Términos para comercios, que incluyen el manejo de los datos de tus clientes."}{" "}
          <Link href="/terminos" className="font-bold underline">Leer y aceptar</Link>
        </div>
      )}
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 pb-6 pt-5">{children}</main>
      <footer className="border-t border-slate-200 pb-[calc(4.5rem+env(safe-area-inset-bottom))] pt-3 sm:pb-3">
        <PieLegal className="mb-1" />
        <Version />
      </footer>
    </div>
  );
}
