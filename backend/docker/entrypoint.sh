#!/bin/sh
set -e

cd /var/www/html

# Fall back to an ephemeral key if one was not provided via the environment.
if [ -z "${APP_KEY}" ]; then
  export APP_KEY="$(php -r "echo 'base64:'.base64_encode(random_bytes(32));")"
  echo "APP_KEY not set - generated an ephemeral key for this boot."
fi

# Derive the public URL automatically when hosted (Render sets RENDER_EXTERNAL_HOSTNAME).
if [ -z "${APP_URL}" ]; then
  if [ -n "${RENDER_EXTERNAL_HOSTNAME}" ]; then
    export APP_URL="https://${RENDER_EXTERNAL_HOSTNAME}"
  else
    export APP_URL="http://localhost:${PORT:-8080}"
  fi
fi

# Seed the SQLite database on first boot only.
if [ ! -f database/database.sqlite ]; then
  echo "Creating and seeding SQLite database..."
  touch database/database.sqlite
  php artisan migrate --force --seed
fi

php artisan storage:link >/dev/null 2>&1 || true
php artisan config:clear >/dev/null 2>&1 || true

echo "Starting NOIR FORM API on port ${PORT:-8080} (${APP_URL})..."
exec php artisan serve --host 0.0.0.0 --port "${PORT:-8080}"
