# =============================================================================
# Stage 1: Build the React/Vite application
# =============================================================================
FROM node:18-alpine AS builder

WORKDIR /app

# Copy dependency manifests first to leverage Docker layer caching.
# If package.json hasn't changed, `npm install` is served from cache.
COPY package.json package-lock.json* ./
RUN npm install

# Copy the rest of the source code and build the production bundle
COPY . .
RUN npm run build

# =============================================================================
# Stage 2: Serve the compiled SPA with Nginx
# =============================================================================
FROM nginx:alpine

# Remove the default Nginx configuration and replace it with our own.
# Our custom config routes all traffic to index.html for SPA routing.
RUN rm /etc/nginx/conf.d/default.conf
COPY nginx.conf /etc/nginx/conf.d/default.conf

# Copy the compiled static assets from the builder stage
COPY --from=builder /app/dist /usr/share/nginx/html

# Copy the SMART on FHIR well-known configuration
COPY smart-configuration.json /usr/share/nginx/html/smart-configuration.json

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
