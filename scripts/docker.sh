#!/usr/bin/env bash

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_ROOT="$(cd "$SCRIPT_DIR/.." && pwd)"
cd "$REPO_ROOT"

MODE="${1:-dev}"
ACTION="${2:-setup}"

usage() {
  cat <<'EOF'
Usage: ./scripts/docker.sh [dev|prod] [setup|up|build|down|logs|restart]

Examples:
  ./scripts/docker.sh
  ./scripts/docker.sh dev setup
  ./scripts/docker.sh prod up
  ./scripts/docker.sh prod logs
EOF
}

if [[ "$MODE" == "-h" || "$MODE" == "--help" || "$MODE" == "help" ]]; then
  usage
  exit 0
fi

if [[ "$MODE" != "dev" && "$MODE" != "prod" ]]; then
  echo "Error: first argument must be 'dev' or 'prod'."
  usage
  exit 1
fi

if ! command -v docker >/dev/null 2>&1; then
  echo "Error: Docker is not installed or not available in PATH."
  exit 1
fi

if ! docker compose version >/dev/null 2>&1; then
  echo "Error: Docker Compose v2 is not available."
  exit 1
fi

if [[ "$MODE" == "dev" ]]; then
  COMPOSE_FILE="docker-compose.yml"
  ENV_FILE=".env.dev"
  ENV_TEMPLATE=".env.dev.example"
else
  COMPOSE_FILE="docker-compose.prod.yml"
  ENV_FILE=".env.production"
fi

if [[ ! -f "$ENV_FILE" ]]; then
  if [[ "$MODE" == "dev" ]]; then
    cp "$ENV_TEMPLATE" "$ENV_FILE"
    echo "Created $ENV_FILE from $ENV_TEMPLATE."
    echo "Review its local-only credentials before continuing."
  else
    echo "Error: $ENV_FILE is missing. Create it from .env.example first."
    exit 1
  fi
fi

if [[ "$MODE" == "dev" ]]; then
  ENV_HOST_PORT="$(sed -n 's/^HOST_PORT=//p' "$ENV_FILE" | tail -n 1)"
  HOST_PORT="${HOST_PORT:-${ENV_HOST_PORT:-3001}}"
fi

compose() {
  docker compose --env-file "$ENV_FILE" -f "$COMPOSE_FILE" "$@"
}

if [[ "$MODE" == "dev" && ( "$ACTION" == "setup" || "$ACTION" == "up" ) ]]; then
  echo "Starting local PostgreSQL..."
  compose up -d --wait db

  echo "Applying database migrations..."
  compose run --build --rm api npm run db:migrate

  echo "Starting the development API..."
  compose up -d --build --wait api
  compose ps
  echo
  echo "Development API: http://localhost:${HOST_PORT:-3001}"
  echo "Health check:    http://localhost:${HOST_PORT:-3001}/health"
  echo "Logs:            ./scripts/docker.sh dev logs"
  exit 0
fi

case "$ACTION" in
  setup|up)
    compose up -d --build
    compose ps
    ;;
  build)
    compose build
    ;;
  down)
    compose down
    ;;
  logs)
    compose logs -f --tail=100
    ;;
  restart)
    compose restart
    ;;
  *)
    echo "Error: unsupported action '$ACTION'."
    usage
    exit 1
    ;;
esac
