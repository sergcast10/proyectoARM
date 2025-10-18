# 🧱 Etapa 1: Build del frontend con Vite
FROM node:20 AS builder

WORKDIR /app

# ✅ Copia lockfile y dependencias
COPY ./package*.json ./
RUN npm ci --prefer-offline

# ✅ Copia el resto del código
COPY . ./

# ✅ Build en modo producción con Vite
RUN npm run build

# 🧱 Etapa 2: Imagen final con servidor estático
FROM node:20 AS runner

WORKDIR /app

# ✅ Instala servidor estático
RUN npm install -g serve

# ✅ Copia solo el build generado
COPY --from=builder /app/dist ./dist

# ✅ Limpieza defensiva
RUN rm -rf /app/node_modules

EXPOSE 5200

# ✅ Comando de arranque
CMD ["serve", "dist"]

# --- Etapa comentada: producción con Nginx ---
# FROM nginx:stable-alpine AS prod

# # ✅ Instala herramientas para healthcheck
# RUN apk add --no-cache curl netcat-openbsd

# # ✅ Copia configuración de Nginx
# COPY nginx.conf /etc/nginx/nginx.conf

# # ✅ Copia el build generado por Vite
# COPY --from=dev /app/dist /usr/share/nginx/html

# EXPOSE 80
# CMD ["nginx", "-g", "daemon off;"]