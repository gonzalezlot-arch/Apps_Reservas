"use client";
import Link from "next/link";
import { useCallback, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { cambiarEstadoReserva } from "@/app/acciones-comercio";
import { aHora, DIAS_CORTOS, dinero, duracionTexto, fechaLarga, sumarDias, diaSemana } from "@/lib/fechas";
import { colorServicio } from "@/lib/rubros";
import { numeroWhatsApp } from "@/lib/agenda";
import { Modal } from "@/components/Modal";
import { COLOR_ESTADO, ESTADOS } from "@/lib/estados";
import { FormReserva, type RecursoUI, type ReservaUI, type ServicioUI } from "@/components/FormReserva";


const PX = 1.5; // píxeles por minuto

type Props = {
  fecha: string; hoy: string; minutoAhora: number; comercio: string; moneda: string;
  horario: { abierto: boolean; desde: number; hasta: number }; horarioBase: { desde: number; hasta: number }; intervalo: number;
  servicios: ServicioUI[]; recursos: RecursoUI[]; reservas: ReservaUI[]; semana: { fecha: string; n: number }[];
  etiquetas: { recurso: string; recursos: string; cliente: string }; abrir?: number;
};

type Abierto = null | { tipo: "nueva"; recursoId?: number; inicio?: number } | { tipo: "ver"; id: number } | { tipo: "mover"; id: number };

export function AgendaDia(p: Props) {
  const router = useRouter();
  const [modal, setModal] = useState<Abierto>(p.abrir ? { tipo: "ver", id: p.abrir } : null);
  const cerrar = useCallback(() => setModal(null), []);
  const listo = () => { setModal(null); router.refresh(); };
  const activas = p.reservas.filter((r) => r.estado !== "CANCELADA");
  const ingreso = activas.filter((r) => r.estado !== "NO_VINO").reduce((s, r) => s + r.precio, 0);
  const proxima = p.fecha === p.hoy ? activas.filter((r) => r.inicio >= p.minutoAhora).sort((a, b) => a.inicio - b.inicio)[0] : activas.sort((a, b) => a.inicio - b.inicio)[0];

  let a = p.horario.abierto ? p.horario.desde : p.horarioBase.desde;
  let b = p.horario.abierto ? p.horario.hasta : p.horarioBase.hasta;
  for (const r of activas) { a = Math.min(a, r.inicio); b = Math.max(b, r.inicio + r.duracion); }
  a = Math.floor(a / 60) * 60; b = Math.ceil(b / 60) * 60;
  const alto = (b - a) * PX;
  const horas: number[] = [];
  for (let m = a; m <= b; m += 60) horas.push(m);
  const sel = modal && modal.tipo !== "nueva" ? p.reservas.find((r) => r.id === modal.id) : undefined;

  return (
    <div>
      <div className="mb-4 grid gap-4 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">{fechaLarga(p.fecha)}</h1>
          <div className="mt-3 flex flex-wrap items-center gap-1.5">
            <Link href={`/?fecha=${sumarDias(p.fecha, -1)}`} className="btn-sec !px-3" aria-label="Día anterior">‹</Link>
            <Link href="/" className="btn-sec">Hoy</Link>
            <Link href={`/?fecha=${sumarDias(p.fecha, 1)}`} className="btn-sec !px-3" aria-label="Día siguiente">›</Link>
            <input type="date" value={p.fecha} onChange={(e) => e.target.value && router.push(`/?fecha=${e.target.value}`)} className="campo !mt-0 !w-auto" aria-label="Elegir fecha" />
            <button type="button" className="btn-coral ml-auto sm:ml-2" onClick={() => setModal({ tipo: "nueva" })}>+ Nueva reserva</button>
          </div>
          <div className="mt-3 grid max-w-xl grid-cols-7 gap-1">
            {p.semana.map((d) => (
              <Link key={d.fecha} href={`/?fecha=${d.fecha}`} aria-current={d.fecha === p.fecha ? "date" : undefined}
                className={`rounded-lg border-2 py-1 text-center leading-tight ${d.fecha === p.fecha ? "border-marca-oscuro bg-marca-oscuro text-white dark:text-bosque" : d.fecha === p.hoy ? "border-marca bg-white" : "border-slate-200 bg-white"}`}>
                <span className="block text-xs opacity-70">{DIAS_CORTOS[diaSemana(d.fecha)]}</span>
                <b className="block text-lg">{Number(d.fecha.slice(8))}</b>
                <span className="block min-h-4 text-xs font-bold">{d.n ? `${d.n} res.` : ""}</span>
              </Link>
            ))}
          </div>
        </div>
        <div className="grid grid-cols-3 overflow-hidden rounded-xl border-2 border-marca-oscuro bg-white">
          {[[String(activas.length), "reservas"], [dinero(ingreso, p.moneda), "ingreso estimado"], [proxima ? aHora(proxima.inicio) : "—", p.fecha === p.hoy ? "próxima" : "primera"]].map(([v, l], i) => (
            <div key={l} className={`px-3 py-2 sm:px-4 ${i ? "border-l-2 border-marca-oscuro" : ""}`}><b className="block whitespace-nowrap text-xl font-extrabold sm:text-2xl">{v}</b><span className="whitespace-nowrap text-xs text-slate-500">{l}</span></div>
          ))}
        </div>
      </div>

      {!p.horario.abierto && <p className="mb-3 rounded-lg bg-rosa px-4 py-2.5 text-sm font-medium text-rosa-texto">Este día está cerrado según tu horario. Puedes cambiarlo en Mi comercio.</p>}

      {p.recursos.length ? (
        <div className="overflow-hidden rounded-xl border-2 border-marca-oscuro bg-white">
          <div className="overflow-x-auto">
            <div className="grid min-w-full" style={{ gridTemplateColumns: `3.5rem repeat(${p.recursos.length}, minmax(${p.recursos.length > 2 ? 9.5 : 12}rem, 1fr))` }}>
              <div className="sticky top-0 border-b-2 border-r-2 border-marca-oscuro bg-slate-50" />
              {p.recursos.map((r) => {
                const n = activas.filter((x) => x.recursoId === r.id).length;
                return <div key={r.id} className="truncate border-b-2 border-marca-oscuro bg-slate-50 px-3 py-2 font-bold">{r.nombre}<span className="block text-xs font-normal text-slate-500">{n} {n === 1 ? "reserva" : "reservas"}</span></div>;
              })}
              <div className="relative border-r-2 border-marca-oscuro bg-slate-50" style={{ height: alto }}>
                {horas.map((m, i) => (
                  <span key={m} className="absolute right-2 text-xs tabular-nums text-slate-500" style={{ top: (m - a) * PX, transform: i === 0 ? "translateY(2px)" : i === horas.length - 1 ? "translateY(-110%)" : "translateY(-50%)" }}>{aHora(m)}</span>
                ))}
              </div>
              {p.recursos.map((r) => (
                <div key={r.id} className="relative cursor-copy border-l border-slate-200 first-of-type:border-l-0" style={{ height: alto }}
                  onClick={(e) => {
                    if ((e.target as HTMLElement).closest("[data-reserva]")) return;
                    const y = e.clientY - e.currentTarget.getBoundingClientRect().top;
                    setModal({ tipo: "nueva", recursoId: r.id, inicio: a + Math.floor(y / PX / p.intervalo) * p.intervalo });
                  }}>
                  {horas.map((m) => <div key={m} className="pointer-events-none absolute inset-x-0 border-t border-slate-200" style={{ top: (m - a) * PX }} />)}
                  {p.horario.abierto ? (
                    <>
                      {p.horario.desde > a && <div className="pointer-events-none absolute inset-x-0 top-0 bg-[repeating-linear-gradient(135deg,transparent_0_6px,rgba(127,140,133,.18)_6px_8px)]" style={{ height: (p.horario.desde - a) * PX }} />}
                      {p.horario.hasta < b && <div className="pointer-events-none absolute inset-x-0 bg-[repeating-linear-gradient(135deg,transparent_0_6px,rgba(127,140,133,.18)_6px_8px)]" style={{ top: (p.horario.hasta - a) * PX, height: (b - p.horario.hasta) * PX }} />}
                    </>
                  ) : <div className="pointer-events-none absolute inset-0 bg-[repeating-linear-gradient(135deg,transparent_0_6px,rgba(127,140,133,.18)_6px_8px)]" />}
                  {p.fecha === p.hoy && p.minutoAhora >= a && p.minutoAhora <= b && <div className="pointer-events-none absolute inset-x-0 z-10 border-t-2 border-red-600" style={{ top: (p.minutoAhora - a) * PX }} />}
                  {activas.filter((x) => x.recursoId === r.id).map((x) => {
                    const s = p.servicios.find((y) => y.id === x.servicioId);
                    const c = colorServicio(s?.color ?? 0);
                    const h = Math.max(x.duracion * PX - 2, 24);
                    return (
                      <button key={x.id} type="button" data-reserva onClick={() => setModal({ tipo: "ver", id: x.id })}
                        className={`absolute inset-x-1 z-[5] overflow-hidden rounded-lg px-2 py-1 text-left leading-tight ${x.estado === "ATENDIDA" ? "opacity-60" : ""}`}
                        style={{ top: (x.inicio - a) * PX, height: h, borderLeft: `5px solid ${c}`, background: `color-mix(in srgb, ${c} 18%, var(--color-white))` }}>
                        <b className={`block truncate text-sm ${x.estado === "NO_VINO" ? "line-through" : ""}`}>{aHora(x.inicio)} {x.cliente}</b>
                        {h > 40 && <span className="block truncate text-xs text-slate-600">{x.servicioNombre}{x.origen === "WEB" ? " · web" : ""}</span>}
                      </button>
                    );
                  })}
                </div>
              ))}
            </div>
          </div>
        </div>
      ) : (
        <div className="rounded-xl border-2 border-dashed border-slate-300 p-8 text-center">
          <p className="mb-3 font-bold">No hay {p.etiquetas.recursos.toLowerCase()} cargados</p>
          <Link href="/comercio" className="btn">Cargar en Mi comercio</Link>
        </div>
      )}
      <p className="mt-2 text-xs text-slate-500">Toca un espacio libre para reservar ahí, o una reserva para verla. &quot;web&quot; = la hizo el cliente desde tu link.</p>
      <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500">
        {p.servicios.map((s) => <span key={s.id} className="flex items-center gap-1.5"><span className="h-3 w-3 rounded-sm" style={{ background: colorServicio(s.color) }} />{s.nombre}</span>)}
      </div>

      {modal?.tipo === "nueva" && (
        <Modal titulo="Nueva reserva" onCerrar={cerrar}>
          <FormReserva servicios={p.servicios} recursos={p.recursos} moneda={p.moneda} etiquetaRecurso={p.etiquetas.recurso} etiquetaCliente={p.etiquetas.cliente} hoy={p.hoy}
            inicial={{ fecha: p.fecha, recursoId: modal.recursoId, inicio: modal.inicio }} onListo={listo} />
        </Modal>
      )}
      {modal?.tipo === "mover" && sel && (
        <Modal titulo={`Reprogramar a ${sel.cliente}`} onCerrar={cerrar}>
          <FormReserva servicios={p.servicios} recursos={p.recursos} moneda={p.moneda} etiquetaRecurso={p.etiquetas.recurso} etiquetaCliente={p.etiquetas.cliente} hoy={p.hoy}
            inicial={{ fecha: sel.fecha < p.hoy ? p.hoy : sel.fecha }} reserva={sel} onListo={listo} />
        </Modal>
      )}
      {modal?.tipo === "ver" && sel && <Detalle r={sel} p={p} onCerrar={cerrar} onMover={() => setModal({ tipo: "mover", id: sel.id })} />}
    </div>
  );
}

type DatosDetalle = { comercio: string; moneda: string; etiquetas: { recurso: string }; porDia?: boolean };

export function Detalle({ r, p, onCerrar, onMover }: { r: ReservaUI; p: DatosDetalle; onCerrar: () => void; onMover: () => void }) {
  const router = useRouter();
  const [pendiente, iniciar] = useTransition();
  const wa = numeroWhatsApp(r.telefono);
  const msg = `Hola ${r.cliente}, te recordamos tu reserva en ${p.comercio} el ${fechaLarga(r.fecha).toLowerCase()}${p.porDia ? "" : ` a las ${aHora(r.inicio)}`} (${r.servicioNombre}).`;
  const fila = (k: string, v: React.ReactNode) => <><dt className="text-sm text-slate-500">{k}</dt><dd className="min-w-0 break-words font-medium">{v}</dd></>;
  return (
    <Modal titulo={<>{r.cliente} <span className={`chip align-middle ${COLOR_ESTADO[r.estado]}`}>{ESTADOS[r.estado]}</span></>} onCerrar={onCerrar}>
      <dl className="mb-4 grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-1.5">
        {fila("Cuándo", p.porDia ? fechaLarga(r.fecha) : `${fechaLarga(r.fecha)}, ${aHora(r.inicio)} a ${aHora(r.inicio + r.duracion)}`)}
        {fila("Servicio", `${r.servicioNombre} · ${duracionTexto(r.duracion)}`)}
        {fila(p.etiquetas.recurso, r.recursoNombre)}
        {fila("Precio", dinero(r.precio, p.moneda))}
        {fila("Teléfono", <>{r.telefono}{wa && <> · <a className="font-bold text-marca underline" href={`https://wa.me/${wa}?text=${encodeURIComponent(msg)}`} target="_blank" rel="noopener">Recordar por WhatsApp</a></>}</>)}
        {r.email && fila("Correo", r.email)}
        {r.nota && fila("Nota", r.nota)}
        {fila("Origen", r.origen === "WEB" ? "La hizo el cliente desde el link" : "La creó el comercio")}
      </dl>
      <div className="mb-3 grid grid-cols-2 gap-2">
        {(Object.keys(ESTADOS) as (keyof typeof ESTADOS)[]).map((e) => (
          <button key={e} type="button" disabled={pendiente} onClick={() => iniciar(async () => { await cambiarEstadoReserva(r.id, e); router.refresh(); })}
            className={r.estado === e ? "btn" : "btn-sec"}>{ESTADOS[e]}</button>
        ))}
      </div>
      {r.estado !== "CANCELADA" && <button type="button" className="btn-rosa" onClick={onMover}>Reprogramar</button>}
    </Modal>
  );
}
