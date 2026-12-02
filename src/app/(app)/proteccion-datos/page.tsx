import Link from "next/link";
import type { Prisma } from "@prisma/client";
import { requerirSesion } from "@/lib/auth";
import { db } from "@/lib/db";
import { reservasDelTitular } from "@/lib/titulares";
import { marcarSolicitud } from "@/app/acciones-datos";
import { ahora, aHora, fechaLarga } from "@/lib/fechas";
import { ESTADOS } from "@/lib/estados";
import { TIPOS_SOLICITUD } from "@/lib/legal";
import { BorrarDatosCliente } from "@/components/BorrarDatosCliente";

export const metadata = { title: "Datos personales" };

// Habeas data: solicitudes de titulares (consultas y reclamos) y búsqueda/borrado de los datos de un cliente.
export default async function ProteccionDatos({ searchParams }: { searchParams: Promise<{ tel?: string; email?: string; todas?: string; borradas?: string; canceladas?: string }> }) {
  const s = await requerirSesion();
  const sp = await searchParams;
  const esSuper = s.rol === "SUPERADMIN";
  const where: Prisma.SolicitudDatosWhereInput = esSuper ? {} : { comercioId: s.comercioId ?? -1 };
  if (!sp.todas) where.respondida = false;
  const solicitudes = await db.solicitudDatos.findMany({ where, orderBy: [{ respondida: "asc" }, { vence: "asc" }, { id: "asc" }], take: 200, include: { comercio: { select: { nombre: true } } } });
  const hoy = ahora().fecha;
  const tel = (sp.tel ?? "").slice(0, 40);
  const email = (sp.email ?? "").slice(0, 190);
  const encontradas = !esSuper && s.comercioId && (tel || email) ? await reservasDelTitular(s.comercioId, tel, email) : null;

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-3xl font-extrabold tracking-tight">Datos personales</h1>
        <p className="mt-1 text-slate-500">
          {esSuper ? "Solicitudes de titulares de todos los comercios." : "Tu comercio es responsable de los datos de tus clientes."} Por ley se responde en
          10 días hábiles una consulta y en 15 un reclamo. <Link href="/privacidad" className="font-bold text-marca underline">Política</Link> ·{" "}
          <Link href="/terminos" className="font-bold text-marca underline">Términos</Link>
        </p>
      </div>

      {sp.borradas && (
        <p className="rounded-xl bg-emerald-100 p-3 text-sm font-medium text-emerald-800">
          Listo: se borraron los datos de {Number(sp.borradas)} {Number(sp.borradas) === 1 ? "reserva" : "reservas"}
          {Number(sp.canceladas) ? ` y se cancelaron ${Number(sp.canceladas)} futuras` : ""}. Avísale al titular por correo y marca su solicitud como respondida.
        </p>
      )}
      <section className="tarjeta space-y-3">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-lg font-bold">Solicitudes de titulares</h2>
          <Link href={sp.todas ? "/proteccion-datos" : "/proteccion-datos?todas=1"} className="text-sm font-bold text-marca">{sp.todas ? "Ver solo pendientes" : "Ver también las respondidas"}</Link>
        </div>
        {!solicitudes.length && <p className="text-sm text-slate-500">{sp.todas ? "Todavía no ha llegado ninguna solicitud." : "No hay solicitudes pendientes."}</p>}
        <ul className="space-y-2">
          {solicitudes.map((x) => {
            const vencida = !x.respondida && x.vence < hoy;
            return (
              <li key={x.id} className={`rounded-xl border-2 p-3 ${x.respondida ? "border-slate-200 opacity-70" : vencida ? "border-red-400" : "border-amber-300"}`}>
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <b>#{x.id} · {TIPOS_SOLICITUD[x.tipo].nombre}</b>
                  <span className={`chip ${x.respondida ? "bg-emerald-100 text-emerald-800" : vencida ? "bg-red-100 text-red-700" : "bg-amber-100 text-amber-800"}`}>
                    {x.respondida ? "Respondida" : vencida ? `Venció el ${fechaLarga(x.vence)}` : `Responder antes del ${fechaLarga(x.vence)}`}
                  </span>
                </div>
                <p className="mt-1 text-sm">
                  {x.nombre}{x.documento ? ` · doc. ${x.documento}` : ""} · <a href={`mailto:${x.email}?subject=${encodeURIComponent(`Tu solicitud de datos personales #${x.id}`)}`} className="font-bold text-marca">{x.email}</a>
                  {x.telefono ? ` · ${x.telefono}` : ""}{esSuper ? ` · ${x.comercio?.nombre ?? "sin comercio"}` : ""} · recibida {fechaLarga(x.fecha)}
                </p>
                <p className="mt-1 whitespace-pre-wrap rounded-lg bg-slate-50 p-2 text-sm">{x.mensaje}</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {!esSuper && x.telefono && !x.respondida && (
                    <Link href={`/proteccion-datos?tel=${encodeURIComponent(x.telefono)}&email=${encodeURIComponent(x.email)}`} className="btn-sec">Buscar sus datos</Link>
                  )}
                  <form action={marcarSolicitud}>
                    <input type="hidden" name="id" value={x.id} />
                    <input type="hidden" name="respondida" value={x.respondida ? "0" : "1"} />
                    <button className={x.respondida ? "btn-sec" : "btn"}>{x.respondida ? "Reabrir" : "Marcar como respondida"}</button>
                  </form>
                </div>
              </li>
            );
          })}
        </ul>
      </section>

      {!esSuper && (
        <section className="tarjeta space-y-3">
          <h2 className="text-lg font-bold">Buscar o borrar los datos de un cliente</h2>
          <p className="text-sm text-slate-500">
            Busca por celular o correo para ver qué datos tienes de esa persona (para responder una consulta) o para borrarlos si te lo pide.
            Borrar deja las reservas como &quot;Datos eliminados&quot; para no descuadrar tu agenda.
          </p>
          <form className="flex flex-wrap gap-2">
            <input name="tel" defaultValue={tel} placeholder="Celular" inputMode="tel" className="campo !mt-0 min-w-40 flex-1" />
            <input name="email" defaultValue={email} placeholder="Correo" type="email" className="campo !mt-0 min-w-40 flex-1" />
            <button className="btn">Buscar</button>
          </form>
          {encontradas && !encontradas.length && <p className="text-sm text-slate-500">No hay reservas con esos datos.</p>}
          {encontradas && encontradas.length > 0 && (
            <>
              <ul className="divide-y divide-slate-100 text-sm">
                {encontradas.map((r) => (
                  <li key={r.id} className="py-2">
                    <b>{fechaLarga(r.fecha)}, {aHora(r.inicio)}</b> · {r.servicioNombre} · {ESTADOS[r.estado]}
                    <span className="block text-slate-500">
                      {r.cliente} · {r.telefono}{r.email ? ` · ${r.email}` : ""}{r.nota ? ` · nota: ${r.nota}` : ""}
                      {r.autorizacionFecha ? ` · autorizó la política v${r.autorizacionVersion} el ${r.autorizacionFecha.toLocaleDateString("es-CO", { timeZone: "America/Bogota" })}` : " · sin registro de autorización"}
                    </span>
                  </li>
                ))}
              </ul>
              <BorrarDatosCliente telefono={tel} email={email} n={encontradas.length} />
            </>
          )}
        </section>
      )}
    </div>
  );
}
