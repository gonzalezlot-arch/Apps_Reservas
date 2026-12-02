import Link from "next/link";
import { db } from "@/lib/db";
import { EMPRESA, PLAZO_CONSULTA, PLAZO_RECLAMO } from "@/lib/legal";
import { PaginaLegal } from "@/components/PaginaLegal";
import { FormSolicitudDatos } from "@/components/FormSolicitudDatos";

export const dynamic = "force-dynamic";
export const metadata = { title: "Solicitudes sobre tus datos" };

// Canal para que los titulares ejerzan sus derechos (Ley 1581 de 2012, art. 8, 14 y 15).
export default async function Datos({ searchParams }: { searchParams: Promise<{ comercio?: string }> }) {
  const { comercio: slug } = await searchParams;
  const c = slug ? await db.comercio.findFirst({ where: { slug: String(slug).slice(0, 80), configurado: true }, select: { nombre: true, slug: true } }) : null;
  return (
    <PaginaLegal titulo="Solicitudes sobre tus datos" slug={c?.slug}
      subtitulo="Consulta, corrige o pide borrar los datos que dejaste al reservar, o revoca tu autorización.">
      <p>
        Respondemos las consultas en máximo {PLAZO_CONSULTA} días hábiles y los reclamos (corregir, borrar o revocar) en máximo {PLAZO_RECLAMO} días hábiles.
        También puedes escribir a {EMPRESA.correo}. Lee la <Link href={c ? `/privacidad?comercio=${encodeURIComponent(c.slug)}` : "/privacidad"}>Política de tratamiento de datos</Link>.
      </p>
      <FormSolicitudDatos slug={c?.slug} comercio={c?.nombre} />
    </PaginaLegal>
  );
}
