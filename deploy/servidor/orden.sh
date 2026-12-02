# Primera instalación de W Reserve (2026-12-01, intento 2)
# Orden que GitHub ejecuta en el servidor (como root) cada vez que este archivo cambia en la rama "servidor"
# o al lanzar a mano la acción "Servidor". Ver .github/workflows/servidor.yml.
# Cambie este archivo para mandar otra orden (actualizar, revisar logs, respaldar...).
set -eu
IMG=ghcr.io/gonzalezlot-arch/apps_reservas:latest
mkdir -p /opt/reservas && cd /opt/reservas

echo "== Servidor: $(hostname) · $(date '+%F %T %Z')"
free -m | head -2
df -h / | tail -1

echo "== Traer la versión publicada (los archivos de instalación ya los copió GitHub)"
docker pull -q "$IMG"

echo "== Instalar o revisar la instalación"
sh deploy/instalar-servidor.sh wreserve.gltechsolutions.com </dev/null

echo "== Estado"
docker compose ps
curl -s http://127.0.0.1:3030/api/salud; echo
systemctl is-active reservas-actualizar.timer || true
