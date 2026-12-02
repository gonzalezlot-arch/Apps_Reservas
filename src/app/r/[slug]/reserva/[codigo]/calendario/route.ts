import { db } from "@/lib/db";
import { urlApp } from "@/lib/correo";
import { eventoDe, icsReserva } from "@/lib/calendario";

export const dynamic = "force-dynamic";

// Descarga el evento .ics de la reserva (solo con el código secreto).
export async function GET(_: Request, { params }: { params: Promise<{ slug: string; codigo: string }> }) {
  const { slug, codigo } = await params;
  const r = await db.reserva.findUnique({ where: { codigo }, include: { comercio: true } });
  if (!r || r.comercio.slug !== slug) return new Response("Reserva no encontrada", { status: 404 });
  const ics = icsReserva(eventoDe(r, r.comercio, urlApp()), r.estado === "CANCELADA");
  return new Response(ics, {
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": `attachment; filename="reserva-${slug}.ics"`,
      "Cache-Control": "no-store",
    },
  });
}
