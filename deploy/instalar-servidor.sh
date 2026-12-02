#!/bin/sh
# Instalación de W Reserve en el servidor (el mismo EC2 de W Finance). Ejecutar desde /opt/reservas:
#   sudo sh deploy/instalar-servidor.sh wreserve.gltechsolutions.com
# Se puede volver a ejecutar sin problema: lo que ya está hecho no se repite.
set -eu
DOMINIO="${1:-wreserve.gltechsolutions.com}"
DIR=/opt/reservas
IMG=ghcr.io/gonzalezlot-arch/apps_reservas:latest
[ "$(id -u)" = 0 ] || { echo "Ejecute con sudo"; exit 1; }
cd "$DIR"
paso() { printf '\n== %s\n' "$1"; }

paso "1/6 Base de datos MySQL (base y usuario propios, separados de W Finance)"
if [ -f .env ] && grep -q '^DATABASE_URL=mysql://reservas:' .env; then
  echo "Ya existe .env con la base configurada."
else
  CLAVE_DB=$(openssl rand -hex 24)
  mysql <<SQL
CREATE DATABASE IF NOT EXISTS reservas CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;
CREATE USER IF NOT EXISTS 'reservas'@'localhost' IDENTIFIED BY '$CLAVE_DB';
CREATE USER IF NOT EXISTS 'reservas'@'127.0.0.1' IDENTIFIED BY '$CLAVE_DB';
ALTER USER 'reservas'@'localhost' IDENTIFIED BY '$CLAVE_DB';
ALTER USER 'reservas'@'127.0.0.1' IDENTIFIED BY '$CLAVE_DB';
GRANT ALL PRIVILEGES ON reservas.* TO 'reservas'@'localhost';
GRANT ALL PRIVILEGES ON reservas.* TO 'reservas'@'127.0.0.1';
FLUSH PRIVILEGES;
SQL

  paso "2/6 Configuración (.env)"
  # Si vienen en variables (instalación desde GitHub), no se pregunta nada.
  ADMIN_EMAIL="${ADMIN_EMAIL:-}"; ADMIN_PASSWORD="${ADMIN_PASSWORD:-}"
  [ -n "$ADMIN_EMAIL" ] || { [ -t 0 ] || { echo "Falta ADMIN_EMAIL"; exit 1; }; printf 'Correo del superadministrador (el suyo): '; read -r ADMIN_EMAIL; }
  while [ ${#ADMIN_PASSWORD} -lt 8 ]; do
    [ -t 0 ] || { echo "Falta ADMIN_PASSWORD (mínimo 8 caracteres)"; exit 1; }
    printf 'Contraseña del superadministrador (mínimo 8, no se muestra): '; stty -echo; read -r ADMIN_PASSWORD; stty echo; echo
    [ ${#ADMIN_PASSWORD} -ge 8 ] || echo "Muy corta."
  done
  # El correo de salida es el mismo de W Finance: si existe su .env, se reutiliza la clave SMTP.
  SMTP_PASS=$(grep -s '^SMTP_PASS=' /opt/wfinance/.env | cut -d= -f2- || true)
  if [ -z "$SMTP_PASS" ] && [ -t 0 ]; then printf 'Clave del correo notificaciones@gltechsolutions.com (no se muestra): '; stty -echo; read -r SMTP_PASS; stty echo; echo; fi
  # Entre comillas simples para que Docker no interprete símbolos como $ en la contraseña.
  case "$ADMIN_PASSWORD" in *\'*) echo "La contraseña no puede tener comillas simples"; exit 1;; esac
  umask 077
  cat > .env <<ENV
DATABASE_URL=mysql://reservas:$CLAVE_DB@127.0.0.1:3306/reservas
SESSION_SECRET=$(openssl rand -hex 32)
ADMIN_USER=admin
ADMIN_NAME=Lot
ADMIN_EMAIL=$ADMIN_EMAIL
ADMIN_PASSWORD='$ADMIN_PASSWORD'
APP_URL=https://$DOMINIO
SMTP_HOST=mail.gltechsolutions.com
SMTP_PORT=465
SMTP_USER=notificaciones@gltechsolutions.com
SMTP_PASS=$SMTP_PASS
SMTP_FROM="W Reserve <notificaciones@gltechsolutions.com>"
ENV
  chmod 600 .env
  echo ".env creado (permiso 600). Puede entrar con el usuario 'admin' o con su correo."
fi

paso "3/6 Arrancar la app (puerto 3030)"
docker compose pull -q
docker compose up -d
for i in $(seq 1 30); do
  sleep 3
  if curl -fsS http://127.0.0.1:3030/api/salud >/dev/null 2>&1; then echo "App sana: $(curl -s http://127.0.0.1:3030/api/salud)"; break; fi
  [ "$i" = 30 ] && { echo "La app no respondió. Revise: docker compose logs --tail 50"; exit 1; }
done

paso "4/6 Nginx para $DOMINIO"
SITIO=/etc/nginx/sites-available/$DOMINIO
sed "s/wreserve.gltechsolutions.com/$DOMINIO/g" deploy/nginx-reservas.conf > "$SITIO"
ln -sf "$SITIO" /etc/nginx/sites-enabled/
nginx -t && systemctl reload nginx

paso "5/6 HTTPS con Certbot (el DNS de $DOMINIO ya debe apuntar a este servidor)"
if certbot certificates 2>/dev/null | grep -q "Domains: .*$DOMINIO"; then echo "Ya tiene certificado."
else certbot --nginx -d "$DOMINIO" --redirect --non-interactive --agree-tos --register-unsafely-without-email || echo "Certbot falló: revise el DNS y vuelva a ejecutar este script."
fi

paso "6/6 Actualización automática (cada 3 minutos revisa si GitHub publicó una versión nueva)"
sh deploy/auto/instalar.sh

printf '\nListo: https://%s  (entre con su correo y la contraseña que escribió)\n' "$DOMINIO"
