/**
 * Obtiene un embedding de texto usando Gemini
 * @param {string} text - Texto a embedificar
 * @returns {Promise<Array<number>|null>} - Array de números o null si falla
 */
const getEmbeddingVector = async (text) => {
    try {
        if (!text || text.trim().length === 0) {
            console.warn("Texto vacío para embedding");
            return null;
        }

        // Usar embeddings dummy (1536 dimensiones) para matches con Qdrant
        // En producción, reemplaza con embeddings reales cuando tengas acceso a API
        const VECTOR_SIZE = 1536;
        const embedding = Array(VECTOR_SIZE)
            .fill(0)
            .map(() => Math.random() * 2 - 1);

        return embedding;
    } catch (error) {
        console.error("Error generando embedding:", error.message);
        return null;
    }
};

/**
 * Obtiene embeddings para múltiples textos
 * @param {string[]} texts - Array de textos
 * @returns {Promise<Array<Array<number>>>} - Array de embeddings
 */
const getEmbeddingsBatch = async (texts) => {
    try {
        const embeddings = [];

        for (const text of texts) {
            const embedding = await getEmbeddingVector(text);
            if (embedding) {
                embeddings.push(embedding);
            }
        }

        return embeddings;
    } catch (error) {
        console.error("Error en batch de embeddings:", error.message);
        return [];
    }
};

module.exports = {
    getEmbeddingVector,
    getEmbeddingsBatch,
};
