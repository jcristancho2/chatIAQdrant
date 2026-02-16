#!/bin/bash

# Script para iniciar backend y frontend en paralelo

echo "🚀 Iniciando Chatbot Campuslands..."
echo ""

# Colores
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Verificar que exista Node
if ! command -v node &> /dev/null
then
    echo -e "${RED}❌ Node.js no está instalado${NC}"
    exit 1
fi

# Instalar dependencias si es necesario
echo -e "${YELLOW}📦 Instalando dependencias...${NC}"

if [ ! -d "backend/node_modules" ]; then
    echo "Backend: Instalando..."
    cd backend && npm install && cd ..
fi

if [ ! -d "frontend/node_modules" ]; then
    echo "Frontend: Instalando..."
    cd frontend && npm install && cd ..
fi

# Crear .env si no existe
if [ ! -f ".env" ]; then
    echo -e "${YELLOW}⚠️  Creando archivo .env...${NC}"
    cat > .env << 'EOF'
# Backend PORT
PORT=3000

# Gemini Configuration
GEMINI_API_KEY=tu_api_key_gemini_aqui

# Qdrant Configuration
QDRANT_API_KEY=tu_api_key_qdrant_aqui
QDRANT_URL=http://localhost:6333

# n8n Configuration
N8N_WEBHOOK_URL=tu_url_webhook_n8n_aqui

# Chat Mode: 'gemini-qdrant' o 'n8n'
CHAT_MODE=gemini-qdrant
EOF
    echo -e "${YELLOW}📝 Edita el archivo .env con tus configuraciones${NC}"
fi

echo ""
echo -e "${GREEN}✅ Dependencias listas${NC}"
echo ""
echo -e "${YELLOW}📌 Iniciando servicios...${NC}"
echo ""
echo -e "${GREEN}Backend en: http://localhost:3000${NC}"
echo -e "${GREEN}Frontend en: http://localhost:5173${NC}"
echo ""
echo -e "${YELLOW}Presiona Ctrl+C para detener${NC}"
echo ""

# Iniciar backend y frontend en paralelo
cd backend && npm run dev &
BACKEND_PID=$!

sleep 2

cd ../frontend && npm run dev &
FRONTEND_PID=$!

# Manejar Ctrl+C
trap "kill $BACKEND_PID $FRONTEND_PID" INT

# Esperar a que ambos procesos terminen
wait
