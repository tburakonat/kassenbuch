# Projekt: Finanzverwaltung Frauenabteilung

## Kontext

Diese Anwendung wird später die Einnahmen und Ausgaben der Frauenabteilung
einer Moschee verwalten (Spenden, Mitgliedsbeiträge, Veranstaltungen,
Ausgaben usw.) und CSV-Berichte erzeugen können. Die fachlichen Features
sind für diesen Task **nicht relevant** — es geht ausschließlich darum,
ein solides, produktionsnahes Grundgerüst aufzusetzen: Frontend, Backend,
Datenbank und Benutzer-Login, komplett containerisiert und startbar per
`docker compose up`.

Baue in diesem Schritt **keine** Buchhaltungs-Features (keine Kategorien,
keine Einträge, keine Berichte). Baue nur das technische Fundament, auf
dem diese Features in einem späteren Schritt aufgesetzt werden.

## Ziel dieses Tasks (Definition of Done)

- [ ] `docker compose up --build` startet Frontend, Backend und Datenbank
      fehlerfrei mit einem einzigen Befehl.
- [ ] Ohne Login ist keine geschützte Seite/Route erreichbar (Redirect
      zum Login).
- [ ] Es gibt mindestens einen Benutzer in der Datenbank (per Seed-Skript
      angelegt), mit dem man sich über das Frontend einloggen kann.
- [ ] Nach erfolgreichem Login ist eine einfache, geschützte Beispielseite
      erreichbar (z. B. "Eingeloggt als {name}").
- [ ] Daten in der Datenbank bleiben nach `docker compose down` und
      erneutem `up` erhalten (benanntes Volume, kein Datenverlust).
- [ ] Datenbankschema wird über Migrationen verwaltet, nicht über
      Auto-Sync/Auto-Create im Code.
- [ ] Passwörter werden ausschließlich gehasht gespeichert (nie
      Klartext).
- [ ] `.env.example` liegt im Repo, echte Secrets liegen nur in `.env`
      (git-ignored).
- [ ] Tailwind CSS ist im Frontend eingerichtet und wird auf Login-/
      Dashboard-Seite sichtbar angewendet (kein unstyled HTML).

## Technologieentscheidungen

Falls nicht anders gewünscht, bitte folgenden Stack verwenden — das sind
sinnvolle Defaults für dieses Projekt, aber änderbar, falls du (der
Nutzer) etwas anderes bevorzugst:

| Bereich    | Wahl                                   | Begründung |
|------------|-----------------------------------------|------------|
| Frontend   | React + TypeScript (Vite)               | Gleicher Stack wie andere eigene Projekte |
| Styling    | Tailwind CSS                            | Utility-first, keine separate CSS-Architektur nötig |
| Backend    | NestJS (TypeScript)                     | Strukturierter Node-Stack mit Modulen/Guards, passt gut zu einem TS-Frontend |
| Datenbank  | PostgreSQL                              | Mehrbenutzerfähig mit echten gleichzeitigen Schreibzugriffen — SQLite reicht dafür nicht |
| ORM        | Prisma                                  | Guter NestJS-Support, typsichere Queries, eingebautes Migrationssystem (Prisma Migrate) |
| Auth       | JWT in httpOnly-Cookie (via `@nestjs/passport` + `passport-jwt`) | Kein Token im localStorage (XSS-sicherer) |
| Passwort-Hashing | argon2 (npm-Paket `argon2`)        | Aktueller Standard, sicherer als bcrypt bei langen Passwörtern |
| Reverse Proxy | (noch nicht Teil dieses Tasks)        | HTTPS/Domain-Terminierung kommt später auf dem eigenen Server dazu |

## Geplante Projektstruktur

```
.
├── docker-compose.yml
├── .env.example
├── backend/
│   ├── Dockerfile
│   ├── package.json
│   ├── tsconfig.json
│   ├── nest-cli.json
│   ├── prisma/
│   │   ├── schema.prisma
│   │   ├── seed.ts
│   │   └── migrations/
│   └── src/
│       ├── main.ts
│       ├── app.module.ts
│       ├── prisma/
│       │   ├── prisma.module.ts
│       │   └── prisma.service.ts
│       ├── users/
│       │   ├── users.module.ts
│       │   ├── users.service.ts
│       │   └── dto/
│       └── auth/
│           ├── auth.module.ts
│           ├── auth.controller.ts
│           ├── auth.service.ts
│           ├── jwt.strategy.ts
│           └── jwt-auth.guard.ts
└── frontend/
    ├── Dockerfile
    ├── package.json
    ├── vite.config.ts
    ├── tailwind.config.ts
    ├── postcss.config.js
    └── src/
        ├── main.tsx
        ├── App.tsx
        ├── index.css
        ├── api/
        │   └── client.ts
        ├── pages/
        │   ├── Login.tsx
        │   └── Dashboard.tsx
        └── auth/
            └── AuthContext.tsx
```

## Backend-Anforderungen

- **Modelle (Prisma-Schema):** mindestens `User` (id, email, passwordHash,
  name, createdAt). Weitere fachliche Tabellen kommen erst in einem
  späteren Task dazu — hier nicht vorgreifen.
- **Endpunkte:**
  - `POST /auth/login` — prüft Zugangsdaten, setzt JWT als httpOnly-Cookie
  - `POST /auth/logout` — löscht das Cookie
  - `GET /auth/me` — gibt den eingeloggten Benutzer zurück (401 via
    `JwtAuthGuard`, wenn nicht eingeloggt)
  - `GET /health` — einfacher Health-Check ohne Auth, für Docker-Healthchecks
  - `POST /auth/register` — öffentliche Selbstregistrierung. Legt ein Konto
    mit Rolle `VIEWER` an, das sich **nicht** anmelden kann, bis ein Admin es
    über `POST /users/:id/approve` freischaltet. Die Gruppe bleibt damit
    geschlossen — die Kontrolle ist die Freischaltung, nicht ein fehlender
    Registrierungs-Endpunkt. Der Admin legt selbst keine Konten an.
- **Migrationen:** Prisma Migrate von Anfang an einrichten
  (`prisma migrate dev` lokal, `prisma migrate deploy` beim
  Container-Start), erste Migration erzeugt die `User`-Tabelle. Kein
  `prisma db push` im Produktivpfad, das umgeht die Migrationshistorie.
- **Seed-Skript:** `prisma/seed.ts`, legt beim ersten Start (oder manuell
  über `npx prisma db seed`) einen Beispiel-Admin-User an, Zugangsdaten
  über Umgebungsvariablen (`SEED_ADMIN_EMAIL`, `SEED_ADMIN_PASSWORD`),
  nicht hart codiert.
- **CORS:** in `main.ts` über `app.enableCors(...)` nur die
  Frontend-Origin erlauben, nicht `*`. `credentials: true` setzen, damit
  das httpOnly-Cookie mitgeschickt werden kann.
- **Validation:** globale `ValidationPipe` mit DTOs (`class-validator`)
  für alle eingehenden Requests.

## Frontend-Anforderungen

- Tailwind CSS ist eingerichtet und funktionsfähig (Vite-Plugin/PostCSS,
  `tailwind.config.ts` mit den Pfaden zu `src/**`, `index.css` mit den
  `@tailwind`-Direktiven eingebunden). Die Login- und Dashboard-Seite
  dürfen einfach gehalten sein, sollen aber mit Tailwind-Klassen
  gestylt sein (Beweis, dass das Setup greift), kein eigenes
  Design-System nötig.
- Login-Seite mit E-Mail/Passwort-Formular.
- Geschützte Beispielseite (Dashboard), die nur nach erfolgreichem Login
  erreichbar ist (Redirect zu `/login`, falls kein gültiger Login-Status).
- Einfacher API-Client, der Cookies mitschickt (`credentials: "include"`).
- Kein UI-Feinschliff nötig — es geht nur darum, dass der Auth-Flow
  Ende-zu-Ende funktioniert.

## Docker-Setup

- `docker-compose.yml` mit drei Services: `frontend`, `backend`, `db`
  (`postgres:16-alpine` o. ä.).
- Benanntes Volume für die Postgres-Daten, damit sie Neustarts überleben.
- Backend-Container: beim Start zuerst auf die Datenbank warten (z. B.
  Healthcheck-Abhängigkeit in Compose), dann `npx prisma migrate deploy`
  ausführen, erst danach den NestJS-Server starten.
- Für die lokale Entwicklung: Volumes mounten, damit Codeänderungen ohne
  Rebuild sichtbar werden (Hot-Reload sowohl Frontend über Vite als auch
  Backend über `nest start --watch`).
- Alle Secrets (DB-Passwort, JWT-Secret, Seed-Admin-Zugangsdaten) über
  `.env`, referenziert in `docker-compose.yml`. `.env.example` mit
  Platzhaltern committen, echte `.env` in `.gitignore`.

## Nicht Teil dieses Tasks

- Buchhaltungs-Features (Einnahmen/Ausgaben, Kategorien, CSV-Export)
- Reverse Proxy / HTTPS / Domain-Konfiguration auf dem Server
- Rollen-/Rechtesystem über "eingeloggt oder nicht" hinaus
- E-Mail-Versand, Passwort-Reset-Flow

Diese Punkte folgen in späteren Tasks, sobald das Grundgerüst steht.
