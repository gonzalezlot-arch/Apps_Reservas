"use client";
import { useEffect, useState } from "react";
import { useFormAccion } from "@/components/useFormAccion";
import { horariosAdmin, reservarAdmin } from "@/app/acciones-comercio";
import { aHora, dinero, duracionTexto } from "@/lib/fechas";
import { Resultado } from "@/components/Resultado";

export type ServicioUI = { id: number; nombre: string; duracion: number; precio: number; color: number };
export type RecursoUI = { id: number; nombre: string; servicios: number[] };
export type ReservaUI = {
  id: number; recursoId: number; servicioId: number; fecha: string; inicio: number; duracion: number; cliente: string; telefono: string;
  email: string | null; nota: string | null; servicioNombre: string; recursoNombre: string; precio: number; estado: "CONFIRMADA" | "ATENDIDA" | "NO_VINO" | "CANCELADA"; origen: "WEB" | "ADMIN";
};

const hace = (r: RecursoUI, s: number) => !r.servicios.length || r.servicios.includes(s);

export function FormReserva(p: {
  servicios: ServicioUI[]; recursos: RecursoUI[]; moneda: string; etiquetaRecurso: string; etiquetaCliente: string; hoy: string; salud?: boolean;
  inicial: { fecha: string; recursoId?: number; inicio?: number }; reserva?: ReservaUI; onListo: () => void;
}) {
  const r0 = p.reserva;
  const recIni = p.recursos.find((r) => r.id === (r0?.recursoId ?? p.inicial.recursoId));
  const [servicioId, setServicioId] = useState<number>(r0?.servicioId ?? (recIni ? p.servicios.find((s) => hace(recIni, s.id))?.id : p.servicios[0]?.id) ?? 0);
  const [recursoId, setRecursoId] = useState<number>(r0?.recursoId ?? p.inicial.recursoId ?? 0);
  const [fecha, setFecha] = useState(p.inicial.fecha);
  const [inicio, setInicio] = useState<number | null>(r0?.inicio ?? p.inicial.inicio ?? null);
  const [libres, setLibres] = useState<number[] | null>(null);
  const [aviso, setAviso] = useState("");
  const { estado, onSubmit, pendiente } = useFormAccion(async (e, f) => {
    const r = await reservarAdmin(e, f);
    if (r?.ok) p.onListo();
    return r;
  });
  const recs = p.recursos.filter((r) => hace(r, servicioId));
  const rid = recs.some((r) => r.id === recursoId) ? recursoId : 0;

  useEffect(() => {
    let vivo = true;
    setLibres(null);
    if (!servicioId || !fecha) return;
    horariosAdmin(servicioId, rid || null, fecha, r0?.id).then((l) => {
      if (!vivo) return;
      const horas = l.map((x) => x.inicio);
      setLibres(horas);
      setInicio((i) => {
        if (i !== null && !horas.includes(i)) { setAviso(`${aHora(i)} no está libre para este servicio. Elige otro horario.`); return null; }
        return i;
      });
    });
    return () => { vivo = false; };
  }, [servicioId, rid, fecha, r0?.id]);

  return (
    <form onSubmit={onSubmit} className="space-y-3">
      {r0 && <input type="hidden" name="id" value={r0.id} />}
      <input type="hidden" name="inicio" value={inicio ?? ""} />
      <label className="etiqueta">Servicio
        <select name="servicioId" value={servicioId} onChange={(e) => { setServicioId(Number(e.target.value)); setAviso(""); }} className="campo">
          {p.servicios.map((s) => <option key={s.id} value={s.id}>{s.nombre} · {duracionTexto(s.duracion)}{s.precio ? ` · ${dinero(s.precio, p.moneda)}` : ""}</option>)}
        </select>
      </label>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="etiqueta">{p.etiquetaRecurso}
          <select name="recursoId" value={rid} onChange={(e) => { setRecursoId(Number(e.target.value)); setAviso(""); }} className="campo">
            <option value={0}>Cualquiera disponible</option>
            {recs.map((r) => <option key={r.id} value={r.id}>{r.nombre}</option>)}
          </select>
        </label>
        <label className="etiqueta">Fecha<input type="date" name="fecha" value={fecha} onChange={(e) => { setFecha(e.target.value); setAviso(""); }} className="campo" required /></label>
      </div>
      <div>
        <p className="etiqueta">Horario libre</p>
        {libres === null ? <p className="mt-1 text-sm text-slate-500">Buscando horarios…</p>
          : libres.length ? (
            <div className="mt-1 grid grid-cols-[repeat(auto-fill,minmax(4.5rem,1fr))] gap-1.5">
              {libres.map((m) => (
                <button type="button" key={m} onClick={() => { setInicio(m); setAviso(""); }} aria-pressed={inicio === m}
                  className={`min-h-10 rounded-lg border-2 text-sm font-bold tabular-nums ${inicio === m ? "border-marca-oscuro bg-marca-oscuro text-white dark:text-bosque" : "border-slate-200 bg-white hover:border-slate-300"}`}>{aHora(m)}</button>
              ))}
            </div>
          ) : <p className="mt-1 rounded-lg bg-slate-50 p-3 text-sm">No hay horarios libres ese día para este servicio.</p>}
        {aviso && <p className="mt-1 text-sm text-amber-700">{aviso}</p>}
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="etiqueta">{p.etiquetaCliente}<input name="cliente" defaultValue={r0?.cliente} className="campo" autoComplete="off" required /></label>
        <label className="etiqueta">Teléfono<input name="telefono" defaultValue={r0?.telefono} inputMode="tel" className="campo" autoComplete="off" required /></label>
      </div>
      <label className="etiqueta">Nota (opcional)<input name="nota" defaultValue={r0?.nota ?? ""} maxLength={300} className="campo" />
        {p.salud && <span className="mt-1 block text-xs font-normal text-slate-500">No escribas síntomas, motivos de consulta ni diagnósticos: son datos sensibles.</span>}
      </label>
      {!r0 && (
        <label className="flex items-start gap-2 text-sm">
          <input type="checkbox" name="autoriza" required className="mt-0.5 h-5 w-5 shrink-0 accent-esmeralda" />
          <span>El {p.etiquetaCliente.toLowerCase()} me autorizó a registrar sus datos para gestionar la cita (<a href="/privacidad" target="_blank" rel="noopener" className="font-bold text-marca underline">política de datos</a>).</span>
        </label>
      )}
      <Resultado estado={estado} />
      <button className="btn-coral w-full sm:w-auto" disabled={pendiente || inicio === null}>{pendiente ? "Guardando…" : r0 ? "Guardar nuevo horario" : "Confirmar reserva"}</button>
    </form>
  );
}
