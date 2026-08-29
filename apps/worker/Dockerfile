FROM node:22-bookworm-slim AS builder

WORKDIR /app

COPY . .

RUN npm ci

RUN npm run generate --workspace=@pulseops/database
RUN npm run build --workspace=@pulseops/database
RUN npm run build --workspace=@pulseops/monitoring
RUN npm run build --workspace=worker

RUN npm prune --omit=dev


FROM node:22-bookworm-slim AS runner

WORKDIR /app

ENV NODE_ENV=production

COPY --from=builder /app/node_modules ./node_modules

COPY --from=builder /app/apps/worker/package.json ./apps/worker/package.json
COPY --from=builder /app/apps/worker/dist ./apps/worker/dist

COPY --from=builder /app/packages/database/package.json ./packages/database/package.json
COPY --from=builder /app/packages/database/dist ./packages/database/dist
COPY --from=builder /app/packages/monitoring/package.json ./packages/monitoring/package.json
COPY --from=builder /app/packages/monitoring/dist ./packages/monitoring/dist

WORKDIR /app/apps/worker

CMD ["node", "dist/index.js"]