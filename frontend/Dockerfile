# 🧱 Etapa 1: Build del frontend con Vite
FROM node:20-alpine AS builder

# Argumentos para el build de Vite
ARG VITE_API_URL
ARG VITE_PORT

ENV VITE_API_URL=$VITE_API_URL
ENV VITE_PORT=$VITE_PORT

WORKDIR /app

# ✅ Copia lockfile y dependencias
COPY ./package*.json ./
RUN npm ci --prefer-offline

# ✅ Copia el resto del código
COPY . ./

# ✅ Build en modo producción con Vite
RUN npm run build

# 🧱 Etapa 2: Imagen final con Nginx
FROM nginx:stable-alpine AS runner

# ✅ Instala herramientas para healthcheck
RUN apk add --no-cache curl

# ✅ Copia configuración de Nginx (asegúrate de que el archivo existe)
COPY nginx.conf /etc/nginx/conf.d/default.conf

# ✅ Copia el build generado por Vite
COPY --from=builder /app/dist /usr/share/nginx/html

EXPOSE 80

# ✅ Comando de arranque
CMD ["nginx", "-g", "daemon off;"]
