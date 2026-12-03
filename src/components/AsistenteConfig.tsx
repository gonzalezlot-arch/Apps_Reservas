"use client";
import { useRef, useState } from "react";
import { useFormAccion } from "@/components/useFormAccion";
import { configurarComercio } from "@/app/acciones-comercio";
import { RUBROS } from "@/lib/rubros";
import { duracionTexto } from "@/lib/fechas";
import { EditorHorario, horarioPorDefecto } from "@/components/EditorHorario";
import { CamposContacto } from "@/components/CamposContacto";
import { PasosConfig } from "@/components/PasosConfig";
import { Resultado } from "@/components/Resultado";
import { ElegirModo } from "@/components/MiComercio";
import type { Modo } from "@/lib/agenda";

type Serv = { nombre: string; duracion: number; precio: number; detalles?: string };
const DURACIONES = [10, 15, 20, 30, 40, 45, 60, 75, 90, 120, 150, 180, 240];

// Asistente por etapas: 1) datos y tipo, 2) horarios, 3) servicios. Al guardar pasa a 4) compartir el link (/configurar/listo).
export function AsistenteConfig({ nombre }: { nombre: string }) {
  const [paso, setPaso] = useState(0);
  const [tipo, setTipo] = useState<string>("");
  const [servicios, setServicios] = useState<Serv[]>([]);
  const [modo, setModo] = useState<Modo>("hora");
  const [error, setError] = useState("");
  const ref = useRef<HTMLFormElement>(null);
  const { estado, onSubmit, pendiente } = useFormAccion(configurarComercio);
  const r = RUBROS[tipo];

  function elegirTipo(k: string) {
    setTipo(k);
    // Servicios de ejemplo del tipo elegido; se pueden cambiar en la etapa 3.
    setServicios(RUBROS[k].servicios.map((s) => ({ ...s })));
    // Producciones y eventos se reservan por fecha; el resto, por hora. Se puede cambiar en la etapa 2.
    setModo(RUBROS[k].modo ?? "hora");
  }

  function siguiente() {
    setError("");
    const f = ref.current!;
    if (paso === 0) {
      if (!tipo) return setError("Elige el tipo de comercio");
      if ((f.elements.namedItem("nombre") as HTMLInputElement).value.trim().length < 2) return setError("Escribe el nombre del comercio");
      const correo = f.elements.namedItem("email") as HTMLInputElement;
      if (!correo.checkValidity()) return setError("Revisa el correo de contacto");
    }
    if (paso === 1 && ![0, 1, 2, 3, 4, 5, 6].some((d) => (f.elements.namedItem(`h${d}_on`) as HTMLInputElement).checked)) return setError("Marca al menos un día de atención");
    setPaso(paso + 1);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function enviar(e: React.FormEvent<HTMLFormElement>) {
    const validos = servicios.filter((s) => s.nombre.trim().length >= 2);
    if (!validos.length) { e.preventDefault(); return setError("Agrega al menos un servicio con su nombre"); }
    setError("");
    onSubmit(e);
  }

  const cambiar = (i: number, d: Partial<Serv>) => setServicios(servicios.map((s, j) => (j === i ? { ...s, ...d } : s)));

  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="text-3xl font-extrabold tracking-tight">Configura tu comercio</h1>
      <p className="mt-1 text-slate-500">Cuatro etapas y tus clientes ya pueden reservar.</p>
      <PasosConfig paso={paso} />
      <form ref={ref} onSubmit={enviar} className="tarjeta space-y-4">
        <input type="hidden" name="tipo" value={tipo} />
        <input type="hidden" name="servicios" value={JSON.stringify(servicios.filter((s) => s.nombre.trim()))} />

        <div hidden={paso !== 0} className="space-y-5">
          <div>
            <h2 className="mb-1 text-lg font-bold">¿Qué tipo de comercio es?</h2>
            <p className="mb-3 text-sm text-slate-500">Según el tipo te proponemos horarios y servicios de ejemplo. En las siguientes etapas los ajustas.</p>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {Object.entries(RUBROS).map(([k, x]) => (
                <button type="button" key={k} onClick={() => elegirTipo(k)} aria-pressed={tipo === k}
                  className={`min-h-24 rounded-xl border-2 p-3 text-left ${tipo === k ? "border-marca-oscuro bg-rosa text-rosa-texto" : "border-slate-200 bg-white hover:border-slate-300"}`}>
                  <b className="block">{x.nombre}</b><span className="text-xs opacity-75">{x.descripcion}</span>
                </button>
              ))}
            </div>
          </div>
          <div>
            <h2 className="mb-1 text-lg font-bold">Datos del comercio</h2>
            <p className="mb-3 text-sm text-slate-500">El nombre lo ven tus clientes al reservar y arma tu link. El contacto aparece en tu página de reservas; completa los que quieras.</p>
            <label className="etiqueta mb-3">Nombre del comercio<input name="nombre" defaultValue={nombre} maxLength={120} className="campo" /></label>
            <CamposContacto v={{}} sinNombre />
          </div>
        </div>

        <div hidden={paso !== 1}>
          <div className="mb-5"><ElegirModo modo={modo} onCambiar={setModo} /></div>
          <h2 className="mb-1 text-lg font-bold">{modo === "dia" ? "Días de trabajo" : "Horarios de atención"}</h2>
          <p className="mb-3 text-sm text-slate-500">{modo === "dia"
            ? "Tus clientes solo pueden reservar los días marcados. La hora de apertura es la hora de inicio que verás en tu agenda."
            : "Solo se puede reservar dentro de estos horarios."}</p>
          {/* key: al cambiar el tipo se proponen los horarios típicos de ese tipo */}
          <EditorHorario key={tipo} valor={r ? horarioPorDefecto(r.horario.dias, r.horario.desde, r.horario.hasta) : horarioPorDefecto([1, 2, 3, 4, 5], "09:00", "18:00")} />
        </div>

        <div hidden={paso !== 2}>
          <h2 className="mb-1 text-lg font-bold">Servicios que prestas</h2>
          <p className="mb-3 text-sm text-slate-500">Tus clientes eligen uno al reservar. La duración define cuánto tiempo se bloquea en la agenda. El precio es opcional.</p>
          <div className="space-y-2">
            {servicios.map((s, i) => (
              <div key={i} className="grid grid-cols-[minmax(0,1fr)_auto] gap-2 rounded-xl border-2 border-slate-200 p-3 sm:grid-cols-[minmax(0,1fr)_9rem_9rem_auto] sm:items-end">
                <label className="etiqueta col-span-2 sm:col-span-1">Servicio
                  <input value={s.nombre} onChange={(e) => cambiar(i, { nombre: e.target.value })} maxLength={120} className="campo" placeholder="Ej: Corte clásico" />
                </label>
                <label className="etiqueta">Duración
                  <select value={s.duracion} onChange={(e) => cambiar(i, { duracion: Number(e.target.value) })} className="campo">
                    {[...new Set([...DURACIONES, s.duracion])].sort((a, b) => a - b).map((d) => <option key={d} value={d}>{duracionTexto(d)}</option>)}
                  </select>
                </label>
                <label className="etiqueta">Precio
                  <input value={s.precio ? s.precio.toLocaleString("es-CO") : ""} onChange={(e) => cambiar(i, { precio: Number(e.target.value.replace(/\D/g, "") || 0) })} inputMode="numeric" className="campo" placeholder="0" />
                </label>
                <button type="button" className="btn-sec self-end" aria-label={`Quitar ${s.nombre || "servicio"}`} onClick={() => setServicios(servicios.filter((_, j) => j !== i))}>Quitar</button>
                <label className="etiqueta col-span-2 sm:col-span-4">Detalles (opcional)
                  <textarea value={s.detalles ?? ""} onChange={(e) => cambiar(i, { detalles: e.target.value })} maxLength={1000} rows={2} className="campo" placeholder="Qué incluye, qué debe traer el cliente, tiempos de entrega…" />
                </label>
              </div>
            ))}
          </div>
          <button type="button" className="btn-sec mt-3" onClick={() => setServicios([...servicios, { nombre: "", duracion: 30, precio: 0 }])}>+ Agregar servicio</button>
          <p className="mt-3 text-sm text-slate-500">Después puedes cambiarlos, agregar más y elegir qué {r ? r.recursos.toLowerCase() : "profesionales"} hacen cada uno en <b>Mi comercio</b>.</p>
        </div>

        {error && <p className="text-sm font-medium text-red-600">{error}</p>}
        <Resultado estado={estado} />
        <div className="flex flex-wrap gap-2">
          {paso > 0 && <button type="button" className="btn-sec" onClick={() => { setError(""); setPaso(paso - 1); }}>Atrás</button>}
          {/* key distinta: si React reutiliza el mismo botón, el clic en "Siguiente" de Horarios
              lo convierte en submit antes de terminar y guarda sin pasar por Servicios. */}
          {paso < 2 ? <button key="siguiente" type="button" className="btn" onClick={siguiente}>Siguiente</button>
            : <button key="guardar" type="submit" className="btn-coral" disabled={pendiente}>{pendiente ? "Guardando…" : "Guardar y ver mi link"}</button>}
        </div>
      </form>
    </div>
  );
}
