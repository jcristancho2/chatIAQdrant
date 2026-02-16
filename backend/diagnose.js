#!/bin/bash

require("dotenv").config();
const fs = require("fs");
const path = require("path");
const { GoogleGenerativeAI } = require("@google/generative-ai");
const { QdrantClient } = require("@qdrant/js-client-rest");

const colors = {
    green: "\x1b[32m",
    red: "\x1b[31m",
    yellow: "\x1b[33m",
    blue: "\x1b[34m",
    reset: "\x1b[0m",
};

const checks = {
    passed: 0,
    failed: 0,
    results: [],
};

const check = async (name, fn) => {
    try {
        process.stdout.write(`${colors.blue}⏳ ${name}...${colors.reset} `);
        const result = await fn();
        console.log(`${colors.green}✅${colors.reset}`);
        checks.passed++;
        checks.results.push({ name, status: "✅" });
        return true;
    } catch (error) {
        console.log(`${colors.red}❌${colors.reset}`);
        console.log(`   ${error.message}`);
        checks.failed++;
        checks.results.push({ name, status: "❌", error: error.message });
        return false;
    }
};

const main = async () => {
    console.log("\n" + "═".repeat(60));
    console.log("🔍 DIAGNÓSTICO COMPLETO DEL SISTEMA");
    console.log("═".repeat(60) + "\n");

    // 1. Verificar archivos
    console.log(`${colors.blue}📂 Verificando archivos...${colors.reset}\n`);

    await check(".env existe", () => {
        if (!fs.existsSync(path.join(__dirname, ".env"))) {
            throw new Error(".env no encontrado");
        }
    });

    await check("backend/documents.json", () => {
        const filePath = path.join(__dirname, "backend", "documents.json");
        if (!fs.existsSync(filePath)) throw new Error("No encontrado");
        const data = JSON.parse(fs.readFileSync(filePath, "utf8"));
        if (!data.documents || data.documents.length === 0) {
            throw new Error("Sin documentos en el archivo");
        }
    });

    await check("backend/load-documents.js", () => {
        if (!fs.existsSync(path.join(__dirname, "backend", "load-documents.js"))) {
            throw new Error("No encontrado");
        }
    });

    await check("backend/test-integration.js", () => {
        if (!fs.existsSync(path.join(__dirname, "backend", "test-integration.js"))) {
            throw new Error("No encontrado");
        }
    });

    // 2. Verificar configuración
    console.log(`\n${colors.blue}⚙️  Verificando configuración...${colors.reset}\n`);

    await check("GEMINI_API_KEY configurada", () => {
        if (!process.env.GEMINI_API_KEY) throw new Error("No configurada");
        if (process.env.GEMINI_API_KEY.length < 20) {
            throw new Error("Parece inválida (muy corta)");
        }
    });

    await check("QDRANT_URL configurada", () => {
        if (!process.env.QDRANT_URL) throw new Error("No configurada");
    });

    await check("QDRANT_API_KEY configurada", () => {
        if (!process.env.QDRANT_API_KEY) throw new Error("No configurada");
    });

    // 3. Verificar conectividad
    console.log(`\n${colors.blue}🌐 Verificando conectividad...${colors.reset}\n`);

    await check("Conectar a Gemini", async () => {
        const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
        const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });
        if (!model) throw new Error("No se pudo inicializar modelo");
    });

    await check("Generar embedding", async () => {
        const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
        const model = genAI.getGenerativeModel({ model: "embedding-001" });
        const result = await model.embedContent({
            content: { parts: [{ text: "test" }] },
        });
        if (!result.embedding?.values || result.embedding.values.length === 0) {
            throw new Error("Embedding vacío");
        }
    });

    await check("Conectar a Qdrant", async () => {
        const client = new QdrantClient({
            url: process.env.QDRANT_URL,
            apiKey: process.env.QDRANT_API_KEY,
        });
        const collections = await client.getCollections();
        if (!collections) throw new Error("No se pudo obtener colecciones");
    });

    // 4. Verificar node_modules
    console.log(`\n${colors.blue}📦 Verificando dependencias...${colors.reset}\n`);

    const requiredPackages = [
        "express",
        "dotenv",
        "cors",
        "@google/generative-ai",
        "@qdrant/js-client-rest",
    ];

    for (const pkg of requiredPackages) {
        await check(`Paquete: ${pkg}`, async () => {
            const pkgPath = path.join(
                __dirname,
                "backend",
                "node_modules",
                pkg
            );
            if (!fs.existsSync(pkgPath)) {
                throw new Error("No instalado");
            }
        });
    }

    // 5. Resumen
    console.log("\n" + "═".repeat(60));
    console.log("📊 RESUMEN");
    console.log("═".repeat(60));

    console.log(
        `${colors.green}✅ Pasadas: ${checks.passed}${colors.reset}`
    );
    console.log(`${colors.red}❌ Fallidas: ${checks.failed}${colors.reset}`);

    if (checks.failed > 0) {
        console.log(`\n${colors.red}⚠️  HAY PROBLEMAS:${colors.reset}`);
        checks.results
            .filter((r) => r.status === "❌")
            .forEach((r) => {
                console.log(`\n   ❌ ${r.name}`);
                console.log(`      Error: ${r.error}`);
            });

        console.log(`\n${colors.yellow}💡 SOLUCIONES:${colors.reset}`);
        console.log("   1. Revisa el .env:");
        console.log("      cat .env");
        console.log("   2. Instala dependencias:");
        console.log("      cd backend && npm install");
        console.log("   3. Ejecuta este diagnóstico de nuevo");
        process.exit(1);
    } else {
        console.log(`\n${colors.green}🎉 ¡TODO ESTÁ FUNCIONANDO!${colors.reset}\n`);
        console.log("Próximos pasos:");
        console.log(
            `  1. Cargar documentos: ${colors.blue}npm run load:documents${colors.reset}`
        );
        console.log(`  2. Iniciar backend: ${colors.blue}npm run dev${colors.reset}`);
        console.log(
            `  3. Iniciar frontend: ${colors.blue}cd ../frontend && npm run dev${colors.reset}`
        );
        console.log(
            `\n  Frontend: http://localhost:5173`
        );
        console.log(
            `  Backend: http://localhost:3000${colors.reset}\n`
        );
    }
};

main().catch((error) => {
    console.error(`${colors.red}❌ Error fatal:${colors.reset}`, error);
    process.exit(1);
});
