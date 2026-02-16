const { GoogleGenerativeAI } = require("@google/generative-ai");

let genAI = null;

const initGemini = () => {
    if (!process.env.GEMINI_API_KEY) {
        throw new Error("GEMINI_API_KEY no configurada en .env");
    }
    genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
    console.log("✅ Gemini inicializado");
    return genAI;
};

const getGeminiClient = () => {
    if (!genAI) {
        return initGemini();
    }
    return genAI;
};

const getGeminiModel = (modelName = "gemini-2.5-flash") => {
    const client = getGeminiClient();
    const model = client.getGenerativeModel({ model: modelName });
    return model;
};

// Función para obtener embeddings de texto (para Qdrant)
const getEmbedding = async (text) => {
    try {
        const client = getGeminiClient();
        const model = client.getGenerativeModel({ model: "embedding-001" });

        const result = await model.embedContent(text);
        return result.embedding.values;
    } catch (error) {
        console.error("Error generando embedding:", error.message);
        return null;
    }
};

module.exports = {
    initGemini,
    getGeminiClient,
    getGeminiModel,
    getEmbedding,
};
