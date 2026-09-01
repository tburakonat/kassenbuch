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

## Projektstruktur

```
.
├── docker-compose.yml       # Produktions-Setup (VPS): frontend, backend, db
├── docker-compose.dev.yml   # Nur Postgres, für lokale Entwicklung ohne Docker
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

Startet Frontend, Backend und Datenbank komplett containerisiert:

```bash
cp .env.example .env   # echte Secrets eintragen
docker compose up --build -d
```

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
- `VITE_API_URL` — Backend-URL, die das Frontend für API-Requests nutzt.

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

- Reverse Proxy / HTTPS / Domain-Konfiguration auf dem Server
- E-Mail-Versand, Passwort-Reset-Flow per E-Mail
- Automatischer Ablauf von Benutzerrechten (Rollenwechsel erfolgt manuell durch einen Admin)
