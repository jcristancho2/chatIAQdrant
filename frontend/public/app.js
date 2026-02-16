// ===============================
// Configuración
// ===============================
const API_BASE_URL = "http://localhost:3000/api";
const STORAGE_KEY = "chatHistory";

// ===============================
// Estado de la aplicación
// ===============================
let chatHistory = [];
let currentMode = "gemini-qdrant";
let currentModel = "gemini-2.5-flash";

// ===============================
// Elementos del DOM
// ===============================
const messagesContainer = document.getElementById("messages");
const promptInput = document.getElementById("prompt");
const sendBtn = document.getElementById("sendBtn");
const clearChatBtn = document.getElementById("clearChatBtn");
const modelSelect = document.getElementById("modelSelect");
const modeSelect = document.getElementById("modeSelect");
const composer = document.getElementById("composer");
const loadingIndicator = document.getElementById("loading");

// ===============================
// Inicializar aplicación
// ===============================
document.addEventListener("DOMContentLoaded", () => {
    loadChatHistory();
    setupEventListeners();
    renderMessages();
});

// ===============================
// Event Listeners
// ===============================
function setupEventListeners() {
    composer.addEventListener("submit", handleSendMessage);
    clearChatBtn.addEventListener("click", handleClearChat);

    modelSelect.addEventListener("change", (e) => {
        currentModel = e.target.value;
    });

    modeSelect.addEventListener("change", (e) => {
        currentMode = e.target.value;
    });

    // Ctrl + Enter para enviar
    promptInput.addEventListener("keydown", (e) => {
        if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
            handleSendMessage(e);
        }
    });

    promptInput.addEventListener("input", autoResizeTextarea);
}

// ===============================
// Normalizador de respuesta IA
// ===============================
function extractAssistantMessage(data) {
    if (!data) return "Respuesta vacía del servidor.";

    // API estándar
    if (data.message) return data.message;

    // [{ output: "" }]
    if (Array.isArray(data) && data[0]?.output) {
        return data[0].output;
    }

    // { output: "" }
    if (data.output) return data.output;

    // fallback
    return JSON.stringify(data);
}

// ===============================
// Enviar mensaje
// ===============================
async function handleSendMessage(e) {
    e.preventDefault();

    const message = promptInput.value.trim();
    if (!message) return;

    addMessage("user", message);

    promptInput.value = "";
    autoResizeTextarea();
    saveChatHistory();

    showLoading(true);

    try {
        const response = await fetch(`${API_BASE_URL}/chat`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
            },
            body: JSON.stringify({
                message,
                model: currentModel,
                mode: currentMode,
            }),
        });

        if (!response.ok) {
            throw new Error(`Error del servidor: ${response.status}`);
        }

        const data = await response.json();

        const assistantMessage = extractAssistantMessage(data);

        addMessage(
            "assistant",
            assistantMessage,
            data.source || currentMode
        );

    } catch (error) {
        console.error("Error enviando mensaje:", error);

        addMessage(
            "error",
            `Error de conexión: ${error.message}`
        );
    } finally {
        showLoading(false);
        saveChatHistory();
    }
}

// ===============================
// Agregar mensaje
// ===============================
function addMessage(role, content, source = null) {
    const message = {
        role,
        content,
        timestamp: new Date().toISOString(),
        source: source || currentMode,
    };

    chatHistory.push(message);
    renderMessages();
}

// ===============================
// Renderizar mensajes
// ===============================
function renderMessages() {
    messagesContainer.innerHTML = "";

    chatHistory.forEach((msg) => {
        const messageEl = document.createElement("div");
        messageEl.className = `message message-${msg.role}`;

        const contentEl = document.createElement("div");
        contentEl.className = "message-content";

        if (msg.role === "error") {
            contentEl.innerHTML =
                `<p style="color:#dc2626;margin:0;">${escapeHtml(msg.content)}</p>`;
        } else if (msg.role === "assistant") {
            contentEl.innerHTML = formatContent(msg.content);
        } else {
            contentEl.textContent = msg.content;
        }

        messageEl.appendChild(contentEl);

        if (msg.source && msg.role === "assistant") {
            const sourceEl = document.createElement("div");
            sourceEl.className = "message-source";
            sourceEl.textContent =
                msg.source === "n8n"
                    ? "n8n Workflow"
                    : "Gemini + Qdrant";

            messageEl.appendChild(sourceEl);
        }

        messagesContainer.appendChild(messageEl);
    });

    messagesContainer.scrollTop = messagesContainer.scrollHeight;
}

// ===============================
// Markdown ligero estilo ChatGPT
// ===============================
function formatContent(content) {
    if (typeof content !== "string") {
        content = String(content);
    }

    let html = escapeHtml(content);

    // Bold
    html = html.replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>");

    // Italic
    html = html.replace(/\*(.*?)\*/g, "<em>$1</em>");

    // Listas con •
    html = html.replace(/^• (.*)$/gm, "<li>$1</li>");
    html = html.replace(/(<li>.*<\/li>)/gs, "<ul>$1</ul>");

    // Párrafos
    html = html.replace(/\n\n/g, "</p><p>");

    // Saltos simples
    html = html.replace(/\n/g, "<br>");

    return `<p>${html}</p>`;
}

// ===============================
// Escape HTML (seguridad XSS)
// ===============================
function escapeHtml(text) {
    if (typeof text !== "string") {
        text = String(text);
    }

    const map = {
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;",
    };

    return text.replace(/[&<>"']/g, (m) => map[m]);
}

// ===============================
// Auto resize textarea
// ===============================
function autoResizeTextarea() {
    promptInput.style.height = "1px";
    promptInput.style.height =
        Math.min(promptInput.scrollHeight, 150) + "px";
}

// ===============================
// Loading indicator
// ===============================
function showLoading(show) {
    loadingIndicator.style.display = show ? "flex" : "none";
}

// ===============================
// Limpiar chat
// ===============================
function handleClearChat() {
    if (confirm("¿Estás seguro de borrar la conversación?")) {
        chatHistory = [];
        saveChatHistory();
        renderMessages();
    }
}

// ===============================
// LocalStorage
// ===============================
function saveChatHistory() {
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(chatHistory));
    } catch (error) {
        console.error("Error guardando historial:", error);
    }
}

function loadChatHistory() {
    try {
        const saved = localStorage.getItem(STORAGE_KEY);
        if (saved) {
            chatHistory = JSON.parse(saved);
        }
    } catch (error) {
        console.error("Error cargando historial:", error);
        chatHistory = [];
    }
}
