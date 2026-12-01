// Crea el superadministrador (dueño de la plataforma) si todavía no existe ninguno.
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const db = new PrismaClient();
const username = (process.env.ADMIN_USER || "admin").toLowerCase();
const password = process.env.ADMIN_PASSWORD;
const name = process.env.ADMIN_NAME || "Administrador";
const email = process.env.ADMIN_EMAIL?.toLowerCase() || null;

try {
  const existe = await db.user.count({ where: { rol: "SUPERADMIN" } });
  if (existe) {
    console.log("Ya existe el superadministrador; no se crea otro.");
  } else if (!password || password.length < 8) {
    console.error("Defina ADMIN_PASSWORD (mínimo 8 caracteres) para crear el superadministrador.");
    process.exitCode = 1;
  } else {
    await db.user.create({ data: { username, email, name, rol: "SUPERADMIN", passwordHash: await bcrypt.hash(password, 12) } });
    console.log(`Superadministrador "${username}" creado.`);
  }
} finally {
  await db.$disconnect();
}
