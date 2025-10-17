# Base image
FROM node:22-alpine

# ✅ Instala curl para que el healthcheck funcione
RUN apk add --no-cache curl

# Set working directory
WORKDIR /app

# Copia dependencias y las instala
COPY package*.json ./
RUN npm install

# Copia el resto del código
COPY . .

# Expone el puerto del backend
EXPOSE 3000

# Comando de inicio
CMD ["node", "server.js"]
