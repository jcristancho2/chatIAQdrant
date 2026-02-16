const app = require("./app");
const { PORT } = require("./config/env");
const { initGemini } = require("./config/gemini");
const { initQdrant } = require("./config/qdrant");

const startServer = async () => {
    try {
        // Intentar inicializar Gemini
        try {
            initGemini();
            console.log("✅ Gemini API configurado");
        } catch (error) {
            console.warn("⚠️  Gemini no configurado:", error.message);
        }

        // Intentar inicializar Qdrant
        const qdrantClient = initQdrant();
        if (qdrantClient) {
            console.log("✅ Qdrant conectado");
        } else {
            console.warn("⚠️  Qdrant no disponible (búsqueda deshabilitada)");
        }

        // Iniciar servidor
        app.listen(PORT, () => {
            console.log("");
            console.log("════════════════════════════════════════");
            console.log("🚀 API running on http://localhost:" + PORT);
            console.log("════════════════════════════════════════");
            console.log("");
            console.log("📋 Endpoints disponibles:");
            console.log("   GET  /api/health");
            console.log("   POST /api/chat");
            console.log("");
        });
    } catch (error) {
        console.error("❌ Error iniciando servidor:", error);
        process.exit(1);
    }
};

startServer();
