# Base image
FROM node:22-alpine

# ✅ Actualiza paquetes del sistema e instala dependencias requeridas
RUN apk update && apk upgrade --no-cache && apk add --no-cache \
    curl \
    netcat-openbsd \
    chromium \
    nss \
    freetype \
    harfbuzz \
    ca-certificates \
    ttf-freefont

# Set working directory
WORKDIR /app

# ✅ Variables de entorno por defecto (horneadas en la imagen)
ENV NODE_ENV=production \
    PORT=3000 \
    MONGO_URI=mongodb://mongo:27017/dashboardDB \
    FRONTEND_URL=http://localhost:5200 \
    FRONTEND_PRODUCTION_ORIGIN=http://localhost:5200 \
    PUPPETEER_SKIP_CHROMIUM_DOWNLOAD=true \
    PUPPETEER_EXECUTABLE_PATH=/usr/bin/chromium


# Copia dependencias y las instala
COPY package*.json ./
RUN npm install

# Copia el resto del código
COPY . .

# Expone el puerto del backend
EXPOSE 3000

# Comando de inicio
CMD ["node", "server.js"]
