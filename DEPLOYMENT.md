# Deployment-Checkliste: Passwort-Reset per E-Mail

Diese Datei beschreibt genau die Schritte, die für das Deployment des
Mailversands (Passwort-Reset, Registrierung mit Freischaltung) nötig sind. Alles, was **einmalig** ist,
steht in Schritt 1–3; Schritt 4–6 sind der normale Deploy-Ablauf.

Der Code ist fertig und lokal gegen Mailpit verifiziert. Was fehlt, ist
ausschließlich Konfiguration — und zwei Dinge davon fallen erst in Produktion
auf, wenn man sie vergisst (Resend-Domain und `FRONTEND_URL`).

---

## Schritt 1: Resend einrichten (einmalig, ~15 Min inkl. DNS-Wartezeit)

### 1.1 Account und API-Key

1. Account auf <https://resend.com> anlegen.
2. Unter **API Keys** → *Create API Key*. Berechtigung **„Sending access"**
   genügt, „Full access" ist nicht nötig.
3. Key kopieren — er wird nur einmal angezeigt. Er beginnt mit `re_`.

### 1.2 Domain verifizieren — das ist der Pflichtschritt

⚠️ **Ohne verifizierte Domain schlägt in Produktion jeder Mailversand mit 403
fehl.** Resend erlaubt mit dem Testabsender `onboarding@resend.dev`
ausschließlich Mails an die **eigene Konto-Adresse**. Lokal über Mailpit
funktioniert trotzdem alles — dieser Fehler zeigt sich also erst auf dem VPS.

1. Im Resend-Dashboard **Domains** → *Add Domain*.
2. Domain eintragen. Empfehlung: eine **Subdomain** wie
   `mail.kassenbuch.tburakonat.de` statt der Hauptdomain — dann kann ein
   Reputationsproblem beim Mailversand nie die Zustellbarkeit deiner übrigen
   Mails auf `tburakonat.de` beeinträchtigen.
3. Resend zeigt DNS-Records an (typisch: ein `TXT` für SPF, mehrere `CNAME`
   für DKIM, optional `TXT` für DMARC). Diese beim DNS-Anbieter deiner Domain
   eintragen.
4. Im Dashboard auf *Verify* klicken. Die Ausbreitung dauert je nach Anbieter
   Minuten bis Stunden.

Prüfen, ob die Records draußen angekommen sind:

```bash
# Namen und Typ genau so einsetzen, wie Resend sie im Dashboard anzeigt.
dig +short TXT   mail.kassenbuch.tburakonat.de
dig +short CNAME <von-resend-angezeigter-name>
```

Erst weitermachen, wenn die Domain im Dashboard als **Verified** steht. Das
Dashboard ist hier die verlässlichere Quelle als `dig` — es prüft alle Records
zusammen.

### 1.3 Kontingent im Blick behalten

Das kostenlose Tier erlaubt **100 Mails/Tag** und **3 000/Monat**, mit 30 Tagen
Log-Aufbewahrung im Dashboard. Für eine Frauenabteilung mit gelegentlichen
Resets reicht das mit großem Abstand. Das eingebaute Rate-Limit (siehe
`TRUST_PROXY_HOPS` unten) schützt das Kontingent zusätzlich davor, über einen
öffentlichen Endpunkt verbrannt zu werden.

---

## Schritt 2: Root-`.env` auf dem VPS ausfüllen

Die Datei `.env` im Repo-Root ist git-ignored und wird von `docker compose`
gelesen. Vorlage ist `.env.example`.

### 2.1 Die zwei Werte, die dich sonst in Produktion beißen

| Variable | Muss auf | Warum |
|---|---|---|
| `FRONTEND_URL` | `https://kassenbuch.tburakonat.de` | **Steht in deiner aktuellen `.env` noch auf `http://localhost:5173`.** Compose leitet daraus `APP_BASE_URL` ab — die Basis-URL für die Links in den Mails. So wie es jetzt ist, würde jeder Reset-Link auf localhost zeigen und für die Empfängerin ins Leere laufen. |
| `MAIL_FROM` | Adresse auf der **verifizierten** Domain aus Schritt 1.2, z. B. `"Kasa Defteri <noreply@mail.kassenbuch.tburakonat.de>"` | Eine Adresse auf einer nicht verifizierten Domain wird von Resend mit 403 abgelehnt. |

### 2.2 Neue Variablen

| Variable | Wert | Anmerkung |
|---|---|---|
| `RESEND_API_KEY` | der `re_…`-Key aus Schritt 1.1 | Leer lassen = es werden **keine** Mails verschickt, der Reset-Link landet nur im Backend-Log. |
| `MAIL_FROM` | siehe oben | |
| `PASSWORD_RESET_TOKEN_TTL_HOURS` | `2` | Laufzeit des Reset-Links. |
| `PASSWORD_RESET_MIN_INTERVAL_SECONDS` | `60` | Frühestens jede Minute eine Mail pro Konto. |
| `PASSWORD_RESET_MAX_PER_HOUR` | `3` | Höchstens drei pro Konto und Stunde. |
| `TRUST_PROXY_HOPS` | `2` | **Wichtig, dass es genau 2 ist:** Die Kette ist Caddy → nginx → Backend, beide setzen `X-Forwarded-For`. Bei einem zu niedrigen Wert sieht das Rate-Limit nur die IP des nginx-Containers und wirft alle Besucherinnen in einen gemeinsamen Eimer; bei einem zu hohen Wert wird es durch einen gefälschten Header umgehbar. |

### 2.3 Bestehende Werte gegenprüfen

Falls die `.env` auf dem VPS noch Platzhalter aus `.env.example` enthält:

```bash
openssl rand -hex 32     # JWT_SECRET, POSTGRES_PASSWORD
```

`POSTGRES_PASSWORD` muss mit dem Passwort in `DATABASE_URL` übereinstimmen —
das sind zwei getrennte Variablen, die dieselbe Information tragen.

⚠️ **`SEED_ADMIN_PASSWORD` wird bei jedem Container-Start angewendet.** Der
Entrypoint führt `prisma db seed` bei jedem Start aus, und der Seed gleicht
Passwort, Namen und Rolle des Admin-Accounts mit der `.env` ab (Match über
`SEED_ADMIN_EMAIL`). Konkret: änderst du dein Admin-Passwort im Profil und
deployst später neu, ist es wieder das aus der `.env`.

Der Seed erkennt dabei, ob sich das Passwort tatsächlich geändert hat:

- **unverändert** → er lässt den Hash in Ruhe und meldet
  `Admin user unchanged`. Ein Deploy meldet den Admin also nicht ab.
- **geändert** → er schreibt den neuen Hash **und** beendet alle bestehenden
  Sessions des Accounts, genau wie ein Reset über die App. Das ist der
  Notausgang aus Schritt 6.

---

## Schritt 3: DNS für die App-Domain

Nur nötig, falls noch nicht eingerichtet: ein **A-Record** für
`kassenbuch.tburakonat.de` auf die VPS-IP. Der zentrale Caddy holt dafür
automatisch ein Let's-Encrypt-Zertifikat.

Das ist unabhängig von den Resend-Records aus Schritt 1.2 — beide braucht es.

---

## Schritt 4: Deployen

Auf dem Mac das Release bauen und auf ghcr.io veröffentlichen (siehe README,
Abschnitt „Release & Update“), dann auf dem VPS:

```bash
cd /pfad/zum/repo
git pull
docker compose pull
docker compose up -d
```

### ⚠️ Einmalig vor diesem Deploy: Konten ohne Passwort prüfen

Die Migration `add_user_approval` macht `passwordHash` wieder `NOT NULL` und
**löscht dazu Konten ohne Passwort**. Das sind nie angenommene Einladungen aus
dem entfernten Einladungs-Flow. Vorher nachsehen, ob es welche gibt:

```bash
docker compose exec -T db psql -U kassenbuch -c 'SELECT email FROM "User" WHERE "passwordHash" IS NULL;'
```

Kommt eine Adresse zurück, sag der Person vorher Bescheid — sie muss sich nach
dem Deploy neu registrieren. Gefahrlos ist das Löschen, weil ein nie
angemeldetes Konto keine Einträge erzeugt haben kann.

Alle **bestehenden** Konten werden von der Migration als freigeschaltet
markiert (`approvedAt = createdAt`) und können sich unverändert anmelden.

Die Datenbank-Migration läuft **automatisch**: der Entrypoint des Backends
führt vor dem Start `prisma migrate deploy` aus. Die neue Migration
`20260904145738_add_user_tokens` ist rein additiv — sie legt Tabelle und Enum
an, macht `User.passwordHash` optional und ergänzt `User.passwordChangedAt`.
**Kein Datenverlust, kein manueller Eingriff, kein Backfill.** Bestehende
Nutzerinnen behalten ihr Passwort und bleiben eingeloggt (`passwordChangedAt`
ist bei ihnen `NULL`, und das lässt jedes vorhandene Token bewusst durch).

Ein Backup vor dem Deploy ist trotzdem die günstigere Variante:

```bash
docker compose exec -T db pg_dump -U kassenbuch kassenbuch > backup-$(date +%F).sql
```

---

## Schritt 5: Caddy

Nur nötig, wenn sich die Site-Datei geändert hat — bei diesem Deployment ist
das **nicht** der Fall, es kommt kein neuer Service und kein neuer Port dazu.
Zur Vollständigkeit:

```bash
sudo cp Caddyfile /etc/caddy/sites/kassenbuch.caddy
caddy validate --config /etc/caddy/Caddyfile
sudo systemctl reload caddy
```

---

## Schritt 6: Verifizieren

### 6.1 Läuft der richtige Mail-Transport?

```bash
docker compose logs backend | grep Mail-Transport
```

Erwartet: `Mail-Transport: resend (Links auf https://kassenbuch.tburakonat.de)`

| Ausgabe | Bedeutung |
|---|---|
| `resend` + korrekte URL | richtig |
| `log` | `RESEND_API_KEY` ist leer — es geht **keine** Mail raus |
| `smtp` | `SMTP_HOST` ist in der Prod-`.env` gesetzt, sollte es nicht sein |
| Links auf `localhost` | `FRONTEND_URL` ist noch falsch (Schritt 2.1) |

### 6.2 Echter Reset von Anfang bis Ende

1. `https://kassenbuch.tburakonat.de/login` öffnen → **„Passwort vergessen?"**
   erscheint unter dem Anmelde-Knopf.
2. Eine echte E-Mail-Adresse eintragen, die zu einem Konto gehört.
3. Die Mail muss im echten Postfach ankommen. Prüfen: Absender ist dein
   `MAIL_FROM`, der Link zeigt auf
   `https://kassenbuch.tburakonat.de/set-password?token=…` (**nicht** localhost).
4. Link öffnen → Passwort zweimal eintragen → Bestätigung → auf `/login`
   anmelden. Das alte Passwort darf nicht mehr funktionieren.
5. Denselben Link erneut öffnen → **„Link nicht mehr gültig"**. Reset-Links sind
   einmalig.

### 6.3 Neutralität (die Sicherheitseigenschaft)

Eine Adresse eintragen, zu der es **kein** Konto gibt. Die Seite muss genau
dieselbe Bestätigung zeigen wie in 6.2 — sonst könnten Fremde herausfinden,
welche Adressen registriert sind. Im Resend-Dashboard darf dazu **keine** Mail
auftauchen.

### 6.4 Rate-Limit und `TRUST_PROXY_HOPS`

```bash
for i in $(seq 1 6); do
  curl -s -o /dev/null -w "$i: %{http_code}\n" \
    -X POST https://kassenbuch.tburakonat.de/api/auth/forgot-password \
    -H 'Content-Type: application/json' -d '{"email":"niemand@example.invalid"}'
done
```

Erwartet: `200` fünfmal, dann `429`. Kommt das `429` schon beim ersten Versuch,
ist `TRUST_PROXY_HOPS` zu niedrig und alle Besucherinnen teilen einen Eimer.
Kommt es nie, ist es zu hoch.

### 6.5 Registrierung und Freischaltung

1. Abgemeldet auf `/login` → „Noch kein Konto? Registrieren" → Formular
   ausfüllen → Bestätigungsschirm. Es geht dabei **keine** Mail raus.
2. Sofort anmelden versuchen → Meldung „Ihr Konto ist noch nicht
   freigeschaltet", **kein** Login.
3. Dieselbe Adresse mit **falschem** Passwort → muss „E-Mail oder Passwort ist
   falsch" liefern, nicht den Freischaltungs-Hinweis. Sonst wäre der Login ein
   Orakel darüber, welche Adressen registriert sind.
4. Als Admin unter *Benutzer*: die Wartende steht **oben**, Badge „Wartet",
   **kein** Rollen-Auswahlfeld, Aktionen „Freischalten"/„Ablehnen". Es gibt
   keinen Knopf zum Anlegen und kein Plus-Symbol mehr auf der Seite.
5. „Freischalten" → Badge wechselt auf „Aktiv", Rollen-Auswahlfeld erscheint,
   Mail „Ihr Zugang ist freigeschaltet" kommt an und verlinkt `/login`.
6. Anmelden klappt jetzt, die Rolle ist `VIEWER`.

---

## Wenn keine Mail ankommt

In dieser Reihenfolge:

```bash
# 1. Hat das Backend den Versand versucht und wurde er abgelehnt?
#    -A2, weil der HTTP-Status von Resend in der Folgezeile steht.
docker compose logs backend | grep -A2 Mailversand

# 2. Welcher Transport ist aktiv?
docker compose logs backend | grep Mail-Transport
```

| Befund | Ursache |
|---|---|
| `Mailversand fehlgeschlagen … 403` | Domain nicht verifiziert oder `MAIL_FROM` liegt nicht auf ihr → Schritt 1.2 |
| `Mailversand fehlgeschlagen … 401` | `RESEND_API_KEY` falsch oder widerrufen |
| `Mailversand fehlgeschlagen … 429` | Tageskontingent (100) erschöpft |
| Transport ist `log` | `RESEND_API_KEY` leer — der Reset-Link steht im Log, es geht keine Mail raus |
| Kein Log-Eintrag, aber auch keine Mail | Der Versand hat geklappt: im Resend-Dashboard unter *Logs* nachsehen (30 Tage), und den Spam-Ordner der Empfängerin prüfen |
| Kein Log-Eintrag bei **wiederholter** Anfrage | Der stille Cooldown greift (max. 1/Minute, 3/Stunde pro Konto). Kurz warten. Das ist Absicht und liefert bewusst dieselbe neutrale Antwort. |

**Wichtig:** Ein fehlgeschlagener Versand wird der Nutzerin nie angezeigt — sie
sieht immer die neutrale Bestätigung. Ein Fehler nur für existierende Konten
wäre sonst ein Hinweis darauf, welche Adressen es gibt. Beim **Anlegen** einer
Nutzerin schlägt der Request dagegen sichtbar mit einer Fehlermeldung fehl —
dort weiß der Admin ohnehin, dass das Konto existiert.

### Notausgang: niemand kommt mehr rein

Der Weg über den Seed hängt an keiner E-Mail und funktioniert deshalb auch bei
komplett kaputtem Mailversand:

1. In der Root-`.env` ein neues `SEED_ADMIN_PASSWORD` setzen.
2. `docker compose restart backend` — der Entrypoint führt den Seed aus,
   überschreibt das Passwort des Admin-Accounts und beendet dabei alle noch
   offenen Sessions dieses Accounts.
3. Alle übrigen benutzen „Passwort vergessen" auf der Login-Seite. Der Admin
   kann das nicht für sie auslösen.

---

## Verhaltensänderungen, die du kennen solltest

Vier Dinge funktionieren nach diesem Deployment anders als vorher:

- **Der Admin legt keine Konten mehr an.** Wer dazukommen will, registriert
  sich selbst; der Admin schaltet frei. Das Anlegen-Formular und das
  Plus-Symbol auf der Benutzerseite sind weg, ebenso der Einladungs-Flow samt
  Einladungsmail.
- **Neue Konten können sich erst nach der Freischaltung anmelden** und starten
  als `VIEWER`. Solange bekommen sie beim Login einen eigenen Hinweis statt
  „Passwort falsch" — aber nur, wenn das Passwort stimmt.
- **Es gibt keinen Admin-Reset mehr.** Der Passwort-Reset ist ausschließlich
  Self-Service; der Admin kann ihn für niemanden auslösen. **Wer Zugriff
  entziehen will, nutzt „Deaktivieren".**
- **Die E-Mail-Adresse ist unveränderlich.** Sie ist der Anmeldename und kommt
  aus der Registrierung; auch ein Admin kann sie nicht ändern. Ein Tippfehler
  hindert die Nutzerin nicht am Anmelden, aber sie bekommt keine Mails — also
  auch keinen Reset-Link, falls sie ihr Passwort vergisst. Dann bleibt nur ein
  neues Konto oder ein Eingriff in der Datenbank.
- **Das Rate-Limit gilt für alle.** Der Admin-Weg umging den Cooldown, jetzt
  gibt es ihn nicht mehr: eine Mail pro Minute, drei pro Stunde und Konto.
  Mehrfaches Anfordern liefert stillschweigend keine zweite Mail.
- **Ein Passwortwechsel beendet alle Sessions.** Jeder Reset und jede Änderung
  im Profil entwertet vorher ausgestellte Tokens. Wer im Profil sein Passwort
  ändert, wird deshalb abgemeldet und muss sich neu anmelden — die Seite sagt
  das jetzt auch.

## Bekannte Grenzen

Bewusst nicht gelöst, keine offenen Aufgaben für dieses Deployment:

- **Kein Wiederholversuch beim Versand.** Ist Resend im Moment des Klicks nicht
  erreichbar, ist die Mail weg und muss neu angefordert werden. Der Token wird
  dann wieder gelöscht, damit der Cooldown die Nutzerin nicht für einen Fehler
  aussperrt, den sie nicht verursacht hat. Wenn das je nicht mehr reicht, ist
  der Ausbauweg eine `EmailOutbox`-Tabelle plus Poller im Backend — ohne
  zusätzlichen Container.
- **Keine Sprachwahl pro Nutzerin.** Die Mail geht in der Sprache raus, die die
  auslösende Person im Browser eingestellt hat. Beim Reset ist das die Nutzerin
  selbst, bei der Freischaltung der Admin. Fallback ist Deutsch.
- **Verlorener Postfach-Zugriff.** Kommt eine Nutzerin nicht mehr an ihre
  hinterlegte Adresse, hilft nur, sie auf eine erreichbare zu ändern.

Alles bewusst so; es gibt hier keine offene Aufgabe. Das Session-Verhalten ist
dagegen durchgängig: jeder Passwortwechsel beendet die Sessions des Kontos —
über die App und über den Seed.
