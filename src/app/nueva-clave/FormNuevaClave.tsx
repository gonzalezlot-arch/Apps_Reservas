"use client";
import { useFormAccion } from "@/components/useFormAccion";
import { establecerClave, salir } from "../acciones";

export function FormNuevaClave() {
  const { estado, onSubmit, pendiente } = useFormAccion(establecerClave);
  return (
    <>
      <form onSubmit={onSubmit} className="space-y-3">
        <label className="etiqueta">Nueva contraseña<input name="nueva" type="password" minLength={8} className="campo" autoComplete="new-password" required /></label>
        <label className="etiqueta">Repítela<input name="confirmar" type="password" minLength={8} className="campo" autoComplete="new-password" required /></label>
        <p className="text-xs text-slate-500">Mínimo 8 caracteres, con letras y números.</p>
        {estado?.error && <p className="text-sm text-red-600">{estado.error}</p>}
        <button className="btn w-full" disabled={pendiente}>{pendiente ? "Guardando…" : "Guardar y entrar"}</button>
      </form>
      <form action={salir} className="mt-3 text-center"><button className="text-sm text-slate-500 hover:underline">Salir</button></form>
    </>
  );
}
