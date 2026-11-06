# Ảnh Docker cho web: build React (Vite) rồi phục vụ bằng Caddy. Caddy còn chuyển các lời gọi /api sang API Gateway
# và tự xin chứng chỉ HTTPS (Let's Encrypt) khi SITE_ADDRESS là tên miền thật. Xem frontend/Caddyfile.

FROM node:22-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM caddy:2.8.4-alpine
COPY Caddyfile /etc/caddy/Caddyfile
COPY --from=build /app/dist /srv
