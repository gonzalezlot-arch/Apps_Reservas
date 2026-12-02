# Revisar y corregir el ingreso del superadministrador (2026-12-02)
set -eu
cd /opt/reservas
echo "== Registro de arranque de la app (migraciones y usuario)"
docker compose logs --no-log-prefix app 2>&1 | grep -iE "migra|usuario|superadmin|admin_password|error" | head -20 || true

echo "== Largo de la contraseña: secreto=${#ADMIN_PASSWORD}, en .env=$(grep '^ADMIN_PASSWORD=' .env | cut -d= -f2- | tr -d '\n' | wc -c)"

echo "== Revisar y, si no coincide, fijar la contraseña del superadministrador con el secreto de GitHub"
docker compose exec -T -e ADMIN_EMAIL="$ADMIN_EMAIL" -e ADMIN_PASSWORD="$ADMIN_PASSWORD" app node --input-type=module -e '
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
const db = new PrismaClient();
const email = process.env.ADMIN_EMAIL.trim().toLowerCase();
const clave = process.env.ADMIN_PASSWORD;
console.log("Usuarios:", await db.user.count());
let u = await db.user.findFirst({ where: { rol: "SUPERADMIN" } });
if (!u) {
  u = await db.user.create({ data: { username: "admin", email, name: "Lot", rol: "SUPERADMIN", passwordHash: await bcrypt.hash(clave, 12) } });
  console.log("No existía: superadministrador creado.");
} else {
  console.log("Superadministrador: usuario", u.username, "· correo coincide con el secreto:", u.email === email, "· activo:", u.activo);
  const ok = await bcrypt.compare(clave, u.passwordHash);
  console.log("Contraseña coincide con el secreto:", ok);
  if (!ok || u.email !== email || !u.activo) {
    await db.user.update({ where: { id: u.id }, data: { email, activo: true, passwordHash: await bcrypt.hash(clave, 12) } });
    console.log("Corregido: correo y contraseña quedaron iguales a los secretos de GitHub.");
  }
}
await db.$disconnect();
'
echo "== Reiniciar la app (borra bloqueos por intentos fallidos)"
docker compose restart app
for i in $(seq 1 20); do sleep 3; curl -fsS http://127.0.0.1:3030/api/salud && break; done; echo
