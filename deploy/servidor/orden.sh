# Revisar que el servidor tomó la versión nueva (2026-12-02, asistente por etapas)
set -eu
cd /opt/reservas
for i in $(seq 1 40); do
  v=$(curl -s http://127.0.0.1:3030/api/salud || true)
  case "$v" in *60e476a*) break;; esac
  sleep 15
done
echo "== Versión en el servidor: $v"
journalctl -t reservas --since "-20 min" --no-pager | tail -6
