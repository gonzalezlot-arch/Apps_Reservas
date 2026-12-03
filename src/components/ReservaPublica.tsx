"use client";
import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { fechasLibresPublicas, horariosPublicos, reservarPublico } from "@/app/acciones-publico";
import { aHora, DIAS_CORTOS, dinero, duracionTexto, fechaLarga, sumarDias, diaSemana, mesDe, sumarMeses, diasDelMes } from "@/lib/fechas";
import { colorServicio } from "@/lib/rubros";
import { CalendarioMes } from "@/components/CalendarioMes";

type S = { id: number; nombre: string; duracion: number; precio: number; color: number; detalles: string | null };
type R = { id: number; nombre: string; servicios: number[] };

export function ReservaPublica(p: { slug: string; modo: "hora" | "dia"; moneda: string; hoy: string; diasMaximo: number; diasAbiertos: number[]; servicios: S[]; recursos: R[]; etiquetaRecurso: string }) {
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
  const porDia = p.modo === "dia";
  // Modo por fecha: mes que se ve en el calendario y fechas libres de ese mes (fecha → hora de inicio)
  const limite = sumarDias(p.hoy, p.diasMaximo);
  const [mes, setMes] = useState(mesDe(p.hoy));
  const [fechasLibres, setFechasLibres] = useState<Map<string, number> | null>(null);
  const [recarga, setRecarga] = useState(0);

  useEffect(() => {
    if (!servicioId || !porDia) return;
    let vivo = true;
    setFechasLibres(null);
    const ds = diasDelMes(mes);
    fechasLibresPublicas(p.slug, servicioId, recursoId || null, ds[0], ds[ds.length - 1]).then((l) => vivo && setFechasLibres(new Map(l.map((x) => [x.fecha, x.inicio]))));
    return () => { vivo = false; };
  }, [p.slug, porDia, servicioId, recursoId, mes, recarga]);

  useEffect(() => {
    if (!servicioId || porDia) return;
    let vivo = true;
    setLibres(null);
    horariosPublicos(p.slug, servicioId, recursoId || null, fecha).then((l) => vivo && setLibres(l));
    return () => { vivo = false; };
  }, [p.slug, porDia, servicioId, recursoId, fecha]);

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
        if (porDia) setRecarga((n) => n + 1);
        else horariosPublicos(p.slug, servicioId!, recursoId || null, fecha).then(setLibres);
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
              {x.detalles && <span className="mt-1 block whitespace-pre-line text-sm text-slate-600">{x.detalles}</span>}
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
                className={`min-h-11 rounded-full border-2 px-4 text-sm font-bold ${recursoId === r.id ? "border-marca-oscuro bg-marca-oscuro text-white dark:text-bosque" : "border-slate-200 bg-white"}`}>{r.nombre}</button>
            ))}
          </div>
        </section>
      )}

      {s && porDia && (
        <section>
          <h2 className="mb-2 text-lg font-extrabold">{paso++}. Elige la fecha</h2>
          <div className="tarjeta">
            <CalendarioMes mes={mes}
              anterior={mes > mesDe(p.hoy) ? () => setMes(sumarMeses(mes, -1)) : undefined}
              siguiente={sumarMeses(mes, 1) <= mesDe(limite) ? () => setMes(sumarMeses(mes, 1)) : undefined}
              celda={(d) => {
                const fuera = d < p.hoy || d > limite || !p.diasAbiertos.includes(diaSemana(d));
                const libre = fechasLibres?.has(d);
                const ocupado = !fuera && fechasLibres !== null && !libre && d !== p.hoy;
                const elegido = d === fecha && inicio !== null;
                return (
                  <button type="button" disabled={!libre} aria-pressed={elegido} onClick={() => { setFecha(d); setInicio(fechasLibres!.get(d)!); }}
                    title={libre ? "Libre" : ocupado ? "Ocupado" : "No disponible"}
                    className={`flex h-12 w-full flex-col items-center justify-center rounded-lg border-2 text-center leading-none sm:h-14 ${elegido ? "border-marca-oscuro bg-marca-oscuro text-white dark:text-bosque"
                      : libre ? "border-esmeralda bg-emerald-100 font-bold hover:bg-emerald-200"
                      : ocupado ? "border-transparent bg-rosa text-rosa-texto" : "border-transparent text-slate-400 opacity-60"}`}>
                    <b className={`text-base ${ocupado ? "line-through" : ""}`}>{Number(d.slice(8))}</b>
                    <span className="mt-0.5 hidden text-[10px] sm:block">{libre ? "libre" : ocupado ? "ocupado" : ""}</span>
                  </button>
                );
              }} />
            <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500">
              <span className="flex items-center gap-1.5"><span className="h-3 w-3 rounded-sm border-2 border-esmeralda bg-emerald-100" />Libre</span>
              <span className="flex items-center gap-1.5"><span className="h-3 w-3 rounded-sm bg-rosa" />Ocupado</span>
              <span>{fechasLibres === null ? "Buscando fechas…" : fechasLibres.size ? "" : "No quedan fechas libres este mes. Prueba el siguiente."}</span>
            </div>
          </div>
        </section>
      )}

      {s && !porDia && (
        <section>
          <h2 className="mb-2 text-lg font-extrabold">{paso++}. Elige día y hora</h2>
          <div className="-mx-1 flex gap-1.5 overflow-x-auto px-1 pb-2">
            {dias.map((d) => {
              const abierto = p.diasAbiertos.includes(diaSemana(d));
              return (
                <button key={d} type="button" disabled={!abierto} onClick={() => { setFecha(d); setInicio(null); }} aria-pressed={d === fecha}
                  className={`w-16 shrink-0 rounded-xl border-2 py-1.5 text-center leading-tight disabled:opacity-40 ${d === fecha ? "border-marca-oscuro bg-marca-oscuro text-white dark:text-bosque" : "border-slate-200 bg-white"}`}>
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
                    className={`min-h-11 rounded-lg border-2 font-bold tabular-nums ${inicio === m ? "border-marca-oscuro bg-marca-oscuro text-white dark:text-bosque" : "border-slate-200 bg-white hover:border-slate-300"}`}>{aHora(m)}</button>
                ))}
              </div>
            ) : <p className="rounded-lg bg-white p-3 text-sm">No quedan horarios libres este día. Prueba otro.</p>}
        </section>
      )}

      {s && inicio !== null && (
        <section>
          <h2 className="mb-2 text-lg font-extrabold">{paso++}. Tus datos</h2>
          <form onSubmit={enviar} className="tarjeta space-y-3">
            <p className="rounded-lg bg-slate-50 p-3 text-sm"><b>{s.nombre}</b> · {fechaLarga(fecha)}{porDia ? "" : `, ${aHora(inicio)}`}{s.precio ? ` · ${dinero(s.precio, p.moneda)}` : ""}</p>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="etiqueta">Nombre y apellido<input name="cliente" autoComplete="name" className="campo" required minLength={3} /></label>
              <label className="etiqueta">Celular<input name="telefono" inputMode="tel" autoComplete="tel" className="campo" required /></label>
            </div>
            <label className="etiqueta">Correo (opcional, para recibir la confirmación)<input name="email" type="email" autoComplete="email" className="campo" /></label>
            <label className="etiqueta">Comentario (opcional)<input name="nota" maxLength={300} className="campo" /></label>
            {/* Campo trampa: las personas no lo ven; los robots lo llenan */}
            <input name="web" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden="true" />
            {error && <p className="text-sm font-medium text-red-600">{error}</p>}
            <button className="btn-coral w-full sm:w-auto" disabled={pendiente}>{pendiente ? "Reservando…" : "Confirmar reserva"}</button>
          </form>
        </section>
      )}
    </div>
  );
}
