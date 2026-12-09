FROM caddy:2 AS caddy
FROM node:22-bookworm-slim
ENV REQUIRE_UWS=true XDG_CONFIG_HOME=/tmp XDG_DATA_HOME=/tmp
WORKDIR /app
COPY --from=caddy /usr/bin/caddy /usr/bin/caddy
COPY --chown=node:node vendor/uWebSockets.js node_modules/uWebSockets.js
COPY --chown=node:node server.mjs start.sh Caddyfile ./
COPY --chown=node:node site site
RUN mkdir -p .data && chown node:node .data /app && chmod +x start.sh
USER node
EXPOSE 10000
CMD ["./start.sh"]
