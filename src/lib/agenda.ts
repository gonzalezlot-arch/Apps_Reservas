// Cálculo de horarios libres. Funciones puras (sin base de datos) para poder probarlas.

export type Bloque = { recursoId: number; inicio: number; duracion: number };
export type HorarioDia = { abierto: boolean; desde: number; hasta: number };

export function seCruzan(aInicio: number, aDur: number, bInicio: number, bDur: number) {
  return aInicio < bInicio + bDur && bInicio < aInicio + aDur;
}

export function recursoLibre(recursoId: number, inicio: number, duracion: number, ocupados: Bloque[]) {
  return !ocupados.some((o) => o.recursoId === recursoId && seCruzan(inicio, duracion, o.inicio, o.duracion));
}

/**
 * Horarios de inicio disponibles para un servicio en un día.
 * - recursos: los que pueden hacer el servicio (ya filtrados).
 * - minimo: minuto desde el cual se puede reservar (si es hoy, la hora actual); -1 si no hay mínimo.
 * Devuelve, por cada hora, los recursos libres en el orden recibido.
 */
export function horariosLibres(p: {
  horario: HorarioDia;
  intervalo: number;
  duracion: number;
  recursos: number[];
  ocupados: Bloque[];
  minimo?: number;
}): { inicio: number; libres: number[] }[] {
  const { horario, intervalo, duracion, recursos, ocupados } = p;
  if (!horario.abierto || duracion <= 0 || intervalo <= 0 || !recursos.length) return [];
  const out: { inicio: number; libres: number[] }[] = [];
  for (let m = horario.desde; m + duracion <= horario.hasta; m += intervalo) {
    if (p.minimo !== undefined && p.minimo >= 0 && m < p.minimo) continue;
    const libres = recursos.filter((r) => recursoLibre(r, m, duracion, ocupados));
    if (libres.length) out.push({ inicio: m, libres });
  }
  return out;
}

/** Recursos que hacen un servicio: los que no tienen servicios asignados hacen todos. */
export function recursosDelServicio<T extends { id: number; servicios: { servicioId: number }[] }>(recursos: T[], servicioId: number): T[] {
  return recursos.filter((r) => !r.servicios.length || r.servicios.some((s) => s.servicioId === servicioId));
}

/** Convierte un nombre en la parte final del link: "Barbería El Parche" → "barberia-el-parche". */
export function aSlug(nombre: string) {
  return nombre
    .normalize("NFD").replace(/[̀-ͯ]/g, "")
    .toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60) || "comercio";
}

/** Solo dígitos, con 57 (Colombia) adelante si es un celular de 10 dígitos. */
export function numeroWhatsApp(tel: string | null | undefined) {
  const d = String(tel ?? "").replace(/\D/g, "");
  if (d.length === 10 && d.startsWith("3")) return "57" + d;
  return d.length >= 8 ? d : null;
}
