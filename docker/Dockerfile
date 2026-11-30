# SPDX-FileCopyrightText: Contributeurs et contributrices de Quorum
# SPDX-License-Identifier: AGPL-3.0-or-later

# Images de l'application (cible `app`) et du worker (cible `worker`).

FROM node:26-alpine AS base
WORKDIR /app

FROM base AS build
COPY package.json package-lock.json ./
COPY packages ./packages
RUN npm ci --no-audit --no-fund
RUN npm run build -w @quorum/web

FROM base AS app
ENV NODE_ENV=production HOST=0.0.0.0 PORT=3000
COPY --from=build /app/packages/web/package.json ./package.json
COPY --from=build /app/packages/web/build ./build
USER node
EXPOSE 3000
HEALTHCHECK --interval=10s --timeout=3s --start-period=10s --retries=3 \
  CMD wget -qO- http://127.0.0.1:3000/health > /dev/null || exit 1
CMD ["node", "build"]

FROM base AS worker
ENV NODE_ENV=production QUORUM_WORKER_BATTEMENT=/tmp/quorum-worker-battement
# Le worker s'exécute en TypeScript natif : il garde la disposition des workspaces pour résoudre
# @quorum/crypto (lien node_modules vers packages/crypto, hors node_modules une fois résolu).
RUN mkdir -p node_modules/@quorum && ln -s ../../packages/crypto node_modules/@quorum/crypto
COPY packages/crypto/package.json ./packages/crypto/package.json
COPY packages/crypto/src ./packages/crypto/src
COPY packages/worker/package.json ./packages/worker/package.json
COPY packages/worker/src ./packages/worker/src
COPY packages/worker/bin ./packages/worker/bin
WORKDIR /app/packages/worker
USER node
HEALTHCHECK --interval=10s --timeout=3s --start-period=10s --retries=3 \
  CMD ["node", "bin/healthcheck.ts"]
CMD ["node", "bin/worker.ts"]
