#!/usr/bin/env bash
# Runs `docker` for the npm scripts (db:search:up/down), even when the CLI isn't on PATH:
# Docker Desktop for Mac keeps it inside the app bundle unless its CLI tools are installed
# system-wide. On macOS it also starts Docker Desktop if the daemon isn't running.
set -euo pipefail

DESKTOP_BIN="/Applications/Docker.app/Contents/Resources/bin"
if ! command -v docker >/dev/null 2>&1; then
  if [ -x "$DESKTOP_BIN/docker" ]; then
    export PATH="$DESKTOP_BIN:$PATH"
  else
    echo "docker not found: install Docker Desktop (or Colima + the docker CLI)" >&2
    exit 127
  fi
fi

if ! docker info >/dev/null 2>&1; then
  if [ "$(uname)" = "Darwin" ] && [ -d /Applications/Docker.app ]; then
    echo "Starting Docker Desktop..." >&2
    open -a Docker
    for _ in $(seq 1 60); do
      docker info >/dev/null 2>&1 && break
      sleep 2
    done
  fi
  docker info >/dev/null 2>&1 || { echo "The Docker daemon is not running" >&2; exit 1; }
fi

exec docker "$@"
