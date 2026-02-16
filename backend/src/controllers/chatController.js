const { chatWithGeminiQdrant } = require("../services/geminiService");
const { callN8nWorkflow } = require("../services/n8nService");

const chat = async (req, res) => {
    try {
        const { message, model = "gemini-2.5-flash", mode } = req.body;

        // Validar mensaje
        if (!message || typeof message !== "string" || message.trim().length === 0) {
            return res.status(400).json({
                success: false,
                error: "El mensaje es requerido y debe ser una cadena de texto válida"
            });
        }

        // Determinar qué servicio usar
        const chatMode = mode || process.env.CHAT_MODE || "gemini-qdrant";

        console.log(`📨 Mensaje recibido | Modo: ${chatMode} | Modelo: ${model}`);
        console.log(`Contenido: ${message.substring(0, 50)}...`);

        let response;

        if (chatMode === "n8n") {
            response = await callN8nWorkflow(message, model);
        } else if (chatMode === "gemini-qdrant") {
            response = await chatWithGeminiQdrant(message, model);
        } else {
            return res.status(400).json({
                success: false,
                error: `Modo de chat no reconocido: ${chatMode}`
            });
        }

        // Log de respuesta
        if (response.success) {
            console.log(`✅ Respuesta exitosa de ${response.source}`);
        } else {
            console.log(`❌ Error en ${response.source}: ${response.error}`);
        }

        return res.status(response.success ? 200 : 500).json(response);
    } catch (error) {
        console.error("❌ Error en chat controller:", error);
        return res.status(500).json({
            success: false,
            error: "Error procesando el mensaje. Por favor intenta nuevamente."
        });
    }
};

module.exports = { chat };
