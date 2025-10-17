# Etapa 1: Build con Node.js 22
FROM node:22-alpine AS builder

WORKDIR /app

# Copiar dependencias y limpiar entorno
COPY package*.json ./
RUN rm -rf node_modules package-lock.json && npm install

# Copiar el resto del código y compilar
COPY . .
RUN rm -rf node_modules package-lock.json && npm install && npm run build

# Etapa 2: Servir con Nginx
FROM nginx:stable-alpine

# ✅ Instala curl para que el healthcheck funcione (opcional)
RUN apk add --no-cache curl
RUN apk add --no-cache netcat-openbsd

# Copia la configuración de Nginx
COPY nginx.conf /etc/nginx/nginx.conf

# ✅ Copia el build generado por Vite
COPY --from=builder /app/dist /usr/share/nginx/html

EXPOSE 5200
CMD ["nginx", "-g", "daemon off;"]