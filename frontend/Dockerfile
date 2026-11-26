FROM node:22-alpine AS builder
WORKDIR /app
RUN npm install -g npm@11

ARG VITE_API_URL
ENV VITE_API_URL=${VITE_API_URL}

COPY package*.json ./
RUN npm ci

COPY . .
RUN npm run build

FROM nginx:1.27-alpine AS runtime
# Verknüpft das ghcr.io-Package mit dem Repository.
LABEL org.opencontainers.image.source=https://github.com/tburakonat/kassenbuch
COPY --from=builder /app/dist /usr/share/nginx/html
COPY nginx.conf /etc/nginx/conf.d/default.conf

EXPOSE 80
