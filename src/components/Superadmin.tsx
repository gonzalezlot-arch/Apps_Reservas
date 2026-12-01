"use client";
import { useRef } from "react";
import { useFormAccion } from "@/components/useFormAccion";
import { agregarAdministrador, crearComercio, reenviarClave } from "@/app/acciones";
import { Resultado } from "@/components/Resultado";

export function FormNuevoComercio() {
  const ref = useRef<HTMLFormElement>(null);
  const { estado, onSubmit, pendiente } = useFormAccion(async (e, f) => {
    const r = await crearComercio(e, f);
    if (r?.ok) ref.current?.reset();
    return r;
  });
  return (
    <form ref={ref} onSubmit={onSubmit} className="grid gap-3 sm:grid-cols-3">
      <label className="etiqueta">Nombre del comercio<input name="comercio" className="campo" placeholder="Barbería El Parche" required /></label>
      <label className="etiqueta">Nombre del administrador<input name="name" className="campo" required /></label>
      <label className="etiqueta">Correo del administrador<input name="email" type="email" className="campo" autoCapitalize="none" autoComplete="off" required /></label>
      <div className="space-y-2 sm:col-span-3">
        <p className="text-xs text-slate-500">Le llega una clave temporal al correo. Al entrar configura el tipo de comercio, el nombre, los horarios y el contacto, y obtiene su link de reservas.</p>
        <Resultado estado={estado} />
        <button className="btn" disabled={pendiente}>{pendiente ? "Creando y enviando…" : "Crear comercio y enviar acceso"}</button>
      </div>
    </form>
  );
}

export function BotonReenviar({ userId }: { userId: number }) {
  const { estado, onSubmit, pendiente } = useFormAccion(reenviarClave);
  return (
    <form onSubmit={onSubmit} className="space-y-1">
      <input type="hidden" name="userId" value={userId} />
      <button className="text-xs font-bold text-marca hover:underline" disabled={pendiente}>{pendiente ? "Enviando…" : "Enviar clave temporal nueva"}</button>
      <Resultado estado={estado} />
    </form>
  );
}

export function FormAgregarAdmin({ comercioId }: { comercioId: number }) {
  const ref = useRef<HTMLFormElement>(null);
  const { estado, onSubmit, pendiente } = useFormAccion(async (e, f) => {
    const r = await agregarAdministrador(e, f);
    if (r?.ok) ref.current?.reset();
    return r;
  });
  return (
    <form ref={ref} onSubmit={onSubmit} className="grid gap-2 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
      <input type="hidden" name="comercioId" value={comercioId} />
      <label className="etiqueta">Nombre<input name="name" className="campo" required /></label>
      <label className="etiqueta">Correo<input name="email" type="email" className="campo" autoCapitalize="none" required /></label>
      <button className="btn-sec" disabled={pendiente}>{pendiente ? "Enviando…" : "Agregar administrador"}</button>
      <div className="sm:col-span-3"><Resultado estado={estado} /></div>
    </form>
  );
}
