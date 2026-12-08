#!/usr/bin/env bash
# Holt die fertigen Lernspiele aus ihren Repos in den Ordner spiele/.
# Aufruf: bash tools/spiele-holen.sh   (läuft auch jede Nacht automatisch über GitHub Actions)
set -euo pipefail
cd "$(dirname "$0")/.."
TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT

hole() { # hole <ordner> <repo> <dateien...>
  local ziel="$1" repo="$2"; shift 2
  git clone -q --depth 1 "https://github.com/NB-GSN/$repo" "$TMP/$ziel"
  rm -rf "spiele/$ziel"; mkdir -p "spiele/$ziel"
  for f in "$@"; do
    if [ -e "$TMP/$ziel/$f" ]; then cp -R "$TMP/$ziel/$f" "spiele/$ziel/"; fi
  done
  echo "$repo $(git -C "$TMP/$ziel" rev-parse --short HEAD)" >> "$TMP/stand.txt"
}

hole latein   S27-Paul--Latein2  index.html img icons manifest.webmanifest
hole erdkunde S27_Paul-Erdkunde  index.html
hole physik   S27_Paul-Physik    index.html
hole musik    S27-Paul-Musik     index.html
cp "$TMP/stand.txt" spiele/STAND.txt
cat spiele/STAND.txt
