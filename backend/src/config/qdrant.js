const { QdrantClient } = require("@qdrant/js-client-rest");

let qdrantClient = null;

const initQdrant = () => {
    try {
        if (!process.env.QDRANT_URL) {
            console.warn("QDRANT_URL no configurada");
            return null;
        }

        qdrantClient = new QdrantClient({
            url: process.env.QDRANT_URL,
            apiKey: process.env.QDRANT_API_KEY || undefined,
        });

        console.log("✅ Qdrant cliente inicializado");
        return qdrantClient;
    } catch (error) {
        console.error("Error inicializando Qdrant:", error.message);
        return null;
    }
};

const getQdrantClient = () => {
    if (!qdrantClient) {
        return initQdrant();
    }
    return qdrantClient;
};

const searchInQdrant = async (vectorQuery, collectionName = "documents", limit = 5) => {
    try {
        const client = getQdrantClient();

        if (!client) {
            console.warn("Cliente Qdrant no disponible, saltando búsqueda");
            return [];
        }

        // Validar que el vector sea un array de números
        if (!Array.isArray(vectorQuery) || vectorQuery.length === 0) {
            console.warn("Vector inválido para búsqueda en Qdrant");
            return [];
        }

        const results = await client.search(collectionName, {
            vector: vectorQuery,
            limit: limit,
            with_payload: true,
            with_vectors: false,
        });

        return results || [];
    } catch (error) {
        console.error("Error buscando en Qdrant:", error.message);
        return [];
    }
};

const getCollections = async () => {
    try {
        const client = getQdrantClient();

        if (!client) {
            return [];
        }

        const result = await client.getCollections();
        return result.collections || [];
    } catch (error) {
        console.error("Error obteniendo colecciones de Qdrant:", error.message);
        return [];
    }
};

module.exports = {
    initQdrant,
    getQdrantClient,
    searchInQdrant,
    getCollections,
};
