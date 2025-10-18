#!/bin/bash

echo "🔍 Validando variables requeridas..."

REQUIRED_VARS=(
  VITE_API_URL
  JWT_SECRET
  PORT_BACKEND
  PORT_FRONTEND
  MONGO_URI
  MONGO_URI_PORT
)

for var in "${REQUIRED_VARS[@]}"; do
  if ! grep -q "^$var=" ../.env; then
    echo "❌ Falta la variable $var en .env raíz"
    MISSING=true
  fi
done

if [ "$MISSING" = true ]; then
  echo "🚫 Corrige las variables faltantes antes de levantar el stack"
  exit 1
else
  echo "✅ Todas las variables requeridas están presentes"
fi