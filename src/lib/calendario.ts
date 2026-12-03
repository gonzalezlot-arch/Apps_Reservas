// Evento de calendario de una reserva: archivo .ics (iPhone, Outlook, Gmail) y link de Google Calendar.
// Las reservas están en hora de Bogotá (UTC-5, sin horario de verano), así que se pasan a UTC sumando 5 horas.
const DESFASE_MIN = 5 * 60;

// todoElDia: reservas del modo por fecha, que se agendan como evento de día completo.
export type EventoReserva = { codigo: string; fecha: string; inicio: number; duracion: number; titulo: string; descripcion: string; lugar?: string | null; url: string; todoElDia?: boolean };

/** "2026-12-01" → "20261201"; con `mas` suma días (el fin de un evento de día completo es el día siguiente). */
const fechaIcs = (fecha: string, mas = 0) => {
  const d = new Date(fecha + "T00:00:00Z");
  d.setUTCDate(d.getUTCDate() + mas);
  return d.toISOString().slice(0, 10).replace(/-/g, "");
};

/** "2026-12-01" + minutos locales → "20261201T150000Z" */
export function aUtc(fecha: string, minutos: number) {
  const [a, m, d] = fecha.split("-").map(Number);
  const t = new Date(Date.UTC(a, m - 1, d, 0, minutos + DESFASE_MIN));
  return t.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
}

const escIcs = (s: string) => s.replace(/\\/g, "\\\\").replace(/;/g, "\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");

// Líneas de máximo 75 octetos (RFC 5545), continuadas con un espacio.
function plegar(linea: string) {
  const bytes = Buffer.from(linea, "utf8");
  if (bytes.length <= 75) return linea;
  const partes: string[] = [];
  let actual = "";
  for (const ch of linea) {
    if (Buffer.byteLength(actual + ch, "utf8") > (partes.length ? 74 : 75)) { partes.push(actual); actual = ""; }
    actual += ch;
  }
  partes.push(actual);
  return partes.join("\r\n ");
}

export function icsReserva(e: EventoReserva, cancelada = false) {
  const lineas = [
    "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//W Reserve//ES", "CALSCALE:GREGORIAN", "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    `UID:${e.codigo}@wreserve`,
    `DTSTAMP:${new Date().toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "")}`,
    ...(e.todoElDia
      ? [`DTSTART;VALUE=DATE:${fechaIcs(e.fecha)}`, `DTEND;VALUE=DATE:${fechaIcs(e.fecha, 1)}`]
      : [`DTSTART:${aUtc(e.fecha, e.inicio)}`, `DTEND:${aUtc(e.fecha, e.inicio + e.duracion)}`]),
    `SUMMARY:${escIcs(e.titulo)}`,
    `DESCRIPTION:${escIcs(`${e.descripcion}\n\nVer o cancelar: ${e.url}`)}`,
    ...(e.lugar ? [`LOCATION:${escIcs(e.lugar)}`] : []),
    `URL:${e.url}`,
    `STATUS:${cancelada ? "CANCELLED" : "CONFIRMED"}`,
    "BEGIN:VALARM", "ACTION:DISPLAY", "DESCRIPTION:Recordatorio de tu reserva", e.todoElDia ? "TRIGGER:-PT12H" : "TRIGGER:-PT1H", "END:VALARM",
    "END:VEVENT", "END:VCALENDAR",
  ];
  return lineas.map(plegar).join("\r\n") + "\r\n";
}

export function linkGoogleCalendar(e: EventoReserva) {
  const q = new URLSearchParams({
    action: "TEMPLATE",
    text: e.titulo,
    dates: e.todoElDia ? `${fechaIcs(e.fecha)}/${fechaIcs(e.fecha, 1)}` : `${aUtc(e.fecha, e.inicio)}/${aUtc(e.fecha, e.inicio + e.duracion)}`,
    details: `${e.descripcion}\n\nVer o cancelar: ${e.url}`,
    ctz: "America/Bogota",
    ...(e.lugar ? { location: e.lugar } : {}),
  });
  return `https://calendar.google.com/calendar/render?${q}`;
}

/** Datos del evento a partir de una reserva y su comercio. */
export function eventoDe(r: { codigo: string; fecha: string; inicio: number; duracion: number; servicioNombre: string; recursoNombre: string }, c: { nombre: string; slug: string; direccion: string | null; telefono?: string | null; modo?: string }, base: string): EventoReserva {
  return {
    todoElDia: c.modo === "dia",
    codigo: r.codigo, fecha: r.fecha, inicio: r.inicio, duracion: r.duracion,
    titulo: `${r.servicioNombre} · ${c.nombre}`,
    descripcion: `Reserva en ${c.nombre}\nServicio: ${r.servicioNombre}\nCon: ${r.recursoNombre}${c.telefono ? `\nTeléfono: ${c.telefono}` : ""}`,
    lugar: c.direccion, url: `${base}/r/${c.slug}/reserva/${r.codigo}`,
  };
}
