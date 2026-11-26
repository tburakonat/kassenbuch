FROM node:22-alpine AS builder
WORKDIR /app
RUN npm install -g npm@11

COPY package*.json ./
RUN npm ci

COPY . .
RUN npx prisma generate
RUN npm run build

# Nur Produktions-Abhängigkeiten. npm 11 braucht es für die Installation
# (allowScripts für argon2), zur Laufzeit nicht. Der npm-Cache wird geleert,
# sonst landen ~200 MB davon im Image.
FROM node:22-alpine AS prod-deps
WORKDIR /app
RUN npm install -g npm@11

COPY package*.json ./
RUN npm ci --omit=dev && npm cache clean --force

FROM node:22-alpine AS runtime
# Verknüpft das ghcr.io-Package mit dem Repository.
LABEL org.opencontainers.image.source=https://github.com/tburakonat/kassenbuch
WORKDIR /app
ENV NODE_ENV=production

COPY package*.json ./
COPY --from=prod-deps /app/node_modules ./node_modules
COPY --from=builder /app/dist ./dist
COPY --from=builder /app/src/generated ./src/generated
COPY prisma ./prisma
COPY prisma.config.ts ./
COPY docker-entrypoint.sh ./
RUN chmod +x docker-entrypoint.sh

EXPOSE 3000
ENTRYPOINT ["./docker-entrypoint.sh"]
