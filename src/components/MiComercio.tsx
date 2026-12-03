"use client";
import { useRef, useState, useTransition } from "react";
import { useFormAccion } from "@/components/useFormAccion";
import { guardarDatos, guardarRecurso, guardarServicio, quitarRecurso, quitarServicio } from "@/app/acciones-comercio";
import { RUBROS, COLORES, colorServicio } from "@/lib/rubros";
import { MODOS, modoDe, type Modo } from "@/lib/agenda";
import { EditorHorario, type DiaHorario } from "@/components/EditorHorario";
import { CamposContacto } from "@/components/CamposContacto";
import { Resultado } from "@/components/Resultado";

export function LinkPublico({ url, nuevo, nombre }: { url: string; nuevo: boolean; nombre: string }) {
  const [copiado, setCopiado] = useState(false);
  const wa = `https://wa.me/?text=${encodeURIComponent(`Reserva tu turno en ${nombre}: ${url}`)}`;
  return (
    <section className={`rounded-xl bg-rosa p-4 text-rosa-texto ${nuevo ? "ring-4 ring-esmeralda" : ""}`}>
      <h2 className="text-lg font-extrabold">{nuevo ? "¡Listo! Este es tu link de reservas" : "Link de reservas para tus clientes"}</h2>
      <p className="mb-3 text-sm">Compártelo por WhatsApp, Instagram o donde quieras. Quien lo abre ve solo tu comercio: servicios, horarios libres y contacto.</p>
      <div className="flex flex-wrap items-center gap-2">
        <code className="min-w-0 flex-1 break-all rounded-lg bg-white px-3 py-2 text-sm text-slate-900">{url}</code>
        <button type="button" className="btn" onClick={async () => { try { await navigator.clipboard.writeText(url); setCopiado(true); setTimeout(() => setCopiado(false), 2000); } catch {} }}>{copiado ? "¡Copiado!" : "Copiar"}</button>
        <a className="btn-sec" href={wa} target="_blank" rel="noopener">Enviar por WhatsApp</a>
        <a className="btn-sec" href={url} target="_blank">Ver página</a>
      </div>
    </section>
  );
}

type Datos = { nombre: string; tipo: string; slug: string; telefono: string | null; whatsapp: string | null; email: string | null; instagram: string | null; direccion: string | null; moneda: string; intervalo: number; diasMaximo: number; modo: string };

/** "¿Cómo reservan tus clientes?": por hora o por fecha. Envía el campo `modo`. */
export function ElegirModo({ modo, onCambiar }: { modo: Modo; onCambiar: (m: Modo) => void }) {
  return (
    <fieldset>
      <legend className="etiqueta mb-1">¿Cómo reservan tus clientes?</legend>
      <input type="hidden" name="modo" value={modo} />
      <div className="grid gap-2 sm:grid-cols-2">
        {(Object.keys(MODOS) as Modo[]).map((k) => (
          <button key={k} type="button" onClick={() => onCambiar(k)} aria-pressed={modo === k}
            className={`rounded-xl border-2 p-3 text-left ${modo === k ? "border-marca-oscuro bg-rosa text-rosa-texto" : "border-slate-200 bg-white hover:border-slate-300"}`}>
            <b className="block">{MODOS[k].nombre}</b><span className="text-xs opacity-80">{MODOS[k].descripcion}</span>
          </button>
        ))}
      </div>
    </fieldset>
  );
}

export function FormDatos({ c, horario, base }: { c: Datos; horario: DiaHorario[]; base: string }) {
  const { estado, onSubmit, pendiente } = useFormAccion(guardarDatos);
  const [modo, setModo] = useState<Modo>(modoDe(c.modo));
  return (
    <form onSubmit={onSubmit} className="tarjeta space-y-5">
      <div>
        <h2 className="mb-3 text-lg font-bold">Datos del comercio</h2>
        <div className="mb-3 grid gap-3 sm:grid-cols-2">
          <label className="etiqueta">Tipo de comercio
            <select name="tipo" defaultValue={c.tipo} className="campo">{Object.entries(RUBROS).map(([k, x]) => <option key={k} value={k}>{x.nombre}</option>)}</select>
          </label>
          <label className="etiqueta">Link<span className="mt-1 flex items-center rounded-lg border-2 border-slate-200 bg-slate-50 pl-3 text-sm font-normal text-slate-500"><span className="whitespace-nowrap">{base}/r/</span><input name="slug" defaultValue={c.slug} className="min-w-0 flex-1 rounded-r-lg bg-white px-2 py-2 text-base text-slate-900 focus:outline-none" /></span></label>
        </div>
        <CamposContacto v={c} />
      </div>
      <div>
        <h2 className="mb-3 text-lg font-bold">Horarios de atención</h2>
        <EditorHorario valor={horario} />
      </div>
      <div>
        <h2 className="mb-3 text-lg font-bold">Reglas de reserva</h2>
        <div className="mb-3"><ElegirModo modo={modo} onCambiar={setModo} /></div>
        <div className="grid gap-3 sm:grid-cols-3">
          {modo === "hora" ? (
            <label className="etiqueta">Ofrecer horarios cada
              <select name="intervalo" defaultValue={c.intervalo} className="campo">{[5, 10, 15, 20, 30, 60].map((v) => <option key={v} value={v}>{v} minutos</option>)}</select>
            </label>
          ) : <input type="hidden" name="intervalo" value={[5, 10, 15, 20, 30, 60].includes(c.intervalo) ? c.intervalo : 30} />}
          <label className="etiqueta">Se puede reservar hasta<span className="flex items-center gap-2"><input name="diasMaximo" type="number" min={1} max={365} defaultValue={c.diasMaximo} className="campo" /><span className="mt-1 whitespace-nowrap font-normal">días antes</span></span></label>
          <label className="etiqueta">Moneda<input name="moneda" defaultValue={c.moneda} maxLength={5} className="campo" /></label>
        </div>
      </div>
      <Resultado estado={estado} />
      <button className="btn" disabled={pendiente}>{pendiente ? "Guardando…" : "Guardar cambios"}</button>
    </form>
  );
}

type Servicio = { id: number; nombre: string; duracion: number; precio: number; color: number; detalles: string | null };

function FilaServicio({ s, onListo }: { s?: Servicio; onListo?: () => void }) {
  const ref = useRef<HTMLFormElement>(null);
  const [color, setColor] = useState(s?.color ?? 0);
  const { estado, onSubmit, pendiente } = useFormAccion(async (e, f) => {
    const r = await guardarServicio(e, f);
    if (r?.ok && !s) { ref.current?.reset(); onListo?.(); }
    return r;
  });
  return (
    <form ref={ref} onSubmit={onSubmit} className="grid grid-cols-[auto_minmax(0,1fr)] gap-2 border-t border-slate-100 pt-3 sm:grid-cols-[auto_minmax(0,1fr)_6rem_8rem] sm:items-end">
      {s && <input type="hidden" name="id" value={s.id} />}
      <input type="hidden" name="color" value={color} />
      <button type="button" title="Cambiar color" aria-label="Cambiar color" onClick={() => setColor((color + 1) % COLORES.length)} className="mb-2.5 h-6 w-6 self-end rounded-md" style={{ background: colorServicio(color) }} />
      <label className="etiqueta">Servicio<input name="nombre" defaultValue={s?.nombre} className="campo" required /></label>
      <label className="etiqueta col-start-2 sm:col-start-auto">Minutos<input name="duracion" type="number" min={5} step={5} defaultValue={s?.duracion ?? 30} className="campo" required /></label>
      <label className="etiqueta col-start-2 sm:col-start-auto">Precio<input name="precio" inputMode="numeric" defaultValue={s?.precio ?? ""} className="campo" /></label>
      <label className="etiqueta col-start-2 min-w-0 sm:order-last sm:col-span-3 sm:col-start-2">Detalles (opcional)
        <textarea name="detalles" defaultValue={s?.detalles ?? ""} maxLength={1000} rows={2} className="campo" placeholder="Qué incluye, qué debe traer el cliente, tiempos de entrega…" />
      </label>
      <div className="col-start-2 flex gap-2 sm:order-last sm:col-span-3 sm:col-start-2">
        <button className="btn-sec" disabled={pendiente}>{s ? "Guardar" : "Agregar"}</button>
        {s && <BotonQuitar id={s.id} accion={quitarServicio} />}
      </div>
      <div className="col-span-full sm:order-last"><Resultado estado={estado} /></div>
    </form>
  );
}

/** Quitar con confirmación en dos toques (sin ventanas emergentes). Las reservas ya hechas se conservan. */
function BotonQuitar({ id, accion }: { id: number; accion: (f: FormData) => Promise<void> }) {
  const [armado, setArmado] = useState(false);
  const [pendiente, iniciar] = useTransition();
  return (
    <button type="button" className="btn-sec !text-red-600" disabled={pendiente}
      onClick={() => {
        if (!armado) { setArmado(true); setTimeout(() => setArmado(false), 4000); return; }
        const f = new FormData(); f.set("id", String(id));
        iniciar(() => accion(f));
      }}>
      {pendiente ? "Quitando…" : armado ? "¿Seguro? Toca de nuevo" : "Quitar"}
    </button>
  );
}

export function EditorServicios({ servicios }: { servicios: Servicio[] }) {
  const [k, setK] = useState(0);
  return (
    <section className="tarjeta space-y-3">
      <h2 className="text-lg font-bold">Servicios</h2>
      {servicios.map((s) => <FilaServicio key={s.id + ":" + s.nombre + s.duracion + s.precio + s.color + (s.detalles ?? "")} s={s} />)}
      <p className="pt-2 text-sm font-bold text-slate-500">Agregar servicio</p>
      <FilaServicio key={"n" + k} onListo={() => setK(k + 1)} />
    </section>
  );
}

type Recurso = { id: number; nombre: string; servicios: number[] };

function FilaRecurso({ r, servicios, etiqueta }: { r?: Recurso; servicios: Servicio[]; etiqueta: string }) {
  const ref = useRef<HTMLFormElement>(null);
  const { estado, onSubmit, pendiente } = useFormAccion(async (e, f) => {
    const x = await guardarRecurso(e, f);
    if (x?.ok && !r) ref.current?.reset();
    return x;
  });
  return (
    <form ref={ref} onSubmit={onSubmit} className="space-y-2 border-t border-slate-100 pt-3">
      {r && <input type="hidden" name="id" value={r.id} />}
      <div className="flex flex-wrap items-end gap-2">
        <label className="etiqueta min-w-48 flex-1">{etiqueta}<input name="nombre" defaultValue={r?.nombre} className="campo" required /></label>
        <button className="btn-sec" disabled={pendiente}>{r ? "Guardar" : "Agregar"}</button>
        {r && <BotonQuitar id={r.id} accion={quitarRecurso} />}
      </div>
      <fieldset>
        <legend className="mb-1 text-xs text-slate-500">Servicios que hace (si no marcas ninguno, hace todos)</legend>
        <div className="flex flex-wrap gap-1.5">
          {servicios.map((s) => (
            <label key={s.id} className="flex cursor-pointer items-center gap-1.5 rounded-full border-2 border-slate-200 px-2.5 py-1 text-xs font-bold has-[:checked]:border-marca has-[:checked]:bg-emerald-100">
              <input type="checkbox" name="servicios" value={s.id} defaultChecked={r?.servicios.includes(s.id)} className="accent-[#00A878]" />
              <span className="h-2.5 w-2.5 rounded-sm" style={{ background: colorServicio(s.color) }} />{s.nombre}
            </label>
          ))}
        </div>
      </fieldset>
      <Resultado estado={estado} />
    </form>
  );
}

export function EditorRecursos({ recursos, servicios, singular, plural }: { recursos: Recurso[]; servicios: Servicio[]; singular: string; plural: string }) {
  return (
    <section className="tarjeta space-y-3">
      <h2 className="text-lg font-bold">{plural}</h2>
      {recursos.map((r) => <FilaRecurso key={r.id + r.nombre + r.servicios.join()} r={r} servicios={servicios} etiqueta={singular} />)}
      <p className="pt-2 text-sm font-bold text-slate-500">Agregar {singular.toLowerCase()}</p>
      <FilaRecurso servicios={servicios} etiqueta={singular} />
    </section>
  );
}
