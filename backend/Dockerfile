# Build from the repository root (one lockfile for the whole monorepo):
#   docker build -f backend/Dockerfile .

# Stage 1: production dependencies only
FROM node:22-alpine AS deps
WORKDIR /app
COPY package.json package-lock.json ./
COPY backend/package.json backend/
COPY frontend/package.json frontend/
RUN npm ci --omit=dev --workspace backend --include-workspace-root=false

# Stage 2: runtime image
FROM node:22-alpine
ENV NODE_ENV=production
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY --from=deps /app/backend ./backend
COPY backend/src ./backend/src
# Unprivileged user provided by the Node image
USER node
WORKDIR /app/backend
EXPOSE 5000
HEALTHCHECK --interval=10s --timeout=5s --start-period=20s \
  CMD wget -qO /dev/null "http://127.0.0.1:${PORT:-5000}/api/health" || exit 1
CMD ["node", "src/server.js"]
