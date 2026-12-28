# 🧱 Imagen final con Nginx sirviendo el build de producción
FROM nginx:alpine

# ✅ Actualiza todos los paquetes del sistema base e instala herramientas para healthcheck
RUN apk update && apk upgrade --no-cache && apk add --no-cache curl

# ✅ Copia configuración de Nginx
COPY nginx.conf /etc/nginx/conf.d/default.conf

# ✅ Copia el build generado por Vite
COPY dist /usr/share/nginx/html

EXPOSE 80

# ✅ Comando de arranque
CMD ["nginx", "-g", "daemon off;"]

