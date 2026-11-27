/**
 * Pluggable Inference & Bring-Your-Own-Key (BYOK) Router Manager.
 * Implements Open Agentic Web MVP Profile 0.3 Tenet Three:
 *  - Supports Zero-Key Deterministic Mode (works immediately with no API key)
 *  - Supports Mozilla Otari, OpenAI, OpenRouter, Gemini OpenAI-compat, Groq, and Local Ollama
 *  - Credentials stay strictly in origin-scoped localStorage, are attached ONLY to the user-selected
 *    router endpoint, and are NEVER disclosed to peer sites, external health APIs, URLs, or traces.
 */

const STORAGE_KEY = "rxguard_commons_byok_profile_v1";

export const PROVIDER_PRESETS = {
  zero_key: {
    id: "zero_key",
    label: "Zero-Key Grounded Workbench (No API Key Required)",
    baseUrl: "",
    defaultModel: "deterministic-clinical-engine-v1",
    requiresKey: false,
    note: "Runs the 4-agent workflow deterministically in your browser using curated FDA interaction rules + live openFDA & NIH RxNav APIs."
  },
  mozilla_otari: {
    id: "mozilla_otari",
    label: "Mozilla Otari (Open Agentic Web Router)",
    baseUrl: "https://api.otari.ai/api/v1",
    defaultModel: "openai/gpt-4o-mini",
    requiresKey: true,
    note: "Recommended Open Agentic Web router. Key stays strictly in your browser."
  },
  openai: {
    id: "openai",
    label: "OpenAI API",
    baseUrl: "https://api.openai.com/v1",
    defaultModel: "gpt-4o-mini",
    requiresKey: true,
    note: "Direct browser call to api.openai.com."
  },
  openrouter: {
    id: "openrouter",
    label: "OpenRouter",
    baseUrl: "https://openrouter.ai/api/v1",
    defaultModel: "openai/gpt-4o-mini",
    requiresKey: true,
    note: "CORS-enabled multi-model router."
  },
  gemini: {
    id: "gemini",
    label: "Google Gemini (OpenAI-Compatible)",
    baseUrl: "https://generativelanguage.googleapis.com/v1beta/openai",
    defaultModel: "gemini-2.5-flash",
    requiresKey: true,
    note: "Uses Gemini OpenAI-compatible chat completions endpoint."
  },
  groq: {
    id: "groq",
    label: "Groq Cloud",
    baseUrl: "https://api.groq.com/openai/v1",
    defaultModel: "llama-3.3-70b-versatile",
    requiresKey: true,
    note: "Low-latency OpenAI-compatible endpoint."
  },
  ollama: {
    id: "ollama",
    label: "Local Ollama (Private On-Device)",
    baseUrl: "http://localhost:11434/v1",
    defaultModel: "llama3.2",
    requiresKey: false,
    note: "Runs 100% locally on your machine with zero cloud transmission."
  }
};

export class ByokManager {
  constructor(storage = typeof localStorage !== "undefined" ? localStorage : null) {
    this.storage = storage;
    this.profile = this.load();
  }

  load() {
    const fallback = {
      provider: "zero_key",
      baseUrl: "",
      model: PROVIDER_PRESETS.zero_key.defaultModel,
      apiKey: ""
    };
    if (!this.storage) return fallback;
    try {
      const raw = this.storage.getItem(STORAGE_KEY);
      if (!raw) return fallback;
      const parsed = JSON.parse(raw);
      return {
        provider: parsed.provider || "zero_key",
        baseUrl: typeof parsed.baseUrl === "string" ? parsed.baseUrl.trim() : "",
        model: typeof parsed.model === "string" ? parsed.model.trim() : fallback.model,
        apiKey: typeof parsed.apiKey === "string" ? parsed.apiKey.trim() : ""
      };
    } catch {
      return fallback;
    }
  }

  save(next) {
    const preset = PROVIDER_PRESETS[next.provider] || PROVIDER_PRESETS.zero_key;
    this.profile = {
      provider: preset.id,
      baseUrl: (next.baseUrl ?? preset.baseUrl).trim().replace(/\/$/, ""),
      model: (next.model ?? preset.defaultModel).trim() || preset.defaultModel,
      apiKey: (next.apiKey ?? "").trim()
    };
    if (this.storage) {
      this.storage.setItem(STORAGE_KEY, JSON.stringify(this.profile));
    }
    return this.getPublicSummary();
  }

  deleteProfile() {
    if (this.storage) {
      this.storage.removeItem(STORAGE_KEY);
    }
    this.profile = {
      provider: "zero_key",
      baseUrl: "",
      model: PROVIDER_PRESETS.zero_key.defaultModel,
      apiKey: ""
    };
    return this.getPublicSummary();
  }

  isByokActive() {
    const preset = PROVIDER_PRESETS[this.profile.provider];
    if (!preset || preset.id === "zero_key") return false;
    if (preset.requiresKey && !this.profile.apiKey) return false;
    return Boolean(this.profile.baseUrl);
  }

  /**
   * Returns router info safe for UI display, audit logs, and receipts (NEVER includes the raw API key).
   */
  getPublicSummary() {
    const preset = PROVIDER_PRESETS[this.profile.provider] || PROVIDER_PRESETS.zero_key;
    return {
      provider: preset.id,
      label: preset.label,
      baseUrl: this.profile.baseUrl || "(browser-local deterministic)",
      model: this.profile.model,
      hasKeyStored: Boolean(this.profile.apiKey),
      byokActive: this.isByokActive()
    };
  }

  /**
   * Ensures any accidental occurrence of the active BYOK key is scrubbed from strings/logs.
   */
  scrubSecrets(text) {
    const str = String(text ?? "");
    if (!this.profile.apiKey || this.profile.apiKey.length < 6) return str;
    return str.split(this.profile.apiKey).join("[REDACTED_BYOK_KEY]");
  }

  /**
   * Calls the visitor-selected OpenAI-compatible router directly from the browser.
   * Rejects immediately with a clear setup error if a required key is missing (Spec Section 4).
   */
  async chatCompletion({ messages, temperature = 0.1, maxTokens = 700, fetchImpl = globalThis.fetch }) {
    const preset = PROVIDER_PRESETS[this.profile.provider] || PROVIDER_PRESETS.zero_key;
    if (preset.id === "zero_key") {
      throw new Error("Zero-Key mode is active; configure a BYOK router to invoke remote LLM completions.");
    }
    if (preset.requiresKey && !this.profile.apiKey) {
      throw new Error(`Missing API key for ${preset.label}. Enter your key in Inference Settings or switch to Zero-Key Mode.`);
    }
    if (!this.profile.baseUrl) {
      throw new Error("Router Base URL is required for BYOK mode.");
    }

    const endpoint = `${this.profile.baseUrl.replace(/\/$/, "")}/chat/completions`;
    const headers = { "Content-Type": "application/json" };
    if (this.profile.apiKey) {
      headers.Authorization = `Bearer ${this.profile.apiKey}`;
    }

    const response = await fetchImpl.call(globalThis, endpoint, {
      method: "POST",
      headers,
      body: JSON.stringify({
        model: this.profile.model,
        messages,
        temperature,
        max_tokens: maxTokens
      })
    });

    if (!response.ok) {
      const errBody = await response.text().catch(() => "");
      throw new Error(`LLM Router ${new URL(endpoint).origin} returned HTTP ${response.status}: ${this.scrubSecrets(errBody.slice(0, 180))}`);
    }
    const payload = await response.json();
    const content = payload?.choices?.[0]?.message?.content;
    if (typeof content !== "string") {
      throw new Error("Unexpected response shape from LLM router.");
    }
    return {
      content: this.scrubSecrets(content),
      model: payload.model || this.profile.model,
      routerOrigin: new URL(endpoint).origin
    };
  }
}
