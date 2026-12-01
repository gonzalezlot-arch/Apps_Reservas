import { redirect } from "next/navigation";
import { sesionParaCambioDeClave } from "@/lib/auth";
import { FormNuevaClave } from "./FormNuevaClave";
import { Marca } from "@/components/Marca";

export const dynamic = "force-dynamic";

export default async function NuevaClave() {
  const s = await sesionParaCambioDeClave();
  if (!s.debeCambiarClave) redirect("/");
  return (
    <main className="flex min-h-screen items-center justify-center p-4">
      <div className="tarjeta w-full max-w-sm">
        <div className="mb-3"><Marca grande /></div>
        <h2 className="font-bold">Hola, {s.nombre.split(" ")[0]}</h2>
        <p className="mb-4 text-sm text-slate-500">Estás usando una clave temporal. Crea tu propia contraseña para continuar; solo tú la vas a conocer.</p>
        <FormNuevaClave />
      </div>
    </main>
  );
}
