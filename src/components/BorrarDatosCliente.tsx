"use client";
import { useFormAccion } from "@/components/useFormAccion";
import { borrarDatosCliente } from "@/app/acciones-datos";
import { Resultado } from "@/components/Resultado";

/** Confirmación para borrar (anonimizar) los datos de un cliente. No se puede deshacer. */
export function BorrarDatosCliente({ telefono, email, n }: { telefono: string; email: string; n: number }) {
  const { estado, onSubmit, pendiente } = useFormAccion(borrarDatosCliente);
  return (
    <form onSubmit={onSubmit} className="space-y-2 rounded-lg bg-rosa p-3 text-sm text-rosa-texto">
      <input type="hidden" name="telefono" value={telefono} />
      <input type="hidden" name="email" value={email} />
      <label className="flex items-start gap-2">
        <input type="checkbox" name="confirmo" required className="mt-0.5 h-5 w-5 shrink-0" />
        <span>Borrar nombre, celular, correo y notas de {n === 1 ? "esta reserva" : `estas ${n} reservas`}. Las futuras se cancelan. No se puede deshacer.</span>
      </label>
      <Resultado estado={estado} />
      <button className="btn-rosa border-2 border-rosa-texto" disabled={pendiente}>{pendiente ? "Borrando…" : "Borrar datos del cliente"}</button>
    </form>
  );
}
