FROM node:24.23.0-bookworm-slim AS build
WORKDIR /app
RUN npm install --global --no-audit --no-fund --allow-scripts=bun bun@1.4.5
COPY package.json bun.lock ./
RUN bun install --frozen-lockfile --ignore-scripts
COPY nuxt.config.ts tsconfig.json eslint.config.mjs ./
COPY app ./app
COPY shared ./shared
COPY server ./server
COPY drizzle ./drizzle
RUN bun run build

FROM node:24.23.0-bookworm-slim AS monitor
WORKDIR /app
ENV NODE_ENV=production HOST=0.0.0.0 PORT=3000 DATA_DIR=/data
COPY --from=build /app/.output ./.output
COPY --from=build /app/drizzle ./drizzle
COPY scripts/reset-passkeys.mjs ./scripts/reset-passkeys.mjs
RUN install -d -o node -g node -m 0700 /data
USER node
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=15s \
    CMD ["node", "-e", "fetch('http://127.0.0.1:3000/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"]
CMD ["node", ".output/server/index.mjs"]

FROM node:24.23.0-bookworm-slim AS file
WORKDIR /app
ENV NODE_ENV=production PORT=8080
COPY --chmod=0644 file-server/index.mjs file-server/file.bin ./
USER node
EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=5s \
    CMD ["node", "-e", "fetch('http://127.0.0.1:8080/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"]
CMD ["node", "index.mjs"]
