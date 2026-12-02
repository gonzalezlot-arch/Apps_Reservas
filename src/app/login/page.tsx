import { FormLogin } from "./FormLogin";
import { BotonTema } from "@/components/BotonTema";
import { Version } from "@/components/Version";
import { Marca } from "@/components/Marca";
import { PieLegal } from "@/components/PieLegal";

export const metadata = { title: "Ingresar" };

export default async function Login({ searchParams }: { searchParams: Promise<{ suspendido?: string }> }) {
  const { suspendido } = await searchParams;
  return (
    <main className="relative flex min-h-screen items-center justify-center p-4">
      <BotonTema className="absolute right-3 top-3" />
      <div className="tarjeta w-full max-w-sm">
        <div className="mb-3"><Marca grande /></div>
        <p className="mb-4 text-sm text-slate-500">Acceso para administradores de comercios</p>
        {suspendido && <p className="mb-3 rounded-lg bg-amber-100 p-3 text-sm text-amber-800">Tu comercio está suspendido o tu cuenta no tiene un comercio asignado.</p>}
        <FormLogin />
      </div>
      <div className="absolute inset-x-0 bottom-3 space-y-1"><PieLegal /><Version /></div>
    </main>
  );
}
