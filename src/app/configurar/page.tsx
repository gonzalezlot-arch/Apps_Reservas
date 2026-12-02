import { redirect } from "next/navigation";
import { requerirComercio } from "@/lib/auth";
import { db } from "@/lib/db";
import { AsistenteConfig } from "@/components/AsistenteConfig";
import { Marca } from "@/components/Marca";
import { BotonTema } from "@/components/BotonTema";

export const dynamic = "force-dynamic";
export const metadata = { title: "Configurar comercio" };

export default async function Configurar() {
  const s = await requerirComercio({ aunSinConfigurar: true });
  const c = await db.comercio.findUniqueOrThrow({ where: { id: s.comercioId } });
  if (c.configurado) redirect("/comercio");
  return (
    <main className="min-h-screen px-4 py-6">
      <div className="mx-auto mb-6 flex max-w-3xl items-center justify-between"><Marca /><BotonTema /></div>
      <AsistenteConfig nombre={c.nombre} />
    </main>
  );
}
