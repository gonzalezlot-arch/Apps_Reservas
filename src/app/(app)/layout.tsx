import { Nav } from "@/components/Nav";
import { Version } from "@/components/Version";
import { requerirSesion } from "@/lib/auth";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const s = await requerirSesion();
  const comercio = s.comercioId ? await db.comercio.findUnique({ where: { id: s.comercioId }, select: { nombre: true } }) : null;
  return (
    <div className="flex min-h-screen flex-col">
      <Nav nombre={s.nombre} comercio={comercio?.nombre ?? null} superadmin={s.rol === "SUPERADMIN"} />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 pb-6 pt-5">{children}</main>
      <footer className="border-t border-slate-200 pb-[calc(4.5rem+env(safe-area-inset-bottom))] pt-3 sm:pb-3">
        <Version />
      </footer>
    </div>
  );
}
