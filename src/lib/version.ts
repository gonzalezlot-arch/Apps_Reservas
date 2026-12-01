// La versión la calcula GitHub al compilar la imagen (ver .github/workflows/imagen.yml):
// 1.N, donde N es el número de cambios (PR) desplegados en main.
export const VERSION = process.env.NEXT_PUBLIC_APP_VERSION || "dev";
export const COMMIT = (process.env.NEXT_PUBLIC_APP_COMMIT || "").slice(0, 7);
export const FECHA_VERSION = process.env.NEXT_PUBLIC_APP_FECHA || "";

/** Texto corto para mostrar en la app, p. ej. "Versión 1.13 · 26 nov 2026" */
export function textoVersion() {
  const fecha = FECHA_VERSION
    ? new Date(FECHA_VERSION).toLocaleDateString("es-CO", { day: "numeric", month: "short", year: "numeric", timeZone: "America/Bogota" })
    : "";
  return [`Versión ${VERSION}`, fecha].filter(Boolean).join(" · ");
}
