#!/usr/bin/env bash
# Baut Backend- und Frontend-Image für linux/amd64 und veröffentlicht sie auf ghcr.io.
#
#   scripts/release.sh v1.0.0              bauen, taggen, pushen
#   scripts/release.sh v1.0.0 --push-only  nur erneut pushen (z. B. nach einem
#                                          abgebrochenen Push), ohne neu zu bauen
#
# Pusht jeweils zwei Tags: die Version (für Rollbacks) und `latest`.
# Voraussetzung: einmalig `docker login ghcr.io -u tburakonat` mit einem
# Token (classic) mit Scope write:packages.
#
# Ablauf ist bewusst in Phasen getrennt: erst ALLE Images bauen und taggen,
# dann pushen. Bricht ein Push ab, sind trotzdem alle lokalen Tags vorhanden
# und der Lauf lässt sich mit --push-only einfach wiederholen.
set -euo pipefail

VERSION="${1:-}"
MODE="${2:-}"
if [[ -z "$VERSION" || ( -n "$MODE" && "$MODE" != "--push-only" ) ]]; then
  echo "Usage: scripts/release.sh <version> [--push-only]   (z. B. v1.0.0)" >&2
  exit 1
fi

cd "$(dirname "$0")/.."

# Frontend same-origin bauen (nginx proxied /api), egal was in der lokalen .env
# steht. Eine gesetzte Shell-Variable hat bei Compose Vorrang vor der .env.
# Nur für ein Split-Deployment explizit übergeben:
#   VITE_API_URL=https://api.example.com scripts/release.sh v1.0.0
export VITE_API_URL="${VITE_API_URL:-}"

REGISTRY="ghcr.io/tburakonat"
SERVICES=(backend frontend)
TAGS=("$VERSION" latest)

# ─── 1. Bauen ───────────────────────────────────────────────────────────────
if [[ "$MODE" != "--push-only" ]]; then
  if [[ -n "$(git status --porcelain)" ]]; then
    echo "Abbruch: Es gibt uncommittete Änderungen. Erst committen, dann releasen." >&2
    exit 1
  fi
  echo "▶ Baue Images ($VERSION, linux/amd64) …"
  IMAGE_TAG="$VERSION" docker compose build "${SERVICES[@]}"
fi

# ─── 2. Taggen (alle, bevor irgendetwas gepusht wird) ───────────────────────
for svc in "${SERVICES[@]}"; do
  image="$REGISTRY/kassenbuch-$svc"
  if ! docker image inspect "$image:$VERSION" >/dev/null 2>&1; then
    echo "Abbruch: $image:$VERSION existiert lokal nicht. Erst ohne --push-only bauen." >&2
    exit 1
  fi
  docker tag "$image:$VERSION" "$image:latest"
done

# ─── 3. Pushen (mit Wiederholung bei kurzzeitigen Fehlern) ──────────────────
push() {
  local ref="$1"
  for attempt in 1 2 3; do
    if docker push "$ref"; then
      return 0
    fi
    echo "⚠ Push von $ref fehlgeschlagen (Versuch $attempt/3)." >&2
    [[ $attempt -lt 3 ]] && sleep $((attempt * 5))
  done
  return 1
}

failed=()
for svc in "${SERVICES[@]}"; do
  image="$REGISTRY/kassenbuch-$svc"
  for tag in "${TAGS[@]}"; do
    echo "▶ Pushe $image:$tag …"
    push "$image:$tag" || failed+=("$image:$tag")
  done
done

if [[ ${#failed[@]} -gt 0 ]]; then
  echo >&2
  echo "✖ Nicht gepusht:" >&2
  printf '   %s\n' "${failed[@]}" >&2
  echo >&2
  echo "Bei 'denied': Login prüfen → docker logout ghcr.io && docker login ghcr.io -u tburakonat" >&2
  echo "Danach ohne neu zu bauen wiederholen: scripts/release.sh $VERSION --push-only" >&2
  exit 1
fi

echo "✔ Fertig. Auf dem VPS: docker compose pull && docker compose up -d"
