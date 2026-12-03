"use client";
import { diaSemana, diasDelMes, nombreMes } from "@/lib/fechas";

const CABECERA = ["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"];

/** Cuadrícula de un mes (empieza el lunes). Cada día lo dibuja `celda`; sirve para la página pública y la agenda. */
export function CalendarioMes({ mes, anterior, siguiente, celda, extra }: {
  mes: string;
  anterior?: () => void; // sin función, la flecha queda deshabilitada
  siguiente?: () => void;
  celda: (fecha: string) => React.ReactNode;
  extra?: React.ReactNode; // botones al lado del título
}) {
  const dias = diasDelMes(mes);
  const vacios = (diaSemana(dias[0]) + 6) % 7;
  return (
    <div>
      <div className="mb-2 flex flex-wrap items-center gap-1.5">
        <button type="button" className="btn-sec !px-3" onClick={anterior} disabled={!anterior} aria-label="Mes anterior">‹</button>
        <h3 className="min-w-40 text-center text-lg font-extrabold">{nombreMes(mes)}</h3>
        <button type="button" className="btn-sec !px-3" onClick={siguiente} disabled={!siguiente} aria-label="Mes siguiente">›</button>
        {extra}
      </div>
      <div className="grid grid-cols-7 gap-1">
        {CABECERA.map((d) => <span key={d} className="pb-1 text-center text-xs font-bold text-slate-500">{d}</span>)}
        {Array.from({ length: vacios }, (_, i) => <span key={"v" + i} />)}
        {dias.map((f) => <div key={f} className="min-w-0">{celda(f)}</div>)}
      </div>
    </div>
  );
}
