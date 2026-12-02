"use client";
import { useFormAccion } from "@/components/useFormAccion";
import { entrar } from "../acciones";

export function FormLogin() {
  const { estado, onSubmit, pendiente } = useFormAccion(entrar);
  return (
    <form onSubmit={onSubmit} className="space-y-3">
      <label className="etiqueta">Correo o usuario<input name="username" autoCapitalize="none" className="campo" autoComplete="username" required /></label>
      <label className="etiqueta">Contraseña<input name="password" type="password" className="campo" autoComplete="current-password" required /></label>
      {estado?.error && <p className="text-sm text-red-600">{estado.error}</p>}
      <button className="btn w-full" disabled={pendiente}>{pendiente ? "Ingresando…" : "Ingresar"}</button>
    </form>
  );
}
