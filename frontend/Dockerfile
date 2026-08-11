### Stage 1 — build the React app
FROM node:20-bookworm-slim AS builder
WORKDIR /app

COPY package.json ./
RUN npm install

COPY . .

# VITE_API_URL is baked into the JS bundle at build time.
# When using Docker Compose the nginx proxy handles /api → backend,
# so this is set to the relative path /api (no host needed).
# For external deployments (Vercel etc.) set VITE_API_URL to the full backend URL.
ARG VITE_API_URL=/api
ENV VITE_API_URL=${VITE_API_URL}

RUN npm run build

### Stage 2 — serve with Nginx
FROM nginx:1.27-alpine AS runtime

# Install gettext for envsubst (replaces ${BACKEND_PORT} in nginx.conf at runtime)
RUN apk add --no-cache gettext

# Copy the nginx config template — it contains ${BACKEND_PORT} placeholder
COPY nginx.conf /etc/nginx/templates/default.conf.template

# Copy the built React app
COPY --from=builder /app/dist /usr/share/nginx/html

EXPOSE 80

# envsubst replaces ${BACKEND_PORT} with the actual value before nginx starts.
# Fallback to 4000 if BACKEND_PORT is not set.
CMD ["/bin/sh", "-c", \
  "export BACKEND_PORT=${BACKEND_PORT:-4000} && \
   envsubst '${BACKEND_PORT}' < /etc/nginx/templates/default.conf.template \
   > /etc/nginx/conf.d/default.conf && \
   nginx -g 'daemon off;'"]
