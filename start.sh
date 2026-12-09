#!/bin/bash
# Game server (API + socket) stays on 3001 inside; Caddy serves the page on the host's port and forwards /api and /socket.io.
export WEB_PORT="${PORT:-7860}"
ORIG="${CLIENT_ORIGINS:-}"
[ -n "$RENDER_EXTERNAL_URL" ] && ORIG="$ORIG,$RENDER_EXTERNAL_URL"
CLIENT_ORIGINS="$ORIG" PORT=3001 HOST=127.0.0.1 node server.mjs &
caddy run --config /app/Caddyfile --adapter caddyfile &
wait -n
exit $?
