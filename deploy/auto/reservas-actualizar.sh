#!/bin/sh
# Actualización automática de Reservas (la ejecuta un temporizador de systemd cada 3 minutos).
# Si GitHub publicó una imagen nueva (solo pasa al unir un PR a main): respalda la base,
# reinicia la app con la imagen nueva, espera a que quede sana y borra la imagen anterior.
set -eu
IMG=ghcr.io/gonzalezlot-arch/apps_reservas:latest
DIR=/opt/reservas
RESP=$DIR/respaldos
cd "$DIR"

# Se compara con la imagen del contenedor que está corriendo (no con la descargada):
# así, si un intento anterior falló a mitad de camino, se vuelve a intentar.
antes=$(docker inspect -f '{{.Image}}' reservas-app-1 2>/dev/null || echo ninguna)
docker pull -q "$IMG" >/dev/null
despues=$(docker image inspect -f '{{.Id}}' "$IMG")
[ "$antes" = "$despues" ] && exit 0

logger -t reservas "Imagen nueva ${despues}: respaldando y actualizando"
mkdir -p "$RESP" && chmod 700 "$RESP"
f="$RESP/antes_$(date -u +%Y-%m-%d_%H%M).sql"
mysqldump --single-transaction --no-tablespaces reservas > "$f"
chmod 600 "$f"
# Conserva solo los 10 respaldos más recientes
ls -1t "$RESP"/*.sql | tail -n +11 | xargs -r rm -f

docker compose up -d
estado=desconocido
for i in $(seq 1 30); do
  sleep 5
  estado=$(docker inspect -f '{{.State.Health.Status}}' reservas-app-1 2>/dev/null || echo desconocido)
  [ "$estado" = healthy ] && break
done
logger -t reservas "Actualizado; estado de la app: $estado"
# Solo se borra la imagen anterior si la nueva quedó sana (si no, queda para volver atrás)
if [ "$estado" = healthy ] && [ "$antes" != ninguna ]; then
  docker image rm "$antes" >/dev/null 2>&1 || true
fi
