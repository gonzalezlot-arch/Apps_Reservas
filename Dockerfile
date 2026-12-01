# ---------- Dependencias ----------
FROM node:22-bookworm-slim AS deps
RUN apt-get update && apt-get install -y --no-install-recommends openssl && rm -rf /var/lib/apt/lists/*
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci

# ---------- Compilación ----------
FROM deps AS build
# Versión visible en la app (la calcula GitHub Actions)
ARG APP_VERSION=dev
ARG APP_COMMIT=
ARG APP_FECHA=
ENV NEXT_PUBLIC_APP_VERSION=$APP_VERSION NEXT_PUBLIC_APP_COMMIT=$APP_COMMIT NEXT_PUBLIC_APP_FECHA=$APP_FECHA
COPY . .
RUN npm run build

# ---------- CLI de Prisma para migraciones ----------
FROM deps AS cli
WORKDIR /cli
RUN npm init -y >/dev/null && npm install prisma@6.19.3 --omit=dev --no-audit --no-fund

# ---------- Imagen final ----------
FROM node:22-bookworm-slim AS app
RUN apt-get update && apt-get install -y --no-install-recommends openssl && rm -rf /var/lib/apt/lists/*
WORKDIR /app
ENV NODE_ENV=production PORT=3000 HOSTNAME=0.0.0.0 TZ=America/Bogota NEXT_TELEMETRY_DISABLED=1
COPY --from=build /app/.next/standalone ./
COPY --from=build /app/.next/static ./.next/static
COPY --from=build /app/public ./public
COPY --from=build /app/prisma ./prisma
COPY --from=build /app/node_modules/bcryptjs ./node_modules/bcryptjs
# Prisma CLI para aplicar migraciones al arrancar
COPY --from=cli /cli/node_modules /opt/prisma-cli/node_modules
COPY docker-entrypoint.sh ./
# Archivos de instalación del servidor (se extraen de la imagen; ver README)
COPY deploy ./deploy
COPY docker-compose.yml ./
RUN chmod +x docker-entrypoint.sh && chown -R node:node /app /opt/prisma-cli
USER node
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=30s CMD node -e "fetch('http://127.0.0.1:'+(process.env.PORT||3000)+'/api/salud').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
ENTRYPOINT ["./docker-entrypoint.sh"]
