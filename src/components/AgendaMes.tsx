"use client";
import { useCallback, useState } from "react";
import { useRouter } from "next/navigation";
import { dinero, diaSemana, fechaLarga, mesDe, sumarMeses } from "@/lib/fechas";
import { colorServicio } from "@/lib/rubros";
import { Modal } from "@/components/Modal";
import { CalendarioMes } from "@/components/CalendarioMes";
import { COLOR_ESTADO, ESTADOS } from "@/lib/estados";
import { Detalle } from "@/components/AgendaDia";
import { FormReserva, type RecursoUI, type ReservaUI, type ServicioUI } from "@/components/FormReserva";

// Agenda de los comercios que reservan por fecha: calendario del mes con las fechas reservadas.
type Props = {
  mes: string; hoy: string; comercio: string; moneda: string; diasAbiertos: number[];
  servicios: ServicioUI[]; recursos: RecursoUI[]; reservas: ReservaUI[];
  etiquetas: { recurso: string; recursos: string; cliente: string }; abrir?: number; fechaInicial?: string;
};

type Abierto = null | { tipo: "nueva"; fecha: string } | { tipo: "ver"; id: number } | { tipo: "mover"; id: number };

export function AgendaMes(p: Props) {
  const router = useRouter();
  const [modal, setModal] = useState<Abierto>(p.abrir ? { tipo: "ver", id: p.abrir } : null);
  const [dia, setDia] = useState(p.fechaInicial && mesDe(p.fechaInicial) === p.mes ? p.fechaInicial : mesDe(p.hoy) === p.mes ? p.hoy : `${p.mes}-01`);
  const cerrar = useCallback(() => setModal(null), []);
  const listo = () => { setModal(null); router.refresh(); };
  const activas = p.reservas.filter((r) => r.estado !== "CANCELADA");
  const delDia = (f: string) => activas.filter((r) => r.fecha === f);
  const cupos = Math.max(p.recursos.length, 1);
  const ingreso = activas.filter((r) => r.estado !== "NO_VINO").reduce((s, r) => s + r.precio, 0);
  const fechasOcupadas = new Set(activas.map((r) => r.fecha)).size;
  const ir = (mes: string) => router.push(`/?mes=${mes}`);
  const sel = modal && modal.tipo !== "nueva" ? p.reservas.find((r) => r.id === modal.id) : undefined;
  const lista = p.reservas.filter((r) => r.fecha === dia);
  const datosDetalle = { comercio: p.comercio, moneda: p.moneda, etiquetas: p.etiquetas, porDia: true };

  return (
    <div>
      <div className="mb-4 grid gap-4 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">Fechas reservadas</h1>
          <p className="mt-1 text-sm text-slate-500">Tus clientes eligen una fecha libre desde tu link. Cada día admite {cupos === 1 ? "una reserva" : `${cupos} reservas (una por cada ${p.etiquetas.recurso.toLowerCase()})`}.</p>
        </div>
        <div className="grid grid-cols-3 overflow-hidden rounded-xl border-2 border-marca-oscuro bg-white">
          {[[String(activas.length), "reservas del mes"], [dinero(ingreso, p.moneda), "ingreso estimado"], [String(fechasOcupadas), fechasOcupadas === 1 ? "fecha ocupada" : "fechas ocupadas"]].map(([v, l], i) => (
            <div key={l} className={`px-3 py-2 sm:px-4 ${i ? "border-l-2 border-marca-oscuro" : ""}`}><b className="block whitespace-nowrap text-xl font-extrabold sm:text-2xl">{v}</b><span className="whitespace-nowrap text-xs text-slate-500">{l}</span></div>
          ))}
        </div>
      </div>

      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="tarjeta">
          <CalendarioMes mes={p.mes} anterior={() => ir(sumarMeses(p.mes, -1))} siguiente={() => ir(sumarMeses(p.mes, 1))}
            extra={<>
              {mesDe(p.hoy) !== p.mes && <button type="button" className="btn-sec" onClick={() => ir(mesDe(p.hoy))}>Hoy</button>}
              <button type="button" className="btn-coral ml-auto" onClick={() => setModal({ tipo: "nueva", fecha: dia < p.hoy ? p.hoy : dia })}>+ Nueva reserva</button>
            </>}
            celda={(f) => {
              const rs = delDia(f);
              const lleno = rs.length >= cupos;
              const cerrado = !p.diasAbiertos.includes(diaSemana(f));
              return (
                <button type="button" onClick={() => setDia(f)} aria-pressed={f === dia}
                  className={`flex h-16 w-full flex-col overflow-hidden rounded-lg border-2 p-1 text-left leading-tight sm:h-24 ${f === dia ? "border-marca-oscuro" : f === p.hoy ? "border-marca" : "border-slate-200"} ${rs.length ? (lleno ? "bg-rosa text-rosa-texto" : "bg-emerald-100") : cerrado || f < p.hoy ? "bg-slate-50 opacity-60" : "bg-white"}`}>
                  <b className="text-sm">{Number(f.slice(8))}</b>
                  {rs.slice(0, 2).map((r) => {
                    const s = p.servicios.find((y) => y.id === r.servicioId);
                    return <span key={r.id} className="mt-0.5 hidden truncate rounded px-1 text-[11px] font-bold sm:block" style={{ background: `color-mix(in srgb, ${colorServicio(s?.color ?? 0)} 30%, transparent)` }}>{r.cliente}</span>;
                  })}
                  {rs.length > 2 && <span className="hidden text-[11px] sm:block">+{rs.length - 2} más</span>}
                  {rs.length > 0 && <span className="mt-auto flex gap-0.5 sm:hidden">{rs.map((r) => <span key={r.id} className="h-2 w-2 rounded-full" style={{ background: colorServicio(p.servicios.find((y) => y.id === r.servicioId)?.color ?? 0) }} />)}</span>}
                </button>
              );
            }} />
          <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500">
            <span className="flex items-center gap-1.5"><span className="h-3 w-3 rounded-sm bg-emerald-100" />Con reservas y cupo libre</span>
            <span className="flex items-center gap-1.5"><span className="h-3 w-3 rounded-sm bg-rosa" />Fecha llena</span>
          </div>
        </div>

        <section className="tarjeta">
          <h2 className="text-lg font-extrabold">{fechaLarga(dia)}</h2>
          <p className="mb-3 text-sm text-slate-500">{!p.diasAbiertos.includes(diaSemana(dia)) ? "Día cerrado según tu horario" : `${delDia(dia).length} de ${cupos} ${cupos === 1 ? "cupo ocupado" : "cupos ocupados"}`}</p>
          {lista.length ? (
            <ul className="mb-3 space-y-2">
              {lista.map((r) => (
                <li key={r.id}>
                  <button type="button" onClick={() => setModal({ tipo: "ver", id: r.id })} className="w-full rounded-lg border-2 border-slate-200 bg-white px-3 py-2 text-left hover:border-slate-300"
                    style={{ borderLeft: `5px solid ${colorServicio(p.servicios.find((y) => y.id === r.servicioId)?.color ?? 0)}` }}>
                    <span className="flex items-center justify-between gap-2"><b className={`truncate ${r.estado === "CANCELADA" ? "line-through opacity-60" : ""}`}>{r.cliente}</b><span className={`chip ${COLOR_ESTADO[r.estado]}`}>{ESTADOS[r.estado]}</span></span>
                    <span className="block truncate text-sm text-slate-500">{r.servicioNombre} · {r.recursoNombre}{r.origen === "WEB" ? " · web" : ""}</span>
                  </button>
                </li>
              ))}
            </ul>
          ) : <p className="mb-3 rounded-lg bg-slate-50 p-3 text-sm">No hay reservas esta fecha.</p>}
          {dia >= p.hoy && delDia(dia).length < cupos && <button type="button" className="btn" onClick={() => setModal({ tipo: "nueva", fecha: dia })}>Reservar esta fecha</button>}
        </section>
      </div>
      <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500">
        {p.servicios.map((s) => <span key={s.id} className="flex items-center gap-1.5"><span className="h-3 w-3 rounded-sm" style={{ background: colorServicio(s.color) }} />{s.nombre}</span>)}
      </div>

      {modal?.tipo === "nueva" && (
        <Modal titulo="Nueva reserva" onCerrar={cerrar}>
          <FormReserva porDia servicios={p.servicios} recursos={p.recursos} moneda={p.moneda} etiquetaRecurso={p.etiquetas.recurso} etiquetaCliente={p.etiquetas.cliente} hoy={p.hoy}
            inicial={{ fecha: modal.fecha }} onListo={listo} />
        </Modal>
      )}
      {modal?.tipo === "mover" && sel && (
        <Modal titulo={`Cambiar fecha de ${sel.cliente}`} onCerrar={cerrar}>
          <FormReserva porDia servicios={p.servicios} recursos={p.recursos} moneda={p.moneda} etiquetaRecurso={p.etiquetas.recurso} etiquetaCliente={p.etiquetas.cliente} hoy={p.hoy}
            inicial={{ fecha: sel.fecha < p.hoy ? p.hoy : sel.fecha }} reserva={sel} onListo={listo} />
        </Modal>
      )}
      {modal?.tipo === "ver" && sel && <Detalle r={sel} p={datosDetalle} onCerrar={cerrar} onMover={() => setModal({ tipo: "mover", id: sel.id })} />}
    </div>
  );
}
