import { FormClave } from "@/components/FormClave";
import { requerirSesion } from "@/lib/auth";
import { db } from "@/lib/db";

export const metadata = { title: "Mi cuenta" };

export default async function Cuenta() {
  const s = await requerirSesion();
  const u = await db.user.findUniqueOrThrow({ where: { id: s.userId }, select: { email: true, name: true } });
  return (
    <div className="mx-auto max-w-md space-y-4">
      <h1 className="text-3xl font-extrabold tracking-tight">Mi cuenta</h1>
      <section className="tarjeta"><p className="font-bold">{u.name}</p><p className="text-sm text-slate-500">{u.email}</p></section>
      <section className="tarjeta">
        <h2 className="mb-3 font-bold">Cambiar contraseña</h2>
        <FormClave />
      </section>
    </div>
  );
}
