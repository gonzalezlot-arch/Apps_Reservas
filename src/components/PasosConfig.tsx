export const PASOS = ["Datos y tipo", "Horarios", "Servicios", "Compartir link"];

// Indicador de etapas del asistente de configuración.
export function PasosConfig({ paso }: { paso: number }) {
  return (
    <ol className="my-5 flex flex-wrap gap-2">
      {PASOS.map((p, i) => (
        <li key={p} aria-current={i === paso ? "step" : undefined}
          className={`flex items-center gap-2 rounded-full border-2 py-1 pl-1 pr-3 text-sm font-bold ${i === paso ? "border-marca-oscuro text-marca-oscuro" : "border-slate-200 text-slate-500"}`}>
          <span className={`grid h-6 w-6 place-items-center rounded-full text-xs ${i < paso ? "bg-esmeralda text-bosque" : i === paso ? "bg-marca-oscuro text-white dark:text-bosque" : "bg-slate-100"}`}>{i < paso ? "✓" : i + 1}</span>{p}
        </li>
      ))}
    </ol>
  );
}
