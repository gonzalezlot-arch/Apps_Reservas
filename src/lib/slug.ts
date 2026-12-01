import { db } from "./db";
import { aSlug } from "./agenda";

/** Devuelve un slug que ningún otro comercio use: "mi-barberia", "mi-barberia-2"... */
export async function slugLibre(base: string, excluirId?: number) {
  const b = aSlug(base);
  for (let i = 0; i < 50; i++) {
    const s = i ? `${b}-${i + 1}` : b;
    const otro = await db.comercio.findUnique({ where: { slug: s }, select: { id: true } });
    if (!otro || otro.id === excluirId) return s;
  }
  return `${b}-${Date.now().toString(36)}`;
}
