import { db } from "@/lib/db";
import { requerirSuper } from "@/lib/auth";
import { rubro } from "@/lib/rubros";
import { hoy } from "@/lib/fechas";
import { urlApp } from "@/lib/correo";
import Link from "next/link";
import { VERSION_TERMINOS } from "@/lib/legal";
import { cambiarEstadoComercio } from "@/app/acciones";
import { BotonReenviar, FormAgregarAdmin, FormNuevoComercio } from "@/components/Superadmin";

export const metadata = { title: "Comercios" };

// Solo el superadministrador. Ve los comercios y sus cuentas, nunca los datos de los clientes de cada uno.
export default async function Comercios() {
  await requerirSuper();
  const pendientes = await db.solicitudDatos.count({ where: { respondida: false } });
  const comercios = await db.comercio.findMany({
    orderBy: [{ activo: "desc" }, { nombre: "asc" }],
    include: {
      usuarios: { select: { id: true, name: true, email: true, debeCambiarClave: true, activo: true } },
      _count: { select: { reservas: { where: { fecha: { gte: hoy() }, estado: "CONFIRMADA" } } } },
    },
  });
  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-3xl font-extrabold tracking-tight">Comercios</h1>
        <p className="text-sm text-slate-500">Cada comercio tiene su administrador, su agenda y su link de reservas. Ninguno ve los datos de los demás.</p>
        <Link href="/proteccion-datos" className="mt-2 inline-block text-sm font-bold text-marca">
          Solicitudes de datos personales{pendientes ? ` · ${pendientes} pendiente${pendientes === 1 ? "" : "s"}` : ""}
        </Link>
      </div>
      <section className="tarjeta">
        <h2 className="mb-3 font-bold">Nuevo comercio</h2>
        <FormNuevoComercio />
      </section>
      <section className="space-y-3">
        {!comercios.length && <p className="tarjeta text-center text-slate-500">Todavía no hay comercios. Crea el primero arriba.</p>}
        {comercios.map((c) => (
          <details key={c.id} className="tarjeta">
            <summary className="flex cursor-pointer list-none flex-wrap items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="font-bold">{c.nombre}</p>
                <p className="truncate text-xs text-slate-500">{c.configurado ? rubro(c.tipo).nombre : "Sin configurar"} · {c._count.reservas} reservas próximas</p>
              </div>
              <div className="flex gap-1.5">
                {!c.activo && <span className="chip bg-red-100 text-red-800">Suspendido</span>}
                {c.activo && !c.configurado && <span className="chip bg-amber-100 text-amber-800">Pendiente de configurar</span>}
                {c.activo && c.configurado && <span className="chip bg-emerald-100 text-emerald-800">Activo</span>}
              </div>
            </summary>
            <div className="mt-4 space-y-4 border-t border-slate-100 pt-4 text-sm">
              <p>
                Términos para comercios:{" "}
                {c.terminosVersion === VERSION_TERMINOS && c.terminosFecha
                  ? <b>aceptados el {c.terminosFecha.toLocaleDateString("es-CO", { day: "numeric", month: "short", year: "numeric", timeZone: "America/Bogota" })}</b>
                  : <b className="text-amber-700">{c.terminosVersion ? "falta aceptar la versión nueva" : "sin aceptar"}</b>}
              </p>
              {c.configurado && (
                <p>Link de reservas: <a className="break-all font-bold text-marca" href={`/r/${c.slug}`} target="_blank">{urlApp()}/r/{c.slug}</a></p>
              )}
              <div>
                <h3 className="mb-2 font-bold">Administradores</h3>
                <ul className="space-y-2">
                  {c.usuarios.map((u) => (
                    <li key={u.id} className="flex flex-wrap items-start justify-between gap-2 rounded-lg bg-slate-50 p-2">
                      <div><p className="font-medium">{u.name} {u.debeCambiarClave && <span className="chip bg-amber-100 text-amber-800">Clave temporal</span>}</p><p className="text-xs text-slate-500">{u.email}</p></div>
                      <BotonReenviar userId={u.id} />
                    </li>
                  ))}
                </ul>
              </div>
              <FormAgregarAdmin comercioId={c.id} />
              <form action={cambiarEstadoComercio}>
                <input type="hidden" name="id" value={c.id} />
                <button className={c.activo ? "btn-sec !border-red-200 !text-red-600" : "btn-sec"}>{c.activo ? "Suspender comercio" : "Reactivar comercio"}</button>
                <span className="ml-2 text-xs text-slate-500">{c.activo ? "Suspendido: sus administradores no entran y el link deja de recibir reservas." : ""}</span>
              </form>
            </div>
          </details>
        ))}
      </section>
    </div>
  );
}
