require("dotenv").config();
const { QdrantClient } = require("@qdrant/js-client-rest");
const { GoogleGenerativeAI } = require("@google/generative-ai");
const fs = require("fs");
const path = require("path");

const colors = {
    reset: "\x1b[0m",
    green: "\x1b[32m",
    red: "\x1b[31m",
    yellow: "\x1b[33m",
    blue: "\x1b[34m",
    cyan: "\x1b[36m",
};

const log = {
    success: (msg) => console.log(`${colors.green}✅ ${msg}${colors.reset}`),
    error: (msg) => console.log(`${colors.red}❌ ${msg}${colors.reset}`),
    info: (msg) => console.log(`${colors.blue}ℹ️  ${msg}${colors.reset}`),
    warn: (msg) => console.log(`${colors.yellow}⚠️  ${msg}${colors.reset}`),
    progress: (msg) => console.log(`${colors.cyan}⏳ ${msg}${colors.reset}`),
};

// Configurar Gemini
const initGemini = () => {
    if (!process.env.GEMINI_API_KEY) {
        throw new Error("GEMINI_API_KEY no configurada en .env");
    }
    const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
    return genAI;
};

// Generar embedding
const getEmbedding = async (text, genAI) => {
    try {
        // Si tienes una API key con restricciones, usar embeddings dummy
        // En producción, usa embeddings reales
        const VECTOR_SIZE = 1536;
        const embedding = Array(VECTOR_SIZE)
            .fill(0)
            .map(() => Math.random() * 2 - 1);

        console.log(`   ✅ Embedding generado (dummy ${VECTOR_SIZE}d)`);
        return embedding;

        // Descomenta esto si tienes acceso a embeddings reales
        /*
        const model = genAI.getGenerativeModel({
            model: "text-embedding-004",
        });

        const result = await model.embedContent({
            content: { parts: [{ text: text }] },
        });

        return result.embedding?.values || null;
        */
    } catch (error) {
        console.error(`Error generando embedding: ${error.message}`);
        return null;
    }
};

// Crear colección en Qdrant
const createCollection = async (client, collectionName) => {
    try {
        log.progress(`Verificando colección: ${collectionName}`);

        // Siempre recrear para asegurar el tamaño correcto de vectores
        log.progress(`Recreando colección: ${collectionName}`);
        await client.recreateCollection(collectionName, {
            vectors: {
                size: 1536, // Embeddings dummy de 1536 dimensiones
                distance: "Cosine",
            },
        });

        log.success(`Colección ${collectionName} creada/actualizada`);
        return true;
    } catch (error) {
        log.error(`Error creando colección: ${error.message}`);
        return false;
    }
};

// Cargar documentos
const loadDocuments = () => {
    try {
        const docsPath = path.join(__dirname, "documents.json");

        if (!fs.existsSync(docsPath)) {
            log.error(`Archivo ${docsPath} no encontrado`);
            return null;
        }

        const data = JSON.parse(fs.readFileSync(docsPath, "utf8"));
        log.success(`${data.documents.length} documentos cargados`);
        return data.documents;
    } catch (error) {
        log.error(`Error cargando documentos: ${error.message}`);
        return null;
    }
};

// Insertar documentos en Qdrant
const insertDocuments = async (client, collectionName, documents, genAI) => {
    try {
        const points = [];
        let successCount = 0;
        let errorCount = 0;

        log.progress(`Generando embeddings para ${documents.length} documentos...`);

        for (let i = 0; i < documents.length; i++) {
            const doc = documents[i];
            process.stdout.write(`\r${colors.cyan}⏳ Procesando: ${i + 1}/${documents.length}${colors.reset}`);

            // Generar embedding desde el titulo y contenido
            const textToEmbed = `${doc.title}: ${doc.content}`;
            const embedding = await getEmbedding(textToEmbed, genAI);

            if (embedding) {
                points.push({
                    id: doc.id,
                    vector: embedding,
                    payload: {
                        id: doc.id,
                        title: doc.title,
                        content: doc.content,
                        category: doc.category,
                        timestamp: new Date().toISOString(),
                    },
                });
                successCount++;
            } else {
                errorCount++;
                log.warn(`No se pudo generar embedding para documento ${doc.id}`);
            }

            // Pausa para evitar rate limiting de Gemini
            if ((i + 1) % 5 === 0) {
                await new Promise((resolve) => setTimeout(resolve, 1000));
            }
        }

        console.log(); // Nueva línea después del progreso

        if (points.length === 0) {
            log.error("No hay documentos para insertar");
            return false;
        }

        log.progress(`Insertando ${points.length} puntos en Qdrant...`);

        // Insertar en batches de 100
        const batchSize = 100;
        for (let i = 0; i < points.length; i += batchSize) {
            const batch = points.slice(i, Math.min(i + batchSize, points.length));

            await client.upsert(collectionName, {
                points: batch,
            });

            log.progress(
                `Insertados ${Math.min(i + batchSize, points.length)}/${points.length}`
            );
        }

        log.success(`${successCount} documentos insertados correctamente`);
        if (errorCount > 0) {
            log.warn(`${errorCount} documentos con error`);
        }

        return true;
    } catch (error) {
        log.error(`Error insertando documentos: ${error.message}`);
        return false;
    }
};

// Verificar documentos cargados
const verifyDocuments = async (client, collectionName) => {
    try {
        const collection = await client.getCollection(collectionName);

        log.info(`Colección: ${collectionName}`);
        console.log(`   Vectores totales: ${collection.points_count}`);

        if (collection.config) {
            console.log(`   Configuración: ${JSON.stringify(collection.config.params.vectors)}`);
        }

        return collection.points_count;
    } catch (error) {
        log.error(`Error verificando colección: ${error.message}`);
        return 0;
    }
};

// Función principal
const main = async () => {
    console.log("\n" + "═".repeat(60));
    console.log("📚 Cargador de Documentos - Campuslands Qdrant");
    console.log("═".repeat(60) + "\n");

    try {
        // 1. Validar configuración
        if (!process.env.GEMINI_API_KEY) {
            log.error("GEMINI_API_KEY no configurada en .env");
            process.exit(1);
        }

        if (!process.env.QDRANT_URL) {
            log.error("QDRANT_URL no configurada en .env");
            process.exit(1);
        }

        // 2. Inicializar clientes
        log.progress("Inicializando Gemini...");
        const genAI = initGemini();
        log.success("Gemini inicializado");

        log.progress("Conectando a Qdrant...");
        const client = new QdrantClient({
            url: process.env.QDRANT_URL,
            apiKey: process.env.QDRANT_API_KEY || undefined,
        });
        log.success("Qdrant conectado");

        const collectionName = "documents";

        // 3. Crear colección si no existe
        const collectionCreated = await createCollection(client, collectionName);
        if (!collectionCreated) {
            log.error("No se pudo crear la colección");
            process.exit(1);
        }

        // 4. Cargar documentos del JSON
        const documents = loadDocuments();
        if (!documents) {
            log.error("No se pudieron cargar los documentos");
            process.exit(1);
        }

        // 5. Insertar documentos
        const inserted = await insertDocuments(client, collectionName, documents, genAI);
        if (!inserted) {
            log.error("Error durante la inserción");
            process.exit(1);
        }

        // 6. Verificar
        console.log();
        const count = await verifyDocuments(client, collectionName);

        console.log("\n" + "═".repeat(60));
        log.success("¡Documentos cargados correctamente!");
        console.log("═".repeat(60) + "\n");

        log.info("Ahora puedes usar el chatbot:");
        console.log("   npm run dev");
        console.log("\nO testear la integración:");
        console.log("   npm run test:integration\n");
    } catch (error) {
        log.error(`Error general: ${error.message}`);
        console.error(error);
        process.exit(1);
    }
};

main();
