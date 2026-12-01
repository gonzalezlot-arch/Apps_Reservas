"use client";
import { useFormAccion } from "@/components/useFormAccion";
import { cambiarClave } from "@/app/acciones";

export function FormClave() {
  const { estado, onSubmit, pendiente } = useFormAccion(cambiarClave);
  return (
    <form onSubmit={onSubmit} className="space-y-3" key={estado?.ok}>
      <label className="etiqueta">Contraseña actual<input name="actual" type="password" className="campo" autoComplete="current-password" required /></label>
      <label className="etiqueta">Nueva contraseña (mínimo 8, con letras y números)<input name="nueva" type="password" minLength={8} className="campo" autoComplete="new-password" required /></label>
      {estado?.error && <p className="text-sm text-red-600">{estado.error}</p>}
      {estado?.ok && <p className="text-sm text-emerald-700">{estado.ok}</p>}
      <button className="btn w-full" disabled={pendiente}>{pendiente ? "Guardando…" : "Cambiar contraseña"}</button>
    </form>
  );
}
