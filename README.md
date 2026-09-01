# Kassenbuch – Finanzverwaltung Frauenabteilung

Webanwendung zur Verwaltung von Einnahmen und Ausgaben (Spenden,
Mitgliedsbeiträge, Veranstaltungen, Ausgaben usw.) der Frauenabteilung
einer Moschee, inklusive Benutzerverwaltung mit Rollen und CSV-Export.

## Tech-Stack

| Bereich    | Technologie                                             |
|------------|-----------------------------------------------------------|
| Frontend   | React + TypeScript (Vite), Tailwind CSS, react-router     |
| Backend    | NestJS (TypeScript)                                        |
| Datenbank  | PostgreSQL                                                  |
| ORM        | Prisma (Migrationen via Prisma Migrate)                    |
| Auth       | JWT in httpOnly-Cookie (`@nestjs/passport` + `passport-jwt`)|
| Passwort-Hashing | argon2                                                |
| i18n       | i18next (Deutsch/Türkisch)                                  |

## Features

- **Login/Logout** über httpOnly-Cookie, keine öffentliche Registrierung —
  User werden ausschließlich von einem Admin angelegt.
- **Rollen** `ADMIN` / `EDITOR` / `VIEWER`:
  - `ADMIN` verwaltet User (anlegen, bearbeiten, deaktivieren, Passwort zurücksetzen).
  - `EDITOR` darf zusätzlich Einnahmen/Ausgaben anlegen und löschen.
  - `VIEWER` darf nur lesen und CSV-Berichte exportieren.
- **Einnahmen/Ausgaben-Dashboard** mit Filtern (Monat/Art), Summen und CSV-Export.
- **Profilseite**: eigenen Namen bearbeiten, eigenes Passwort ändern.
- **Admin-Passwort-Reset**: generiert ein zufälliges Temporär-Passwort für einen User.

## Architektur: same-origin API

Frontend und Backend laufen immer **same-origin**, es gibt keine separate
API-Domain und kein CORS-Setup nötig:

- Backend registriert alle Routen unter einem globalen `/api`-Prefix
  (`app.setGlobalPrefix('api')` in `backend/src/main.ts`).
- Lokal proxied Vite `/api/*`-Requests zum Backend (`frontend/vite.config.ts`).
- In Produktion proxied der nginx im Frontend-Container `/api/*` intern
  zum Backend-Container (`frontend/nginx.conf`) — das Backend hat dort
  gar keinen eigenen öffentlichen Port.

`VITE_API_URL` ist deshalb normalerweise leer/ungesetzt und wird nur für
einen Split-Deployment mit einer eigenen Backend-Domain gebraucht.

## Projektstruktur

```
.
├── docker-compose.yml       # Produktions-Setup (VPS): frontend, backend, db
├── docker-compose.dev.yml   # Nur Postgres, für lokale Entwicklung ohne Docker
├── Caddyfile                # Site-Datei für den zentralen VPS-Caddy (siehe unten)
├── backend/                 # NestJS API (Prisma, Auth, Users, Transactions)
└── frontend/                # React SPA (Vite, Tailwind, i18next)
```

## Lokale Entwicklung (empfohlen)

Im Alltag laufen Backend und Frontend direkt auf dem Host mit Hot-Reload;
nur Postgres läuft in Docker.

```bash
# 1. Datenbank starten
docker compose -f docker-compose.dev.yml up -d

# 2. Backend
cd backend
cp .env.example .env   # Werte anpassen
npm install
npx prisma migrate dev
npx prisma db seed
npm run start:dev       # http://localhost:3000

# 3. Frontend (in einem zweiten Terminal)
cd frontend
cp .env.example .env
npm install
npm run dev              # http://localhost:5173
```

## Produktions-/VPS-Setup (Docker)

Startet Frontend, Backend und Datenbank containerisiert. Nur das Frontend
bindet einen Port an `127.0.0.1` des Hosts (`FRONTEND_PORT`, Default
`8082`) — das Backend hat gar keinen Host-Port (nur über den Frontend-nginx
erreichbar, siehe oben). Öffentlich erreichbar wird der Port erst über den
zentralen, VPS-weiten Caddy-Service (systemd, nicht Teil dieses
Compose-Stacks; ein Server kann so mehrere Projekte gleichzeitig auf Port
80/443 hosten).

1. **DNS**: Ein A-Record auf die Server-IP zeigen lassen, z. B.
   `kassenbuch.example.com`.
2. **`.env` im Repo-Root anlegen** und `FRONTEND_URL` auf die echte Domain
   setzen (siehe `.env.example`), plus echte Secrets. Falls `FRONTEND_PORT`
   schon von einem anderen Projekt auf dem VPS belegt ist, hier einen
   anderen Port wählen (und unten in der `Caddyfile` entsprechend
   anpassen):
   ```bash
   cp .env.example .env   # Domain + Secrets eintragen
   ```
3. **Starten**:
   ```bash
   docker compose up --build -d
   ```
4. **Caddy-Site-Datei einbinden** (auf dem VPS, im zentralen Caddy-Setup
   unter `/etc/caddy/sites/`, siehe dessen `/etc/caddy/Caddyfile`):
   ```bash
   sudo cp Caddyfile /etc/caddy/sites/kassenbuch.caddy
   caddy validate --config /etc/caddy/Caddyfile
   sudo systemctl reload caddy
   ```

Caddy holt beim Reload automatisch ein gültiges Let's-Encrypt-Zertifikat.

Beim Start des Backend-Containers laufen automatisch
`prisma migrate deploy` und das Seed-Skript (`backend/docker-entrypoint.sh`),
bevor der Server hochfährt. Daten liegen in einem benannten Volume
(`pgdata`) und überleben `docker compose down`.

## Umgebungsvariablen

Es gibt drei `.env`-Dateien mit unterschiedlichem Einsatzzweck:

| Datei              | Gelesen von                | Wann aktiv                                |
|--------------------|-----------------------------|--------------------------------------------|
| `backend/.env`     | NestJS (`ConfigModule`)     | `npm run start:dev` lokal im Backend-Ordner |
| `frontend/.env`    | Vite                        | `npm run dev` / `npm run build` lokal im Frontend-Ordner |
| `.env` (Repo-Root) | `docker compose`            | `docker compose up` (voller Stack/VPS)      |

Jeweils mit `.env.example` im gleichen Verzeichnis als Vorlage. Echte
Secrets gehören **nur** in `.env` (git-ignored), niemals in `.env.example`
oder ins Repo.

Wichtige Variablen:

- `DATABASE_URL` — Connection-String zu Postgres (lokal: `localhost`, im
  Docker-Netzwerk: Hostname `db`).
- `JWT_SECRET` / `JWT_EXPIRES_IN` — Signierung der Login-Session.
- `SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD` / `SEED_ADMIN_FIRST_NAME` /
  `SEED_ADMIN_LAST_NAME` — Zugangsdaten für den initialen Admin-Account,
  der beim Seed angelegt/aktualisiert wird.
- `VITE_API_URL` — normalerweise leer (same-origin, siehe oben), nur für
  Split-Deployments mit eigener Backend-Domain gesetzt.

Sinnvolle zufällige Secrets erzeugen, z. B.:

```bash
openssl rand -hex 32          # für JWT_SECRET, POSTGRES_PASSWORD
openssl rand -base64 12       # für ein Passwort, das man mündlich weitergibt
```

## Nützliche Befehle

| Befehl (im jeweiligen Ordner) | Zweck |
|---|---|
| `npm run start:dev` (backend) | Backend mit Hot-Reload starten |
| `npm run dev` (frontend) | Frontend-Dev-Server starten |
| `npx prisma migrate dev` (backend) | Neue Migration erzeugen/anwenden (lokal) |
| `npx prisma migrate deploy` (backend) | Migrationen anwenden (Produktiv) |
| `npx prisma db seed` (backend) | Seed-Admin anlegen/aktualisieren |
| `npm run lint` (backend/frontend) | Linter (oxlint) |
| `npm run test` (backend) | Tests (vitest) |

## Notfall: alle Passwörter vergessen

1. In `backend/.env` (bzw. Root-`.env` für Docker) ein neues
   `SEED_ADMIN_PASSWORD` setzen.
2. Seed erneut ausführen — überschreibt das Passwort des bestehenden
   Admin-Accounts (Match über `SEED_ADMIN_EMAIL`):
   - lokal: `npx prisma db seed` im `backend/`-Ordner
   - Docker: Backend-Container neu starten (führt den Seed automatisch
     aus) oder `docker compose exec backend npx prisma db seed`
3. Mit dem neuen Passwort als Admin einloggen und über die
   Benutzerverwaltung allen anderen Usern das Passwort zurücksetzen.

## Nicht Teil des aktuellen Stands

- E-Mail-Versand, Passwort-Reset-Flow per E-Mail
- Automatischer Ablauf von Benutzerrechten (Rollenwechsel erfolgt manuell durch einen Admin)
