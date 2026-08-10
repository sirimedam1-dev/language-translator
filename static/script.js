// ===== Language Translator - Frontend Logic =====

document.addEventListener("DOMContentLoaded", () => {
    // ----- Element references -----
    const sourceText = document.getElementById("sourceText");
    const resultText = document.getElementById("resultText");
    const sourceLang = document.getElementById("sourceLang");
    const targetLang = document.getElementById("targetLang");

    const translateBtn = document.getElementById("translateBtn");
    const clearBtn = document.getElementById("clearBtn");
    const copyBtn = document.getElementById("copyBtn");
    const swapBtn = document.getElementById("swapBtn");
    const speakSourceBtn = document.getElementById("speakSourceBtn");
    const speakResultBtn = document.getElementById("speakResultBtn");

    const charCount = document.getElementById("charCount");
    const loadingMsg = document.getElementById("loadingMsg");
    const errorMsg = document.getElementById("errorMsg");

    const MAX_CHARS = 5000;
    let lastTranslatedText = ""; // stores latest translation for copy/speak

    // ----- Character counter -----
    sourceText.addEventListener("input", () => {
        const len = sourceText.value.length;
        charCount.textContent = `${len} / ${MAX_CHARS}`;
        charCount.style.color = len >= MAX_CHARS ? "#b91c1c" : "";
    });

    // ----- Clear button -----
    clearBtn.addEventListener("click", () => {
        sourceText.value = "";
        charCount.textContent = `0 / ${MAX_CHARS}`;
        resetResultBox();
        hideError();
        sourceText.focus();
    });

    // ----- Swap languages -----
    swapBtn.addEventListener("click", () => {
        if (sourceLang.value === "auto") {
            showError("Can't swap while source is set to \"Detect Language\".");
            return;
        }

        const tempLang = sourceLang.value;
        sourceLang.value = targetLang.value;
        targetLang.value = tempLang;

        // Also swap text if there's a translation already
        if (lastTranslatedText) {
            const tempText = sourceText.value;
            sourceText.value = lastTranslatedText;
            resultText.textContent = tempText;
            lastTranslatedText = tempText;
            charCount.textContent = `${sourceText.value.length} / ${MAX_CHARS}`;
        }
    });

    // ----- Copy button -----
    copyBtn.addEventListener("click", async () => {
        if (!lastTranslatedText) return;
        try {
            await navigator.clipboard.writeText(lastTranslatedText);
            const original = copyBtn.textContent;
            copyBtn.textContent = "Copied!";
            setTimeout(() => (copyBtn.textContent = original), 1500);
        } catch (err) {
            showError("Could not copy text to clipboard.");
        }
    });

    // ----- Text-to-speech (optional feature) -----
    function speak(text, langCode) {
        if (!text) return;
        if (!("speechSynthesis" in window)) {
            showError("Text-to-speech isn't supported in this browser.");
            return;
        }
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.lang = langCode === "auto" ? "en" : langCode;
        window.speechSynthesis.cancel(); // stop any current speech
        window.speechSynthesis.speak(utterance);
    }

    speakSourceBtn.addEventListener("click", () => {
        speak(sourceText.value.trim(), sourceLang.value);
    });

    speakResultBtn.addEventListener("click", () => {
        speak(lastTranslatedText, targetLang.value);
    });

    // ----- Translate button -----
    translateBtn.addEventListener("click", handleTranslate);

    // Allow Ctrl+Enter / Cmd+Enter to trigger translation from the textarea
    sourceText.addEventListener("keydown", (e) => {
        if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
            handleTranslate();
        }
    });

    async function handleTranslate() {
        const text = sourceText.value.trim();
        hideError();

        if (!text) {
            showError("Please enter some text to translate.");
            return;
        }

        if (sourceLang.value !== "auto" && sourceLang.value === targetLang.value) {
            showError("Source and target languages are the same.");
            return;
        }

        setLoading(true);

        try {
            const response = await fetch("/translate", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    text: text,
                    source: sourceLang.value,
                    target: targetLang.value,
                }),
            });

            const data = await response.json();

            if (!response.ok || !data.success) {
                throw new Error(data.error || "Translation failed. Please try again.");
            }

            lastTranslatedText = data.translated_text;
            resultText.textContent = lastTranslatedText;
            resultText.classList.remove("placeholder-text");
        } catch (err) {
            showError(err.message || "Something went wrong. Please try again.");
            resetResultBox();
        } finally {
            setLoading(false);
        }
    }

    // ----- Helpers -----
    function setLoading(isLoading) {
        loadingMsg.classList.toggle("hidden", !isLoading);
        translateBtn.disabled = isLoading;
        translateBtn.textContent = isLoading ? "Translating..." : "Translate";
    }

    function showError(message) {
        errorMsg.textContent = message;
        errorMsg.classList.remove("hidden");
    }

    function hideError() {
        errorMsg.textContent = "";
        errorMsg.classList.add("hidden");
    }

    function resetResultBox() {
        resultText.innerHTML = '<span class="placeholder-text">Translation will appear here...</span>';
        lastTranslatedText = "";
    }
});
