# Base image
FROM node:22-alpine

# ✅ Instala curl y netcat para que el healthcheck funcione
RUN apk add --no-cache curl netcat-openbsd

# Set working directory
WORKDIR /app

# ✅ Variables de entorno por defecto (horneadas en la imagen)
ENV NODE_ENV=production \
    PORT=3000 \
    MONGO_URI=mongodb://mongo:27017/dashboardDB \
    JWT_SECRET="" \
    SESSION_SECRET="" \
    MACHINE_API_KEY="" \
    WHO_CLIENT_ID="" \
    WHO_CLIENT_SECRET="" \
    GEMINI_API_KEY="" \
    FRONTEND_URL=http://localhost:5200 \
    FRONTEND_PRODUCTION_ORIGIN=http://localhost:5200 \
    FACTURAPI_KEY=""

# Copia dependencias y las instala
COPY package*.json ./
RUN npm install

# Copia el resto del código
COPY . .

# Expone el puerto del backend
EXPOSE 3000

# Comando de inicio (crea el usuario admin y luego inicia el servidor)
CMD ["sh", "-c", "node scripts/createAdmin.js && node server.js"]
