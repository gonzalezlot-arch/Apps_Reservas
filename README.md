# W Reserve · Agenda de reservas multicomercio

App web de reservas para cualquier tipo de comercio: barberías, peluquerías, estéticas, odontología,
consultorios médicos, canchas de fútbol y otros. Funciona en el computador y en el celular
(se puede instalar en la pantalla de inicio desde el navegador).

Es la app hermana de W Finance: usa la misma infraestructura (mismo servidor EC2, MySQL, Nginx y actualización automática),
pero con **base de datos, usuario de MySQL, puerto y subdominio propios**.

## Cómo funciona

| Quién | Qué hace |
|---|---|
| **Superadministrador** (dueño de la plataforma) | Da de alta cada comercio con el nombre y el correo de su administrador. La app le envía al administrador una clave temporal. Puede suspender o reactivar un comercio, agregar administradores y reenviar claves. No ve los datos de los clientes de los comercios. |
| **Administrador del comercio** | Al primer ingreso crea su contraseña y completa un asistente de 4 pasos: **tipo de comercio, nombre, horarios de atención y datos de contacto**. Al terminar recibe su **link de reservas** (`/r/nombre-del-comercio`) para compartir por WhatsApp o Instagram. Luego maneja su agenda, sus reservas, servicios, profesionales o canchas. Solo ve su propio comercio. |
| **Clientes** | Abren el link del comercio, sin crear cuenta: eligen servicio, profesional o cancha (opcional), día y hora libre, y dejan nombre y celular. Reciben un link propio para ver o cancelar su reserva (y un correo si dejaron el suyo). No ven otros comercios ni datos de otras reservas. |

### Módulos del comercio

| Módulo | Qué incluye |
|---|---|
| **Agenda** | Día por día con una columna por profesional, consultorio o cancha. Tocar un espacio libre crea una reserva ahí. Muestra reservas del día, ingreso estimado, próximo turno y la semana con cantidad de reservas. |
| **Reservas** | Próximas, pasadas, canceladas y las hechas desde el link, con buscador. |
| **Estados** | Confirmada, Atendida, No vino, Cancelada. Se puede reprogramar y enviar recordatorio por WhatsApp. |
| **Mi comercio** | Link de reservas (copiar, enviar por WhatsApp, cambiar la parte final), datos y contacto, horarios por día, intervalo entre turnos, días de anticipación, moneda, servicios (duración, precio, color) y profesionales o canchas con los servicios que hace cada uno. |

### Reglas

- No se pueden cruzar dos reservas del mismo profesional o cancha. La comprobación se hace dentro de una transacción
  que bloquea los recursos, así que dos clientes no pueden tomar el mismo horario al mismo tiempo.
- Solo se ofrece reservar dentro del horario de atención, desde la hora actual y hasta los días de anticipación configurados.
- En la página pública: máximo 8 reservas cada 15 minutos por conexión y 3 reservas activas por celular en un mismo comercio.

## Tecnología

Next.js 15 (React 19) + MySQL 8 con Prisma. Inicio de sesión propio (usuario y contraseña, cifrada con bcrypt).
Se empaqueta en una imagen Docker que GitHub compila automáticamente (`ghcr.io/gonzalezlot-arch/apps_reservas`).

## Instalación en el servidor (el mismo EC2 de W Finance)

La app corre en `127.0.0.1:3030` (W Finance usa el 3020) y Nginx la publica con HTTPS en
`wreserve.gltechsolutions.com` (cambie el subdominio si quiere otro, también en `APP_URL`).

1. **DNS:** cree un registro `A` para `wreserve.gltechsolutions.com` (o el nombre que elija) con la IP del servidor.
2. **Unir el PR a `main`:** GitHub compila la imagen. Como el repositorio es privado, el servidor necesita haber hecho
   `docker login ghcr.io -u gonzalezlot-arch` con un token que tenga `read:packages` (si ya lo hizo para W Finance, sirve el mismo).
3. **Instalar** (un solo bloque; pide su correo, una contraseña para el superadministrador y, si no la encuentra en W Finance, la clave del correo):
   ```bash
   sudo mkdir -p /opt/reservas && cd /opt/reservas
   sudo docker pull ghcr.io/gonzalezlot-arch/apps_reservas:latest
   sudo docker run --rm --entrypoint tar ghcr.io/gonzalezlot-arch/apps_reservas:latest -C /app -c deploy docker-compose.yml | sudo tar -x
   sudo sh deploy/instalar-servidor.sh wreserve.gltechsolutions.com
   ```
   El instalador crea la base `reservas` con su propio usuario y una clave aleatoria, escribe el `.env` (permiso 600),
   arranca la app, configura Nginx y HTTPS con Certbot e instala la actualización automática. Se puede volver a ejecutar sin problema.

### Desde GitHub, sin PC (recomendado)

La acción **Servidor** (`.github/workflows/servidor.yml`) entra al servidor por SSH y ejecuta `deploy/servidor/orden.sh`
(por defecto: instala o revisa la instalación y muestra el estado). Se dispara al cambiar ese archivo en la rama `servidor`
o a mano desde la pestaña **Actions**. El resultado queda en la rama `registro-servidor` (`ultimo.log`).

Necesita tres secretos del repositorio (Settings → Secrets and variables → Actions):
`SSH_SERVIDOR` (contenido completo de la llave privada `aurum_aws_ed25519`), `ADMIN_EMAIL` y `ADMIN_PASSWORD`
(estos dos solo se usan la primera vez, para crear el superadministrador).

Pasos a mano equivalentes: `deploy/crear-base-de-datos.sql`, `.env.example` → `.env`, `docker compose up -d`,
`deploy/nginx-reservas.conf` + `certbot --nginx -d <dominio>` y `sudo sh deploy/auto/instalar.sh`.

**Actualizar a mano:** `cd /opt/reservas && docker compose pull && docker compose up -d`.

**Respaldo:** `sudo mysqldump --single-transaction reservas > reservas_$(date +%F).sql`.

## Actualización automática

Igual que en W Finance: un temporizador revisa cada 3 minutos si GitHub publicó una imagen nueva (solo ocurre al unir un PR a `main`).
Si la hay: respalda la base en `/opt/reservas/respaldos` (guarda los 10 últimos), reinicia la app, espera a que quede sana y borra la imagen anterior.

- Instalar una vez: `sudo sh deploy/auto/instalar.sh` (copiando antes la carpeta `deploy/auto` al servidor).
- Ver lo que hizo: `journalctl -t reservas --since today`
- Pausar: `sudo systemctl stop reservas-actualizar.timer` · Reanudar: `sudo systemctl start reservas-actualizar.timer`

## Desarrollo local

```bash
npm install
cp .env.example .env          # apunte DATABASE_URL a un MySQL 8 local
npx prisma migrate deploy && npm run db:seed
npm run dev                   # http://localhost:3000
npm test                      # pruebas del cálculo de horarios
```
