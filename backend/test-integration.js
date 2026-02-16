require("dotenv").config();
const { QdrantClient } = require("@qdrant/js-client-rest");
const { getGeminiClient, getGeminiModel } = require("./src/config/gemini");
const { getEmbeddingVector } = require("./src/utils/embeddings");

const colors = {
    reset: "\x1b[0m",
    green: "\x1b[32m",
    red: "\x1b[31m",
    yellow: "\x1b[33m",
    blue: "\x1b[34m",
};

const log = {
    success: (msg) => console.log(`${colors.green}✅ ${msg}${colors.reset}`),
    error: (msg) => console.log(`${colors.red}❌ ${msg}${colors.reset}`),
    info: (msg) => console.log(`${colors.blue}ℹ️  ${msg}${colors.reset}`),
    warn: (msg) => console.log(`${colors.yellow}⚠️  ${msg}${colors.reset}`),
};

async function testGemini() {
    console.log("\n" + "=".repeat(50));
    console.log("🧪 Testeando Gemini");
    console.log("=".repeat(50));

    try {
        if (!process.env.GEMINI_API_KEY) {
            log.error("GEMINI_API_KEY no configurada en .env");
            return false;
        }

        const client = getGeminiClient();
        log.success("Cliente Gemini inicializado");

        const model = getGeminiModel("gemini-2.5-flash");
        log.success("Modelo Gemini cargado");

        log.info("Generando respuesta de prueba...");
        const response = await model.generateContent("¿Eres un asistente de IA?");
        const text = await response.response.text();

        log.success("Respuesta recibida:");
        console.log(`   "${text.substring(0, 100)}..."\n`);

        return true;
    } catch (error) {
        log.error(`Gemini: ${error.message}`);
        return false;
    }
}

async function testEmbeddings() {
    console.log("\n" + "=".repeat(50));
    console.log("🧪 Testeando Embeddings");
    console.log("=".repeat(50));

    try {
        if (!process.env.GEMINI_API_KEY) {
            log.error("GEMINI_API_KEY no configurada");
            return false;
        }

        log.info("Generando embedding para 'hola mundo'...");
        const model = genAI.getGenerativeModel({
            model: "text-embedding-004",
        });
        const embedding = await model.embedContent({
            content: { parts: [{ text: "hola mundo" }] },
        });
        const result = embedding.embedding?.values;

        if (!embedding || !Array.isArray(embedding)) {
            log.error("Embedding inválido");
            return false;
        }

        log.success("Embedding generado correctamente");
        console.log(`   Dimensiones: ${embedding.length}`);
        console.log(`   Primeros 5 valores: [${embedding.slice(0, 5).map(v => v.toFixed(4)).join(', ')}, ...]\n`);

        return true;
    } catch (error) {
        log.error(`Embeddings: ${error.message}`);
        return false;
    }
}

async function testQdrant() {
    console.log("\n" + "=".repeat(50));
    console.log("🧪 Testeando Qdrant");
    console.log("=".repeat(50));

    try {
        if (!process.env.QDRANT_URL) {
            log.warn("QDRANT_URL no configurada");
            return false;
        }

        const client = new QdrantClient({
            url: process.env.QDRANT_URL,
            apiKey: process.env.QDRANT_API_KEY || undefined,
        });

        log.info("Conectando a Qdrant...");
        const collections = await client.getCollections();

        log.success("Conexión a Qdrant exitosa");
        console.log(`   Colecciones disponibles: ${collections.collections?.length || 0}`);

        if (collections.collections && collections.collections.length > 0) {
            console.log("   Nombres:");
            collections.collections.forEach((col) => {
                console.log(`     - ${col.name}`);
            });
        } else {
            log.warn("   No hay colecciones. Crea una con:");
            console.log("   curl -X PUT 'http://localhost:6333/collections/documents' \\");
            console.log("     -H 'Content-Type: application/json' -d '{\"vectors\":{\"size\":768,\"distance\":\"Cosine\"}}'");
        }
        console.log();

        return true;
    } catch (error) {
        log.error(`Qdrant: ${error.message}`);
        log.info("Soluciones:");
        console.log("   1. Si usas Docker, inicia Qdrant con:");
        console.log("      docker run -p 6333:6333 qdrant/qdrant");
        console.log("   2. Verifica la URL en .env");
        console.log("   3. Si usas Qdrant Cloud, copia la URL correcta\n");
        return false;
    }
}

async function runTests() {
    console.log("\n");
    console.log("╔" + "=".repeat(48) + "╗");
    console.log("║" + " ".repeat(15) + "🚀 TEST SUITE CAMPUSLANDS" + " ".repeat(9) + "║");
    console.log("╚" + "=".repeat(48) + "╝");

    const results = {};

    results.gemini = await testGemini();
    results.embeddings = await testEmbeddings();
    results.qdrant = await testQdrant();

    console.log("\n" + "=".repeat(50));
    console.log("📊 Resultados");
    console.log("=".repeat(50));

    const stats = {
        passed: Object.values(results).filter(v => v === true).length,
        failed: Object.values(results).filter(v => v === false).length,
    };

    Object.entries(results).forEach(([name, passed]) => {
        const status = passed ? "✅ PASS" : "❌ FAIL";
        console.log(`${status} - ${name}`);
    });

    console.log("\n" + "=".repeat(50));
    console.log(`Resultado: ${stats.passed}/${Object.keys(results).length} pruebas pasadas`);
    console.log("=".repeat(50) + "\n");

    if (stats.failed > 0) {
        log.warn("Revisa los errores arriba y actualiza .env según sea necesario");
    } else {
        log.success("¡Todo está configurado correctamente! Puedes correr el servidor con: npm run dev");
    }
}

runTests().catch(console.error);
