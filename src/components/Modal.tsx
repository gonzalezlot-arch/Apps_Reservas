"use client";
import { useEffect } from "react";

export function Modal({ titulo, onCerrar, children }: { titulo: React.ReactNode; onCerrar: () => void; children: React.ReactNode }) {
  useEffect(() => {
    const f = (e: KeyboardEvent) => e.key === "Escape" && onCerrar();
    addEventListener("keydown", f);
    document.body.style.overflow = "hidden";
    return () => { removeEventListener("keydown", f); document.body.style.overflow = ""; };
  }, [onCerrar]);
  return (
    <div className="fixed inset-0 z-30 flex items-end justify-center bg-black/45 p-3 sm:items-center" onClick={(e) => e.target === e.currentTarget && onCerrar()}>
      <div role="dialog" aria-modal="true" className="max-h-[calc(100svh-1.5rem)] w-full max-w-xl overflow-auto rounded-2xl border-2 border-marca-oscuro bg-white p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))]">
        <div className="mb-4 flex items-start justify-between gap-3">
          <div className="min-w-0 text-2xl font-extrabold tracking-tight">{titulo}</div>
          <button type="button" onClick={onCerrar} aria-label="Cerrar" className="grid h-11 w-11 shrink-0 place-items-center rounded-lg border-2 border-slate-200 text-lg font-bold">✕</button>
        </div>
        {children}
      </div>
    </div>
  );
}
