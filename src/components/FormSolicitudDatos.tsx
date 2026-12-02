"use client";
import { useActionState } from "react";
import { enviarSolicitudDatos } from "@/app/acciones-publico";
import { TIPOS_SOLICITUD } from "@/lib/legal";

/** Formulario público para que un titular consulte, corrija o pida borrar sus datos. */
export function FormSolicitudDatos({ slug, comercio }: { slug?: string; comercio?: string }) {
  const [estado, enviar, pendiente] = useActionState(enviarSolicitudDatos, undefined);
  if (estado?.radicado) {
    return (
      <div className="rounded-xl border-2 border-marca-oscuro bg-emerald-100 p-5">
        <h2 className="text-2xl font-extrabold tracking-tight">Recibimos tu solicitud</h2>
        <p className="mt-2">Tu número de solicitud es <b>{estado.radicado}</b>. Te responderemos al correo que escribiste a más tardar el <b>{estado.vence}</b>.</p>
      </div>
    );
  }
  return (
    <form action={enviar} className="tarjeta space-y-3">
      {slug && <input type="hidden" name="comercio" value={slug} />}
      <label className="etiqueta">¿Qué necesitas?
        <select name="tipo" className="campo" required defaultValue="">
          <option value="" disabled>Elige una opción</option>
          {Object.entries(TIPOS_SOLICITUD).map(([k, v]) => <option key={k} value={k}>{v.nombre}</option>)}
        </select>
      </label>
      {comercio
        ? <p className="text-sm">Comercio: <b>{comercio}</b></p>
        : <label className="etiqueta">Comercio donde reservaste<input name="comercioTexto" maxLength={120} className="campo" placeholder="Si no lo sabes, déjalo en blanco" /></label>}
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="etiqueta">Nombre y apellido<input name="nombre" autoComplete="name" className="campo" required minLength={3} maxLength={120} /></label>
        <label className="etiqueta">Documento de identidad (opcional)<input name="documento" className="campo" maxLength={30} /></label>
        <label className="etiqueta">Correo para responderte<input name="email" type="email" autoComplete="email" className="campo" required maxLength={190} /></label>
        <label className="etiqueta">Celular con el que reservaste<input name="telefono" inputMode="tel" autoComplete="tel" className="campo" maxLength={40} /></label>
      </div>
      <label className="etiqueta">Cuéntanos qué necesitas<textarea name="mensaje" className="campo min-h-28" required minLength={5} maxLength={1000} /></label>
      <input name="web" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden="true" />
      <p className="text-xs text-slate-500">Usaremos estos datos solo para atender tu solicitud. Podemos pedirte que confirmes tu identidad antes de entregar o cambiar información.</p>
      {estado?.error && <p className="text-sm font-medium text-red-600">{estado.error}</p>}
      <button className="btn-coral" disabled={pendiente}>{pendiente ? "Enviando…" : "Enviar solicitud"}</button>
    </form>
  );
}
