"use client";
import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { horariosPublicos, reservarPublico } from "@/app/acciones-publico";
import { aHora, DIAS_CORTOS, dinero, duracionTexto, fechaLarga, sumarDias, diaSemana } from "@/lib/fechas";
import { colorServicio } from "@/lib/rubros";

type S = { id: number; nombre: string; duracion: number; precio: number; color: number };
type R = { id: number; nombre: string; servicios: number[] };

export function ReservaPublica(p: { slug: string; moneda: string; hoy: string; diasMaximo: number; diasAbiertos: number[]; servicios: S[]; recursos: R[]; etiquetaRecurso: string }) {
  const router = useRouter();
  const [servicioId, setServicioId] = useState<number | null>(null);
  const [recursoId, setRecursoId] = useState<number>(0);
  const [fecha, setFecha] = useState(p.hoy);
  const [inicio, setInicio] = useState<number | null>(null);
  const [libres, setLibres] = useState<number[] | null>(null);
  const [error, setError] = useState("");
  const [pendiente, iniciar] = useTransition();
  const s = p.servicios.find((x) => x.id === servicioId);
  const recs = s ? p.recursos.filter((r) => !r.servicios.length || r.servicios.includes(s.id)) : [];
  const dias = Array.from({ length: Math.min(p.diasMaximo, 60) + 1 }, (_, i) => sumarDias(p.hoy, i));

  useEffect(() => {
    if (!servicioId) return;
    let vivo = true;
    setLibres(null);
    horariosPublicos(p.slug, servicioId, recursoId || null, fecha).then((l) => vivo && setLibres(l));
    return () => { vivo = false; };
  }, [p.slug, servicioId, recursoId, fecha]);

  function enviar(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setError("");
    iniciar(async () => {
      const r = await reservarPublico(p.slug, {
        servicioId: servicioId!, recursoId: recursoId || null, fecha, inicio: inicio!,
        cliente: String(f.get("cliente")), telefono: String(f.get("telefono")), email: String(f.get("email") ?? ""), nota: String(f.get("nota") ?? ""), web: String(f.get("web") ?? ""),
      });
      if (r.codigo) router.push(`/r/${p.slug}/reserva/${r.codigo}?nueva=1`);
      else {
        setError(r.error ?? "No se pudo reservar");
        setInicio(null);
        horariosPublicos(p.slug, servicioId!, recursoId || null, fecha).then(setLibres);
      }
    });
  }

  let paso = 1;
  return (
    <div className="space-y-6">
      <section>
        <h2 className="mb-2 text-lg font-extrabold">{paso++}. Elige el servicio</h2>
        <div className="grid gap-2 sm:grid-cols-2">
          {p.servicios.map((x) => (
            <button key={x.id} type="button" onClick={() => { setServicioId(x.id); setInicio(null); }} aria-pressed={x.id === servicioId}
              className={`min-h-16 rounded-xl border-2 bg-white px-4 py-3 text-left ${x.id === servicioId ? "border-marca-oscuro" : "border-slate-200 hover:border-slate-300"}`}
              style={{ borderLeft: `6px solid ${colorServicio(x.color)}`, background: x.id === servicioId ? `color-mix(in srgb, ${colorServicio(x.color)} 14%, var(--color-white))` : undefined }}>
              <b className="block">{x.nombre}</b>
              <span className="text-sm text-slate-500">{duracionTexto(x.duracion)}{x.precio ? ` · ${dinero(x.precio, p.moneda)}` : ""}</span>
            </button>
          ))}
        </div>
      </section>

      {s && recs.length > 1 && (
        <section>
          <h2 className="mb-2 text-lg font-extrabold">{paso++}. ¿Con quién?</h2>
          <div className="flex flex-wrap gap-2">
            {[{ id: 0, nombre: "Cualquiera disponible" }, ...recs].map((r) => (
              <button key={r.id} type="button" onClick={() => { setRecursoId(r.id); setInicio(null); }} aria-pressed={recursoId === r.id}
                className={`min-h-11 rounded-full border-2 px-4 text-sm font-bold ${recursoId === r.id ? "border-marca-oscuro bg-marca-oscuro text-white dark:text-[#04140D]" : "border-slate-200 bg-white"}`}>{r.nombre}</button>
            ))}
          </div>
        </section>
      )}

      {s && (
        <section>
          <h2 className="mb-2 text-lg font-extrabold">{paso++}. Elige día y hora</h2>
          <div className="-mx-1 flex gap-1.5 overflow-x-auto px-1 pb-2">
            {dias.map((d) => {
              const abierto = p.diasAbiertos.includes(diaSemana(d));
              return (
                <button key={d} type="button" disabled={!abierto} onClick={() => { setFecha(d); setInicio(null); }} aria-pressed={d === fecha}
                  className={`w-16 shrink-0 rounded-xl border-2 py-1.5 text-center leading-tight disabled:opacity-40 ${d === fecha ? "border-marca-oscuro bg-marca-oscuro text-white dark:text-[#04140D]" : "border-slate-200 bg-white"}`}>
                  <span className="block text-xs opacity-75">{d === p.hoy ? "Hoy" : DIAS_CORTOS[diaSemana(d)]}</span>
                  <b className="block text-lg">{Number(d.slice(8))}</b>
                  <span className="block text-[11px] opacity-75">{abierto ? "" : "cerrado"}</span>
                </button>
              );
            })}
          </div>
          <p className="mb-2 mt-1 text-sm font-bold">{fechaLarga(fecha)}</p>
          {libres === null ? <p className="text-sm text-slate-500">Buscando horarios…</p>
            : libres.length ? (
              <div className="grid grid-cols-[repeat(auto-fill,minmax(4.75rem,1fr))] gap-1.5">
                {libres.map((m) => (
                  <button key={m} type="button" onClick={() => setInicio(m)} aria-pressed={inicio === m}
                    className={`min-h-11 rounded-lg border-2 font-bold tabular-nums ${inicio === m ? "border-marca-oscuro bg-marca-oscuro text-white dark:text-[#04140D]" : "border-slate-200 bg-white hover:border-slate-300"}`}>{aHora(m)}</button>
                ))}
              </div>
            ) : <p className="rounded-lg bg-white p-3 text-sm">No quedan horarios libres este día. Prueba otro.</p>}
        </section>
      )}

      {s && inicio !== null && (
        <section>
          <h2 className="mb-2 text-lg font-extrabold">{paso++}. Tus datos</h2>
          <form onSubmit={enviar} className="tarjeta space-y-3">
            <p className="rounded-lg bg-slate-50 p-3 text-sm"><b>{s.nombre}</b> · {fechaLarga(fecha)}, {aHora(inicio)}{s.precio ? ` · ${dinero(s.precio, p.moneda)}` : ""}</p>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="etiqueta">Nombre y apellido<input name="cliente" autoComplete="name" className="campo" required minLength={3} /></label>
              <label className="etiqueta">Celular<input name="telefono" inputMode="tel" autoComplete="tel" className="campo" required /></label>
            </div>
            <label className="etiqueta">Correo (opcional, para recibir la confirmación)<input name="email" type="email" autoComplete="email" className="campo" /></label>
            <label className="etiqueta">Comentario (opcional)<input name="nota" maxLength={300} className="campo" /></label>
            {/* Campo trampa: las personas no lo ven; los robots lo llenan */}
            <input name="web" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden="true" />
            {error && <p className="text-sm font-medium text-red-600">{error}</p>}
            <button className="btn w-full sm:w-auto" disabled={pendiente}>{pendiente ? "Reservando…" : "Confirmar reserva"}</button>
          </form>
        </section>
      )}
    </div>
  );
}
