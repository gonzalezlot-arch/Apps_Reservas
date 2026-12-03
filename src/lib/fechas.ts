// Fechas locales del comercio (Bogotá) como texto "AAAA-MM-DD" y horas como minutos desde medianoche.
export const ZONA = "America/Bogota";

export const DIAS = ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"];
export const DIAS_CORTOS = ["Dom", "Lun", "Mar", "Mié", "Jue", "Vie", "Sáb"];
const MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];

export const esFecha = (s: unknown): s is string => typeof s === "string" && /^\d{4}-\d{2}-\d{2}$/.test(s) && !isNaN(Date.parse(s + "T00:00:00Z"));

/** Fecha y minuto actuales en Bogotá. */
export function ahora(d = new Date()): { fecha: string; minuto: number } {
  const p = Object.fromEntries(
    new Intl.DateTimeFormat("en-CA", { timeZone: ZONA, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" })
      .formatToParts(d).map((x) => [x.type, x.value]),
  );
  return { fecha: `${p.year}-${p.month}-${p.day}`, minuto: Number(p.hour) * 60 + Number(p.minute) };
}

export const hoy = () => ahora().fecha;

export function sumarDias(fecha: string, n: number): string {
  const d = new Date(fecha + "T00:00:00Z");
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

export const diaSemana = (fecha: string) => new Date(fecha + "T00:00:00Z").getUTCDay();

export function diasEntre(desde: string, hasta: string) {
  return Math.round((Date.parse(hasta + "T00:00:00Z") - Date.parse(desde + "T00:00:00Z")) / 86_400_000);
}

/** "Martes 1 de diciembre" */
export function fechaLarga(fecha: string) {
  const d = new Date(fecha + "T00:00:00Z");
  const dia = DIAS[d.getUTCDay()];
  return `${dia[0].toUpperCase()}${dia.slice(1)} ${d.getUTCDate()} de ${MESES[d.getUTCMonth()]}`;
}

export const aMinutos = (h: string) => {
  const [a, b] = h.split(":").map(Number);
  return a * 60 + (b || 0);
};
export const aHora = (m: number) => `${String(Math.floor(m / 60) % 24).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
export const esHora = (s: unknown): s is string => typeof s === "string" && /^([01]\d|2[0-3]):[0-5]\d$|^24:00$/.test(s);

export const duracionTexto = (m: number) => (m < 60 ? `${m} min` : `${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60} min` : ""}`);

export const dinero = (v: number, moneda = "$") => `${moneda} ${Math.round(v).toLocaleString("es-CO")}`;

// ---------- Meses (calendario del modo por fecha) ----------
const MESES_TITULO = MESES.map((m) => m[0].toUpperCase() + m.slice(1));
/** "2026-12-03" → "2026-12" */
export const mesDe = (fecha: string) => fecha.slice(0, 7);
/** "2026-12" + 1 → "2027-01" */
export function sumarMeses(mes: string, n: number) {
  const [a, m] = mes.split("-").map(Number);
  const d = new Date(Date.UTC(a, m - 1 + n, 1));
  return d.toISOString().slice(0, 7);
}
/** Todas las fechas "AAAA-MM-DD" del mes. */
export function diasDelMes(mes: string) {
  const [a, m] = mes.split("-").map(Number);
  const n = new Date(Date.UTC(a, m, 0)).getUTCDate();
  return Array.from({ length: n }, (_, i) => `${mes}-${String(i + 1).padStart(2, "0")}`);
}
/** "2026-12" → "Diciembre 2026" */
export const nombreMes = (mes: string) => `${MESES_TITULO[Number(mes.slice(5, 7)) - 1]} ${mes.slice(0, 4)}`;
export const esMes = (s: unknown): s is string => typeof s === "string" && /^\d{4}-(0[1-9]|1[0-2])$/.test(s);
