"use client";
import { useFormAccion } from "@/components/useFormAccion";
import { aceptarTerminos } from "@/app/acciones-comercio";
import { Resultado } from "@/components/Resultado";

/** Aceptación de los Términos para comercios por un administrador que aún no los aceptó. */
export function AceptarTerminos({ comercio }: { comercio: string }) {
  const { estado, onSubmit, pendiente } = useFormAccion(aceptarTerminos);
  return (
    <form onSubmit={onSubmit} className="space-y-3 rounded-xl border-2 border-esmeralda bg-white p-4">
      <label className="flex items-start gap-2">
        <input type="checkbox" name="terminos" required className="mt-0.5 h-5 w-5 shrink-0 accent-esmeralda" />
        <span>En nombre de <b>{comercio}</b>, acepto estos Términos, incluido el contrato de transmisión de datos personales.</span>
      </label>
      <Resultado estado={estado} />
      <button className="btn-coral" disabled={pendiente}>{pendiente ? "Guardando…" : "Aceptar términos"}</button>
    </form>
  );
}
