#!/bin/sh
set -e
echo "Aplicando migraciones de la base de datos…"
node /opt/prisma-cli/node_modules/prisma/build/index.js migrate deploy --schema prisma/schema.prisma
echo "Verificando usuario administrador…"
node prisma/seed.mjs || true
exec node server.js
