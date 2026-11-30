# Build from the repository root:
#   docker build -f frontend/Dockerfile \
#     --build-arg VITE_API_URL=http://localhost:5000/api \
#     --build-arg VITE_STRIPE_PUBLISHABLE_KEY=<publishable test key> .

# Stage 1: compile the React application
FROM node:22-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
COPY backend/package.json backend/
COPY frontend/package.json frontend/
RUN npm ci --workspace frontend --include-workspace-root=false
COPY frontend ./frontend
# Public values, written into the JavaScript bundle at build time. Never pass a secret here.
ARG VITE_API_URL
ARG VITE_STRIPE_PUBLISHABLE_KEY
RUN test -n "$VITE_API_URL" && test -n "$VITE_STRIPE_PUBLISHABLE_KEY" \
  || { echo "Set the VITE_API_URL and VITE_STRIPE_PUBLISHABLE_KEY build arguments"; exit 1; }
RUN npm run build --workspace frontend

# Stage 2: serve the static files
FROM nginx:alpine
COPY frontend/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/frontend/dist /usr/share/nginx/html
EXPOSE 80
HEALTHCHECK --interval=10s --timeout=5s CMD wget -qO /dev/null http://127.0.0.1/ || exit 1
