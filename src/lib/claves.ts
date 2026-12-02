import { randomInt } from "node:crypto";

const LETRAS = "abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ";
const NUMEROS = "23456789";

/** Clave temporal fácil de leer (sin 0/O, 1/l/I): 10 caracteres con letras y números. */
export function claveTemporal(): string {
  const todos = LETRAS + NUMEROS;
  const c = [LETRAS[randomInt(LETRAS.length)], NUMEROS[randomInt(NUMEROS.length)]];
  while (c.length < 10) c.push(todos[randomInt(todos.length)]);
  for (let i = c.length - 1; i > 0; i--) { const j = randomInt(i + 1); [c[i], c[j]] = [c[j], c[i]]; }
  return c.join("");
}

/** Regla para las contraseñas que crea cada persona. Devuelve el error o null. */
export function validarClave(clave: string): string | null {
  if (clave.length < 8) return "La contraseña debe tener al menos 8 caracteres";
  if (!/[A-Za-zÀ-ÿ]/.test(clave) || !/\d/.test(clave)) return "La contraseña debe tener letras y números";
  return null;
}
