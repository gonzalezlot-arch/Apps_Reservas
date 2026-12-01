"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { cancelarPublico } from "@/app/acciones-publico";

export function CancelarReserva({ codigo }: { codigo: string }) {
  const router = useRouter();
  const [armado, setArmado] = useState(false);
  const [error, setError] = useState("");
  const [pendiente, iniciar] = useTransition();
  return (
    <div className="space-y-1">
      <button type="button" className="btn-rosa" disabled={pendiente} onClick={() => {
        if (!armado) { setArmado(true); return; }
        iniciar(async () => { const r = await cancelarPublico(codigo); if (r.error) setError(r.error); else router.refresh(); });
      }}>{pendiente ? "Cancelando…" : armado ? "Sí, cancelar mi reserva" : "Cancelar reserva"}</button>
      {armado && !pendiente && <p className="text-xs text-slate-500">Toca de nuevo para confirmar.</p>}
      {error && <p className="text-sm text-red-600">{error}</p>}
    </div>
  );
}
