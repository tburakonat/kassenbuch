FROM node:22-alpine AS builder
WORKDIR /app
RUN npm install -g npm@11

COPY package*.json ./
RUN npm ci

COPY . .
RUN npx prisma generate
RUN npm run build

FROM node:22-alpine AS runtime
# Verknüpft das ghcr.io-Package mit dem Repository.
LABEL org.opencontainers.image.source=https://github.com/tburakonat/kassenbuch
WORKDIR /app
ENV NODE_ENV=production
RUN npm install -g npm@11

COPY package*.json ./
RUN npm ci --omit=dev

COPY --from=builder /app/dist ./dist
COPY --from=builder /app/src/generated ./src/generated
COPY prisma ./prisma
COPY prisma.config.ts ./
COPY docker-entrypoint.sh ./
RUN chmod +x docker-entrypoint.sh

EXPOSE 3000
ENTRYPOINT ["./docker-entrypoint.sh"]
