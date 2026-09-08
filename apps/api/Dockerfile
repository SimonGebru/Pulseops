FROM node:22-bookworm-slim AS builder

WORKDIR /app

COPY . .

RUN npm ci

RUN npm run generate --workspace=@pulseops/database
RUN npm run build --workspace=@pulseops/database
RUN npm run build --workspace=@pulseops/monitoring
RUN npm run build --workspace=api

RUN npm prune --omit=dev


FROM node:22-bookworm-slim AS runner

WORKDIR /app

ENV NODE_ENV=production

# Prisma needs OpenSSL inside the runtime container
RUN apt-get update \
    && apt-get install -y --no-install-recommends openssl \
    && rm -rf /var/lib/apt/lists/*

COPY --from=builder /app/node_modules ./node_modules

COPY --from=builder /app/apps/api/package.json ./apps/api/package.json
COPY --from=builder /app/apps/api/dist ./apps/api/dist

# Prisma production migration files
COPY --from=builder /app/apps/api/prisma.config.ts ./apps/api/prisma.config.ts
COPY --from=builder /app/apps/api/prisma ./apps/api/prisma
COPY --from=builder /app/packages/database/prisma ./packages/database/prisma

COPY --from=builder /app/packages/database/package.json ./packages/database/package.json
COPY --from=builder /app/packages/database/dist ./packages/database/dist

COPY --from=builder /app/packages/monitoring/package.json ./packages/monitoring/package.json
COPY --from=builder /app/packages/monitoring/dist ./packages/monitoring/dist

WORKDIR /app/apps/api

CMD ["node", "dist/server.js"]