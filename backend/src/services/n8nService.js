const axios = require("axios");

const callN8nWorkflow = async (userMessage, model = "gemini-2.5-flash") => {
    try {
        if (!process.env.N8N_WEBHOOK_URL) {
            return {
                success: false,
                error: "N8N_WEBHOOK_URL no configurada en .env",
                source: "n8n"
            };
        }

        const response = await axios.post(
            process.env.N8N_WEBHOOK_URL,
            {
                message: userMessage,
                model: model,
                timestamp: new Date().toISOString(),
            },
            {
                timeout: 30000, // 30 segundos
                headers: {
                    "Content-Type": "application/json",
                }
            }
        );

        // Extraer el mensaje de la respuesta de n8n
        let message = response.data.message || response.data.reply || response.data;

        // Asegurar que message sea string
        if (typeof message !== "string") {
            message = JSON.stringify(message);
        }

        return {
            success: true,
            message: message.trim(),
            model: model,
            timestamp: new Date().toISOString(),
            source: "n8n"
        };
    } catch (error) {
        console.error("Error llamando a n8n:", error.message);

        // Mensajes de error específicos según el tipo de error
        let errorMsg = error.message;
        if (error.code === "ECONNREFUSED") {
            errorMsg = "No se puede conectar al webhook de n8n. Verifica que n8n esté ejecutándose y que el webhook esté activo.";
        } else if (error.response?.status === 404) {
            errorMsg = "El webhook de n8n no existe o no está registrado. Ejecuta el workflow en n8n para registrarlo.";
        } else if (error.code === "ENOTFOUND") {
            errorMsg = "No se puede resolver el dominio del webhook de n8n. Verifica la URL en tu .env";
        }

        return {
            success: false,
            error: errorMsg,
            source: "n8n"
        };
    }
};

module.exports = {
    callN8nWorkflow,
};
