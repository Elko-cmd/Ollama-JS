(() => {
    const $ = (id) => document.getElementById(id);

    const baseUrlInput = $("baseUrl");
    const modelSelect = $("model");
    const temperatureInput = $("temperature");
    const streamCheckbox = $("stream");
    const promptInput = $("prompt");
    const systemInput = $("system");
    const sendButton = $("send");
    const stopButton = $("stop");
    const clearButton = $("clear");
    const responsePre = $("response");
    const statusSpan = $("status");

    let currentController = null;
    let currentReader = null;

    function setStatus(text) {
        statusSpan.textContent = text;
    }

    function setInProgress(inProgress) {
        sendButton.disabled = inProgress;
        stopButton.disabled = !inProgress;
        baseUrlInput.disabled = inProgress;
        modelSelect.disabled = inProgress;
        temperatureInput.disabled = inProgress;
        streamCheckbox.disabled = inProgress;
    }

    async function listModels() {
        try {
            setStatus("Lade Modelle...");
            const res = await fetch(new URL("/api/tags", baseUrlInput.value), {
                method: "GET",
            });
            if (!res.ok) throw new Error(`HTTP ${res.status}`);
            const data = await res.json();
            const models = (data.models || []).map((m) => m.model || m.name || "");
            modelSelect.innerHTML = "";
            if (models.length === 0) {
                const opt = document.createElement("option");
                opt.value = "";
                opt.textContent = "Keine Modelle gefunden";
                modelSelect.appendChild(opt);
            } else {
                for (const model of models) {
                    const opt = document.createElement("option");
                    opt.value = model;
                    opt.textContent = model;
                    modelSelect.appendChild(opt);
                }
            }
            setStatus("Bereit");
        } catch (err) {
            console.error(err);
            setStatus("Fehler beim Laden der Modelle (Details in Konsole)");
        }
    }

    function appendResponse(text) {
        responsePre.textContent += text;
    }

    function clearResponse() {
        responsePre.textContent = "";
    }

    async function generate() {
        const base = baseUrlInput.value.trim();
        const model = modelSelect.value.trim();
        const prompt = promptInput.value;
        const system = (systemInput && systemInput.value ? systemInput.value : "");
        const temperature = Number(temperatureInput.value);
        const stream = !!streamCheckbox.checked;

        if (!base) {
            alert("Bitte eine gültige API-URL eingeben.");
            return;
        }
        if (!model) {
            alert("Bitte ein Modell auswählen.");
            return;
        }
        if (!prompt) {
            alert("Bitte einen Prompt eingeben.");
            return;
        }

        clearResponse();
        setStatus("Sende Anfrage...");
        setInProgress(true);

        try {
            currentController = new AbortController();
            const useChat = !!(system && system.trim().length > 0);
            const endpoint = useChat ? "/api/chat" : "/api/generate";
            const url = new URL(endpoint, base);
            const body = useChat
                ? {
                    model,
                    messages: [
                        { role: "system", content: system },
                        { role: "user", content: prompt },
                    ],
                    stream,
                    options: { temperature },
                }
                : {
                    model,
                    prompt,
                    stream,
                    options: { temperature },
                };
            const res = await fetch(url, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(body),
                signal: currentController.signal,
            });

            if (!res.ok) {
                const text = await res.text();
                throw new Error(`HTTP ${res.status}: ${text}`);
            }

            if (stream) {
                setStatus("Empfange Stream...");
                const reader = res.body.getReader();
                currentReader = reader;
                const decoder = new TextDecoder();
                let done = false;
                let buffered = "";
                while (!done) {
                    const chunk = await reader.read();
                    done = chunk.done;
                    if (chunk.value) {
                        buffered += decoder.decode(chunk.value, { stream: true });
                        const lines = buffered.split(/\r?\n/);
                        buffered = lines.pop() || ""; // unvollständige Zeile puffern
                        for (const line of lines) {
                            if (!line.trim()) continue;
                            try {
                                const obj = JSON.parse(line);
                                if (typeof obj.response === "string") appendResponse(obj.response);
                                else if (obj && obj.message && typeof obj.message.content === "string") appendResponse(obj.message.content);
                                if (obj.done) {
                                    setStatus("Fertig");
                                }
                            } catch (e) {
                                // Fallback: rohen Text anhängen
                                appendResponse(line);
                            }
                        }
                    }
                }
                // Restpuffer verarbeiten
                if (buffered.trim()) {
                    try {
                        const obj = JSON.parse(buffered);
                        if (typeof obj.response === "string") appendResponse(obj.response);
                        else if (obj && obj.message && typeof obj.message.content === "string") appendResponse(obj.message.content);
                    } catch {
                        appendResponse(buffered);
                    }
                }
                setStatus("Fertig");
            } else {
                // Non-streaming: kompletter JSON-Response
                const data = await res.json();
                if (typeof data.response === "string") appendResponse(data.response);
                else if (data && data.message && typeof data.message.content === "string") appendResponse(data.message.content);
                else appendResponse(JSON.stringify(data, null, 2));
                setStatus("Fertig");
            }
        } catch (err) {
            console.error(err);
            if (err && (err.name === "AbortError" || /aborted/i.test(String(err)))) {
                setStatus("Abgebrochen");
                appendResponse("\n[Abgebrochen]");
            } else {
                setStatus("Fehler (Details in Konsole)");
                appendResponse("\n[Fehler] " + (err && err.message ? err.message : String(err)));
            }
        } finally {
            try {
                if (currentReader) await currentReader.cancel().catch(() => { });
            } catch { }
            currentReader = null;
            currentController = null;
            setInProgress(false);
        }
    }

    // Events
    sendButton.addEventListener("click", generate);
    stopButton.addEventListener("click", async () => {
        if (currentReader) {
            try { await currentReader.cancel(); } catch { }
        }
        if (currentController) {
            try { currentController.abort(); } catch { }
        }
        setStatus("Abgebrochen");
    });
    clearButton.addEventListener("click", () => {
        clearResponse();
        promptInput.value = "";
    });
    baseUrlInput.addEventListener("change", listModels);

    // Init
    listModels();
})();


