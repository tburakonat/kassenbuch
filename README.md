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
| Mailversand | Resend (HTTPS-API), lokal Mailpit                          |

## Features

- **Registrierung mit Freischaltung**: jede kann sich selbst registrieren
  (Name, E-Mail, eigenes Passwort). **Anmelden kann sie sich erst, wenn ein
  Admin das Konto freigeschaltet hat** — die Zugangskontrolle liegt also beim
  Admin, nur die Dateneingabe nicht mehr. Die Rolle startet immer als `VIEWER`.
  Nach der Freischaltung geht eine E-Mail an die Person, damit sie weiß, dass
  es losgeht.
- **Login/Logout** über httpOnly-Cookie.
- **Passwort vergessen (Self-Service)**: Link per E-Mail, 2 Stunden gültig,
  einmal verwendbar. Die Antwort ist immer neutral, verrät also nicht, ob es
  zu einer Adresse ein Konto gibt.
- **Rollen** `ADMIN` / `EDITOR` / `VIEWER`:
  - `ADMIN` verwaltet User (freischalten, ablehnen, Rolle ändern,
    deaktivieren). Anlegen kann er niemanden — das macht die Registrierung.
    Ein Passwort kann er auch niemandem zurücksetzen und keine E-Mail-Adresse
    ändern — beides liegt bei der Nutzerin selbst.
  - `EDITOR` darf zusätzlich Einnahmen/Ausgaben anlegen und löschen.
  - `VIEWER` darf nur lesen und CSV-Berichte exportieren.
- **Einnahmen/Ausgaben-Dashboard** mit Filtern (Monat/Art), Summen und CSV-Export.
- **Profilseite**: eigenen Namen bearbeiten, eigenes Passwort ändern.
- **Freischalten und Ablehnen**: Wartende stehen oben in der Benutzerliste mit
  dem Badge „Wartet". Solange zeigt die Zeile kein Rollen-Auswahlfeld — erst
  freischalten, dann Rolle. „Ablehnen" ist ein Deaktivieren: das Konto bleibt
  bestehen, fällt aus der Wartegruppe und kann später noch freigeschaltet
  werden.

  Die Registrierung meldet eine bereits vergebene Adresse mit
  `EMAIL_TAKEN`. Das verrät einer fremden Person, dass diese Adresse
  registriert ist — bewusst in Kauf genommen: die neutrale Alternative würde
  eine Frau, die sich versehentlich zweimal registriert, ewig auf eine
  Freischaltung warten lassen, die nie kommt. Gegenmaßnahme ist das
  Rate-Limit (fünf Versuche pro Minute und IP).
- **Kein Admin-Reset**: der Passwort-Reset ist ausschließlich Self-Service.
  Der Admin kann ihn nicht auslösen und sieht nie ein Passwort. Wer Zugriff
  **entziehen** will, nutzt „Deaktivieren“.
- **Die E-Mail-Adresse ist unveränderlich.** Sie ist der Anmeldename und wird
  bei der Registrierung von der Nutzerin selbst gesetzt; niemand kann sie
  danach ändern — auch kein Admin. Ein Tippfehler hindert sie **nicht** am
  Anmelden (dafür braucht sie nur Adresse und Passwort, beides kennt sie), aber
  Mails an sie kommen nicht an: die Freischaltungs-Mail und, falls sie ihr
  Passwort je vergisst, der Reset-Link. Dann hilft nur ein neues Konto oder ein
  Eingriff in der Datenbank.
- **Passwortwechsel beendet alle Sessions**: jeder Reset und jede Änderung im
  Profil entwertet vorher ausgestellte JWTs. Bei einem kompromittierten Konto
  endet die fremde Session damit sofort statt erst nach `JWT_EXPIRES_IN`.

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

## Mailversand

Das Backend verschickt Mails selbst — es gibt keinen eigenen Mail-Service und
keine Warteschlange. Der Transport wird beim Start **einmal** anhand der
Umgebung gewählt und im Log genannt (`Mail-Transport: …`):

| Bedingung | Transport | Zweck |
|---|---|---|
| `RESEND_API_KEY` gesetzt | `resend` | Produktion, `POST https://api.resend.com/emails` |
| sonst `SMTP_HOST` gesetzt | `smtp` | Lokal gegen Mailpit |
| sonst | `log` | Mail wird inkl. Link nur auf stdout geschrieben |

Ein gesetzter API-Key gewinnt immer, damit man in Produktion nicht
versehentlich auf einem Dev-SMTP landet. Der `log`-Transport ist der Grund,
dass der ganze Flow auch ohne Mailpit und ohne Resend-Account durchspielbar
ist: der Reset-Link steht dann im Backend-Log.

Der Versand ist **at-most-once**: scheitert er, ist die Mail weg und muss neu
angefordert werden. Der Token wird in diesem Fall wieder gelöscht, damit die
60-Sekunden-Sperre die Nutzerin nicht für einen Fehler aussperrt, den sie nicht
verursacht hat. Beim **Anlegen** einer Nutzerin schlägt der Request sichtbar mit
`MAIL_SEND_FAILED` fehl — dort weiß der Admin ohnehin, dass das Konto existiert.
Beim Self-Service bleibt die Antwort neutral, auch wenn der Versand scheitert:
ein Fehler nur für existierende Konten wäre sonst ein Hinweis darauf, welche
Adressen es gibt.

Das Limit von einer Mail pro Minute und drei pro Stunde gilt seit dem Entfernen
des Admin-Resets für **jeden** Weg — mehrfaches Anfordern liefert
stillschweigend keine zweite Mail. Das ist kein Fehler. Eine Ausnahme gibt es:
korrigiert ein Admin die E-Mail-Adresse, werden die Tokens der Nutzerin
gelöscht, damit sie sich sofort eine Mail an die neue Adresse holen kann.

### Resend einrichten

1. Account auf [resend.com](https://resend.com) anlegen.
2. Unter *API Keys* einen Key erzeugen — die Berechtigung „Sending access“
   genügt. Wert nach `RESEND_API_KEY` in die Root-`.env`.
3. **Domain verifizieren** (Pflicht): unter *Domains* die Domain anlegen und
   die angezeigten DNS-Records (SPF/DKIM) setzen. Danach `MAIL_FROM` auf eine
   Adresse dieser Domain zeigen lassen, z. B.
   `"Kasa Defteri <noreply@kassenbuch.tburakonat.de>"`.

⚠️ Ohne verifizierte Domain lässt Resend mit dem Testabsender
`onboarding@resend.dev` **nur Mails an die eigene Konto-Adresse** zu, alles
andere wird mit 403 abgelehnt. Lokal über Mailpit funktioniert trotzdem alles —
dieser Schritt muss also vor dem ersten echten Deploy erledigt sein, sonst
fällt es erst in Produktion auf.

Das kostenlose Tier erlaubt 100 Mails pro Tag und 3 000 pro Monat, bei 30 Tagen
Datenaufbewahrung im Dashboard.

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
# 1. Datenbank und Mailpit starten
docker compose -f docker-compose.dev.yml up -d   # Mailpit-UI: http://localhost:8025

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

Alle Mails, die das Backend im Dev verschickt, landen in der Mailpit-UI auf
<http://localhost:8025> statt in echten Postfächern.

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
3. **Starten** (Images kommen fertig von ghcr.io, siehe
   [Release & Update](#release--update)):
   ```bash
   docker compose pull
   docker compose up -d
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

## Release & Update

Gebaut wird nicht auf dem VPS, sondern lokal. Die fertigen Images liegen als
private Packages in der GitHub Container Registry; der VPS lädt sie nur.

```
Mac: scripts/release.sh ──push──▶ ghcr.io/tburakonat/kassenbuch-{backend,frontend} ──pull──▶ VPS
```

**Einmalig: Login bei ghcr.io** mit einem GitHub-Token (Settings → Developer
settings → Personal access tokens → *Tokens (classic)*):

| Maschine | Token-Scopes |
|----------|--------------|
| Mac (veröffentlichen) | `write:packages` |
| VPS (nur herunterladen) | `read:packages` |

```bash
echo <TOKEN> | docker login ghcr.io -u tburakonat --password-stdin
```

Der Login gilt pro Rechner für alle Projekte — auf dem VPS also auch für die
anderen Apps, die von ghcr.io laden.

**Release veröffentlichen (Mac):**

```bash
git checkout main && git pull
scripts/release.sh v1.0.0
```

Das Skript bricht bei uncommitteten Änderungen ab, baut beide Images für
`linux/amd64`, taggt sie mit der Version und `latest` und pusht dann alles.
Fehlgeschlagene Pushes werden wiederholt und am Ende aufgelistet; danach ohne
neu zu bauen wiederholen: `scripts/release.sh v1.0.0 --push-only`.

Das Frontend wird immer same-origin gebaut (`VITE_API_URL` leer), unabhängig
von der lokalen `.env`. Nur für ein Split-Deployment explizit setzen:
`VITE_API_URL=https://api.example.com scripts/release.sh v1.0.0`.

**Update auf dem VPS:**

```bash
git pull                 # nur nötig, wenn sich docker-compose.yml geändert hat
docker compose pull
docker compose up -d
```

**Rollback:** `IMAGE_TAG=v1.0.0 docker compose up -d` (oder `IMAGE_TAG` in die
`.env`). Datenbank-Migrationen werden dabei nicht zurückgerollt.

**Zum ersten Mal von ghcr.io statt selbst gebaut:** im bisherigen Verzeichnis
`git pull`, einmalig `docker login ghcr.io`, dann `docker compose pull` und
`docker compose up -d`. Erst `up` ausführen, wenn `pull` fehlerfrei war —
sonst baut Compose wieder lokal. Das Volume `kassenbuch_pgdata` und damit alle
Daten bleiben erhalten (fester Projektname `kassenbuch`).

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
- `RESEND_API_KEY` / `MAIL_FROM` — Mailversand in Produktion, siehe
  [Mailversand](#mailversand). Lokal bleibt der Key leer und `SMTP_HOST`
  zeigt auf Mailpit (`localhost:1025`).
- `APP_BASE_URL` — Basis-URL für die Links in den Mails. **Lokal der
  Vite-Server (`http://localhost:5173`), nicht das Backend** — sonst laufen
  alle Mail-Links ins Leere. In Docker setzt Compose das automatisch auf
  `FRONTEND_URL`.
- `PASSWORD_RESET_TOKEN_TTL_HOURS` (2) — Laufzeit der Reset-Links.
- `PASSWORD_RESET_MIN_INTERVAL_SECONDS` (60) / `PASSWORD_RESET_MAX_PER_HOUR`
  (3) — stiller Missbrauchsschutz pro Konto.
- `TRUST_PROXY_HOPS` — Anzahl vertrauenswürdiger Proxys für die Client-IP im
  Rate-Limit. Lokal `0`, in Produktion `2` (Caddy → nginx → Backend). Ein zu
  hoher Wert macht das Limit umgehbar, ein zu niedriger wirft alle Anfragen
  in einen Eimer.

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
| `docker compose logs backend \| grep Mailversand` | Fehlgeschlagene Mails finden |
| `docker compose logs backend \| grep Mail-Transport` | Prüfen, welcher Transport aktiv ist |

## Notfall: alle Passwörter vergessen

1. In `backend/.env` (bzw. Root-`.env` für Docker) ein neues
   `SEED_ADMIN_PASSWORD` setzen.
2. Seed erneut ausführen — überschreibt das Passwort des bestehenden
   Admin-Accounts (Match über `SEED_ADMIN_EMAIL`) und beendet dessen offene
   Sessions. Ist das Passwort unverändert, lässt der Seed den Hash in Ruhe,
   damit ein normaler Deploy niemanden abmeldet:
   - lokal: `npx prisma db seed` im `backend/`-Ordner
   - Docker: Backend-Container neu starten (führt den Seed automatisch
     aus) oder `docker compose exec backend npx prisma db seed`
3. Alle anderen benutzen „Passwort vergessen“ auf der Login-Seite und setzen
   ihr Passwort selbst neu — der Admin kann das für sie nicht auslösen.

Der Seed-Weg ist bewusst der Notausgang, wenn der Mailversand selbst kaputt
ist: er hängt an keiner E-Mail. Kommt bei einzelnen Usern keine Mail an:

- `docker compose logs backend | grep Mailversand` — steht dort ein Fehler,
  hat Resend abgelehnt (häufigster Grund: Domain nicht verifiziert, siehe
  [Mailversand](#mailversand)).
- Andernfalls im Resend-Dashboard unter *Logs* nachsehen (30 Tage
  Aufbewahrung) und den Spam-Ordner der Empfängerin prüfen.

## Nicht Teil des aktuellen Stands

- Automatischer Ablauf von Benutzerrechten (Rollenwechsel erfolgt manuell durch einen Admin)
- Sprachwahl pro Nutzerin: Mails gehen in der Sprache raus, die die auslösende
  Person im Browser eingestellt hat. Beim Reset ist das die Nutzerin selbst,
  bei der Freischaltung der Admin. Fallback ist Deutsch.
- Adresse ändern: die hinterlegte E-Mail-Adresse ist unveränderlich. Wer sie
  vertippt hat oder ihr Postfach verliert, bekommt keine Mails mehr — und ohne
  Reset-Mail keinen Weg zurück, falls das Passwort verloren geht. Bewusst so:
  ein Änderungsweg über den Admin wäre die letzte Stelle gewesen, an der er in
  ein fremdes Konto eingreifen kann.
- Wiederholversuche beim Mailversand (kein Outbox/Queue, siehe
  [Mailversand](#mailversand))
