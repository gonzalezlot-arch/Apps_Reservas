"use client";
import { DIAS } from "@/lib/fechas";

export type DiaHorario = { dia: number; abierto: boolean; desde: string; hasta: string };

/** Campos h{d}_on, h{d}_desde, h{d}_hasta para los 7 días, empezando el lunes. */
export function EditorHorario({ valor }: { valor: DiaHorario[] }) {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)] gap-x-3 gap-y-2 sm:grid-cols-[9rem_minmax(0,1fr)_minmax(0,1fr)] sm:items-center">
      {[1, 2, 3, 4, 5, 6, 0].map((d) => {
        const h = valor.find((x) => x.dia === d) ?? { dia: d, abierto: false, desde: "09:00", hasta: "18:00" };
        return (
          <div key={d} className="contents">
            <label className="col-span-2 flex items-center gap-2 pt-2 font-bold sm:col-span-1 sm:pt-0">
              <input type="checkbox" name={`h${d}_on`} defaultChecked={h.abierto} className="h-5 w-5 accent-[#00A878]" />
              {DIAS[d][0].toUpperCase() + DIAS[d].slice(1)}
            </label>
            <label className="text-xs text-slate-500">Abre<input type="time" name={`h${d}_desde`} defaultValue={h.desde} className="campo !mt-0.5" /></label>
            <label className="text-xs text-slate-500">Cierra<input type="time" name={`h${d}_hasta`} defaultValue={h.hasta === "24:00" ? "23:59" : h.hasta} className="campo !mt-0.5" /></label>
          </div>
        );
      })}
    </div>
  );
}

export function horarioPorDefecto(dias: number[], desde: string, hasta: string): DiaHorario[] {
  return [0, 1, 2, 3, 4, 5, 6].map((dia) => ({ dia, abierto: dias.includes(dia), desde, hasta }));
}
