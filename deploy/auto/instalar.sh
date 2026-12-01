#!/bin/sh
# Instala la actualización automática en el servidor. Ejecutar una vez:  sudo sh deploy/auto/instalar.sh
set -eu
cd "$(dirname "$0")"
install -o root -g root -m 755 reservas-actualizar.sh /usr/local/bin/reservas-actualizar
install -o root -g root -m 644 reservas-actualizar.service reservas-actualizar.timer /etc/systemd/system/
systemctl daemon-reload
systemctl enable --now reservas-actualizar.timer
systemctl list-timers reservas-actualizar.timer --no-pager
