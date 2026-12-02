// Datos legales de W Reserve (Ley 1581 de 2012 y Decreto 1377 de 2013, compilado en el Decreto 1074 de 2015).
// Los valores entre corchetes son pendientes: hay que reemplazarlos por los datos reales antes de publicar.
// Al cambiar el texto de la política o de los términos, sube la versión: las nuevas aceptaciones quedan con ella.

export const EMPRESA = {
  marca: "W Reserve",
  razonSocial: "[Razón social de GL Tech Solutions]",
  nit: "[NIT]",
  domicilio: "[Ciudad y dirección]",
  correo: "[correo para datos personales, p. ej. datospersonales@gltechsolutions.com]",
  telefono: "[Teléfono de contacto]",
  web: "wreserve.gltechsolutions.com",
};

/** Versión de la Política de tratamiento de datos personales que acepta quien reserva. */
export const VERSION_POLITICA = "2026-12-02";
/** Versión de los Términos y condiciones para comercios (incluye el contrato de transmisión de datos). */
export const VERSION_TERMINOS = "2026-12-02";

/** Plazos legales en días hábiles (art. 14 y 15 de la Ley 1581 de 2012). */
export const PLAZO_CONSULTA = 10;
export const PLAZO_RECLAMO = 15;

export const TIPOS_SOLICITUD = {
  CONSULTA: { nombre: "Consultar qué datos míos tienen", plazo: PLAZO_CONSULTA },
  ACTUALIZAR: { nombre: "Actualizar o corregir mis datos", plazo: PLAZO_RECLAMO },
  SUPRIMIR: { nombre: "Borrar mis datos", plazo: PLAZO_RECLAMO },
  REVOCAR: { nombre: "Revocar la autorización", plazo: PLAZO_RECLAMO },
  RECLAMO: { nombre: "Otro reclamo", plazo: PLAZO_RECLAMO },
} as const;
export type TipoSolicitud = keyof typeof TIPOS_SOLICITUD;

/**
 * Suma días hábiles (lunes a viernes) a una fecha AAAA-MM-DD. No descuenta festivos, así que
 * la fecha que da es igual o anterior al vencimiento real: sirve como plazo seguro.
 */
export function sumarDiasHabiles(fecha: string, dias: number): string {
  const d = new Date(fecha + "T00:00:00Z");
  let n = 0;
  while (n < dias) {
    d.setUTCDate(d.getUTCDate() + 1);
    const w = d.getUTCDay();
    if (w !== 0 && w !== 6) n++;
  }
  return d.toISOString().slice(0, 10);
}

/** Solo los dígitos de un teléfono, sin el indicativo 57 de Colombia cuando viene incluido. */
export function digitosTelefono(t: string): string {
  const d = t.replace(/\D/g, "");
  return d.length === 12 && d.startsWith("57") ? d.slice(2) : d;
}

/** "2 de diciembre de 2026" a partir de AAAA-MM-DD. */
export function fechaVersion(fecha: string): string {
  return new Date(fecha + "T12:00:00Z").toLocaleDateString("es-CO", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
}
