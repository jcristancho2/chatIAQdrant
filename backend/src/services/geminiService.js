const { getGeminiModel } = require("../config/gemini");
const { searchInQdrant } = require("../config/qdrant");
const { getEmbeddingVector } = require("../utils/embeddings");

const chatWithGeminiQdrant = async (userMessage, model = "gemini-2.5-flash") => {
    try {
        // Generar embedding del mensaje para búsqueda en Qdrant
        const embedding = await getEmbeddingVector(userMessage);
        let context = [];

        // Buscar contexto en Qdrant si tenemos embedding
        if (embedding && Array.isArray(embedding)) {
            context = await searchInQdrant(embedding, "documents", 5);
        } else {
            console.warn("No se pudo generar embedding para búsqueda en Qdrant");
        }

        const geminiModel = getGeminiModel(model);

        // Construir contexto útil
        const contextText = context.length > 0
            ? `📚 Contexto relevante encontrado:\\n${context.map((c, i) => {
                const payload = c.payload || {};
                const content = payload.content || payload.text || JSON.stringify(payload).substring(0, 100);
                return `${i + 1}. ${content}`;
            }).join("\\n")}`
            : "No hay contexto adicional disponible.";

        // Construir el prompt con contexto
        const systemPrompt = `Eres un asistente de Campuslands amable y profesional.
Tu objetivo es ayudar a los estudiantes y usuarios de la plataforma.

${contextText}

Instrucciones:
- Responde de forma clara, concisa y profesional
- Si el contexto es relevante, úsalo para dar respuestas más precisas
- Si no tienes información, sé honesto al respecto
- Mantén un tono amable y servicial`;

        const response = await geminiModel.generateContent({
            contents: [
                {
                    role: "user",
                    parts: [{ text: systemPrompt }]
                },
                {
                    role: "user",
                    parts: [{ text: userMessage }]
                }
            ]
        });

        const reply = await response.response.text();

        return {
            success: true,
            message: reply,
            model: model,
            timestamp: new Date().toISOString(),
            source: "gemini-qdrant",
            contextFound: context.length > 0,
            contextCount: context.length
        };
    } catch (error) {
        console.error("Error en chatWithGeminiQdrant:", error);
        return {
            success: false,
            error: error.message,
            source: "gemini-qdrant"
        };
    }
};

module.exports = {
    chatWithGeminiQdrant,
};
