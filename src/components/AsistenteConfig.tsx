"use client";
import { useRef, useState } from "react";
import { useFormAccion } from "@/components/useFormAccion";
import { configurarComercio } from "@/app/acciones-comercio";
import { RUBROS } from "@/lib/rubros";
import { EditorHorario, horarioPorDefecto } from "@/components/EditorHorario";
import { CamposContacto } from "@/components/CamposContacto";
import { Resultado } from "@/components/Resultado";

const PASOS = ["Tipo de comercio", "Nombre", "Horarios", "Contacto"];

export function AsistenteConfig({ nombre }: { nombre: string }) {
  const [paso, setPaso] = useState(0);
  const [tipo, setTipo] = useState<string>("");
  const [error, setError] = useState("");
  const ref = useRef<HTMLFormElement>(null);
  const { estado, onSubmit, pendiente } = useFormAccion(configurarComercio);
  const r = RUBROS[tipo];

  function siguiente() {
    setError("");
    const f = ref.current!;
    if (paso === 0 && !tipo) return setError("Elige el tipo de comercio");
    if (paso === 1 && (f.elements.namedItem("nombre") as HTMLInputElement).value.trim().length < 2) return setError("Escribe el nombre del comercio");
    if (paso === 2 && ![0, 1, 2, 3, 4, 5, 6].some((d) => (f.elements.namedItem(`h${d}_on`) as HTMLInputElement).checked)) return setError("Marca al menos un día de atención");
    setPaso(paso + 1);
  }

  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="text-3xl font-extrabold tracking-tight">Configura tu comercio</h1>
      <p className="mt-1 text-slate-500">Cuatro pasos y recibes el link para que tus clientes reserven.</p>
      <ol className="my-5 flex flex-wrap gap-2">
        {PASOS.map((p, i) => (
          <li key={p} className={`flex items-center gap-2 rounded-full border-2 py-1 pl-1 pr-3 text-sm font-bold ${i === paso ? "border-marca-oscuro text-marca-oscuro" : "border-slate-200 text-slate-500"}`}>
            <span className={`grid h-6 w-6 place-items-center rounded-full text-xs ${i < paso ? "bg-[#00A86B] text-[#04140D]" : i === paso ? "bg-marca-oscuro text-white dark:text-[#04140D]" : "bg-slate-100"}`}>{i < paso ? "✓" : i + 1}</span>{p}
          </li>
        ))}
      </ol>
      <form ref={ref} onSubmit={onSubmit} className="tarjeta space-y-4">
        <input type="hidden" name="tipo" value={tipo} />
        <div hidden={paso !== 0}>
          <h2 className="mb-1 text-lg font-bold">¿Qué tipo de comercio es?</h2>
          <p className="mb-3 text-sm text-slate-500">Según el tipo te cargamos servicios y horarios de ejemplo. Después los cambias a tu medida.</p>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {Object.entries(RUBROS).map(([k, x]) => (
              <button type="button" key={k} onClick={() => setTipo(k)} aria-pressed={tipo === k}
                className={`min-h-24 rounded-xl border-2 p-3 text-left ${tipo === k ? "border-marca-oscuro bg-rosa text-rosa-texto" : "border-slate-200 bg-white hover:border-slate-300"}`}>
                <b className="block">{x.nombre}</b><span className="text-xs opacity-75">{x.descripcion}</span>
              </button>
            ))}
          </div>
        </div>
        <div hidden={paso !== 1}>
          <h2 className="mb-1 text-lg font-bold">¿Cómo se llama?</h2>
          <p className="mb-3 text-sm text-slate-500">Es el nombre que ven tus clientes al reservar. También arma tu link.</p>
          <label className="etiqueta">Nombre del comercio<input name="nombre" defaultValue={nombre} maxLength={120} className="campo" /></label>
        </div>
        <div hidden={paso !== 2}>
          <h2 className="mb-1 text-lg font-bold">Horarios de atención</h2>
          <p className="mb-3 text-sm text-slate-500">Solo se puede reservar dentro de estos horarios.</p>
          {/* key: al cambiar el tipo se proponen los horarios típicos de ese tipo */}
          <EditorHorario key={tipo} valor={r ? horarioPorDefecto(r.horario.dias, r.horario.desde, r.horario.hasta) : horarioPorDefecto([1, 2, 3, 4, 5], "09:00", "18:00")} />
        </div>
        <div hidden={paso !== 3}>
          <h2 className="mb-1 text-lg font-bold">Datos de contacto</h2>
          <p className="mb-3 text-sm text-slate-500">Se muestran en tu página de reservas. Completa los que quieras.</p>
          <CamposContacto v={{}} sinNombre />
        </div>
        {error && <p className="text-sm font-medium text-red-600">{error}</p>}
        <Resultado estado={estado} />
        <div className="flex flex-wrap gap-2">
          {paso > 0 && <button type="button" className="btn-sec" onClick={() => { setError(""); setPaso(paso - 1); }}>Atrás</button>}
          {paso < 3 ? <button type="button" className="btn" onClick={siguiente}>Siguiente</button>
            : <button className="btn" disabled={pendiente}>{pendiente ? "Guardando…" : "Terminar y obtener mi link"}</button>}
        </div>
      </form>
    </div>
  );
}
