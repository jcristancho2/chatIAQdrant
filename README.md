# Chatbot Campuslands - IA Qdrant

Sistema de chat inteligente con integración a Gemini y Qdrant, con opción de usar un workflow n8n.

## 🚀 Características

- ✅ Chat en tiempo real con Gemini
- ✅ Búsqueda de contexto en Qdrant
- ✅ Integración con workflows n8n
- ✅ Interfaz moderna y responsiva
- ✅ Historial de chat persistente (localStorage)
- ✅ Selección dinámica de modelos
- ✅ Soporte para dos modos de operación

## 📋 Requisitos

- Node.js v16+
- npm o yarn
- Claves API de Gemini (para modo Gemini+Qdrant)
- Instancia de Qdrant (opcional)
- Webhook n8n configurado (para modo n8n)

## 🛠️ Instalación

### 1. Clonar o descargar el proyecto

```bash
cd chatIAQdrant
```

### 2. Instalar dependencias

#### Backend

```bash
cd backend
npm install
```

#### Frontend

```bash
cd frontend
npm install
```

### 3. Configurar variables de entorno

En la raíz del proyecto, crear `.env` basándose en `.env.example`:

```bash
cp .env.example .env
```

Edita `.env` con tus configuraciones:

```bash
# Backend PORT
PORT=3000

# Gemini Configuration
# Obtener en: https://aistudio.google.com/
GEMINI_API_KEY=tu_api_key_aqui

# Qdrant Configuration
# Local: http://localhost:6333
# Cloud: https://[url-cloud]:6333
QDRANT_URL=http://localhost:6333
QDRANT_API_KEY=

# n8n Configuration
N8N_WEBHOOK_URL=

# Chat Mode: 'gemini-qdrant' o 'n8n'
CHAT_MODE=gemini-qdrant
```

📖 **Ver [SETUP_GUIDE.md](SETUP_GUIDE.md) para instrucciones detalladas**

## 🚀 Iniciar el proyecto

### Test de Integración (RECOMENDADO PRIMERO)

Antes de correr el servidor, verifica que todo esté configurado:

```bash
cd backend
npm run test:integration
```

Este script testea:

- ✅ Conexión a Google Gemini
- ✅ Generación de embeddings
- ✅ Conexión a Qdrant
- ✅ Estado general del sistema

### Ejecutar en desarrollo

#### Opción 1: Ejecutar en terminales separadas

```bash
# Terminal 1 - Backend
cd backend
npm run dev

# Terminal 2 - Frontend
cd frontend
npm run dev
```

#### Opción 2: Usar el script incluido

```bash
chmod +x scripts/dev.sh
./scripts/dev.sh
```

## 🌐 Acceso

- **Frontend**: http://localhost:5173
- **Backend API**: http://localhost:3000
- **API Health**: http://localhost:3000/api/health

## 🎛️ Modos de Operación

### Modo 1: Gemini + Qdrant

- Usa Google Gemini para generar respuestas
- Busca contexto en Qdrant antes de responder
- Configurar `CHAT_MODE=gemini-qdrant` en `.env`

### Modo 2: n8n Workflow

- Envía todos los mensajes a un workflow n8n configurado
- Útil para lógicas complejas o integraciones personalizadas
- Configurar `CHAT_MODE=n8n` en `.env`

## 🔧 Configuración de Gemini

### Obtener API Key

1. Ir a [Google AI Studio](https://aistudio.google.com/)
2. Click en "Get API Key"
3. Seleccionar o crear proyecto
4. Copiar la key y agregarla a `.env`

### Modelos disponibles

- `gemini-2.5-flash` (recomendado - rápido y eficiente)
- `gemini-1.5-pro` (más potente pero más lento)

## 🔐 Configuración de Qdrant

### Opción 1: Instancia local con Docker

```bash
docker run -p 6333:6333 qdrant/qdrant
```

### Opción 2: Cloud

- Crear cuenta en [Qdrant Cloud](https://cloud.qdrant.io/)
- Obtener URL y API key
- Configurar en `.env`

## 📦 Estructura del Proyecto

```
chatIAQdrant/
├── backend/
│   ├── src/
│   │   ├── config/          # Configuraciones (Gemini, Qdrant, env)
│   │   ├── controllers/     # Controladores
│   │   ├── modules/         # Módulos (health, chat)
│   │   ├── services/        # Servicios (Gemini, n8n)
│   │   ├── routes/          # Rutas de API
│   │   ├── app.js          # App Express
│   │   └── server.js       # Servidor
│   ├── package.json
│   └── .env
├── frontend/
│   ├── public/
│   │   ├── app.js          # Lógica del chat
│   │   ├── index.html      # HTML
│   │   ├── styles.css      # Estilos
│   │   └── image/          # Imágenes
│   ├── server.js           # Servidor frontend
│   └── package.json
├── scripts/
│   └── dev.sh              # Script para desarrollo
├── .env                    # Variables de entorno
└── README.md               # Este archivo
```

## 📄 Licencia

ISC


**¿Necesitas ayuda?** Revisa los logs de la consola o contacta al equipo de desarrollo.
