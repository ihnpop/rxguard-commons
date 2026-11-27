/**
 * Open Agentic Web Action Registry & nsdeploy-actions-v1 Transport.
 * Wire-compatible with cognizant-ai-labs/agentic-web ActionBridgeClient & serveActionBridge.
 */

export const BRIDGE_PROTOCOL = "nsdeploy-actions-v1";

export function cloneData(value) {
  if (value === undefined) return undefined;
  return JSON.parse(JSON.stringify(value));
}

export function sameOriginAsset(base, assetPath) {
  const normalizedBase = `${String(base).replace(/\/$/, "")}/`;
  const url = new URL(assetPath, normalizedBase);
  if (!["http:", "https:"].includes(url.protocol) || url.origin !== new URL(normalizedBase).origin || url.username || url.password) {
    throw new Error("Action assets must belong to their publishing origin.");
  }
  return url.href;
}

/**
 * Strict JSON Schema subset validator for action arguments & outputs.
 */
export function validateData(schema, value, label = "arguments") {
  if (!schema || typeof schema !== "object") return true;
  const type = schema.type;

  if (type === "object") {
    if (value === null || typeof value !== "object" || Array.isArray(value)) {
      throw new Error(`Invalid ${label}: expected object.`);
    }
    const props = schema.properties || {};
    if (Array.isArray(schema.required)) {
      for (const req of schema.required) {
        if (!(req in value) || value[req] === undefined || value[req] === null) {
          throw new Error(`Invalid ${label}: missing required field "${req}".`);
        }
      }
    }
    if (schema.additionalProperties === false) {
      for (const key of Object.keys(value)) {
        if (!(key in props)) {
          throw new Error(`Invalid ${label}: unexpected property "${key}".`);
        }
      }
    }
    for (const [k, propSchema] of Object.entries(props)) {
      if (k in value && value[k] !== undefined) {
        validateData(propSchema, value[k], `${label}.${k}`);
      }
    }
  } else if (type === "array") {
    if (!Array.isArray(value)) throw new Error(`Invalid ${label}: expected array.`);
    if (typeof schema.minItems === "number" && value.length < schema.minItems) {
      throw new Error(`Invalid ${label}: needs at least ${schema.minItems} item(s).`);
    }
    if (typeof schema.maxItems === "number" && value.length > schema.maxItems) {
      throw new Error(`Invalid ${label}: exceeds maxItems (${schema.maxItems}).`);
    }
    if (schema.items) {
      value.forEach((item, idx) => validateData(schema.items, item, `${label}[${idx}]`));
    }
  } else if (type === "string") {
    if (typeof value !== "string") throw new Error(`Invalid ${label}: expected string.`);
    if (typeof schema.minLength === "number" && value.length < schema.minLength) {
      throw new Error(`Invalid ${label}: string shorter than ${schema.minLength}.`);
    }
    if (typeof schema.maxLength === "number" && value.length > schema.maxLength) {
      throw new Error(`Invalid ${label}: string longer than ${schema.maxLength}.`);
    }
    if (Array.isArray(schema.enum) && !schema.enum.includes(value)) {
      throw new Error(`Invalid ${label}: value not in allowed enum.`);
    }
  } else if (type === "integer") {
    if (!Number.isInteger(value)) throw new Error(`Invalid ${label}: expected integer.`);
    if (typeof schema.minimum === "number" && value < schema.minimum) {
      throw new Error(`Invalid ${label}: below minimum ${schema.minimum}.`);
    }
    if (typeof schema.maximum === "number" && value > schema.maximum) {
      throw new Error(`Invalid ${label}: exceeds maximum ${schema.maximum}.`);
    }
  } else if (type === "number") {
    if (typeof value !== "number" || Number.isNaN(value)) throw new Error(`Invalid ${label}: expected number.`);
  } else if (type === "boolean") {
    if (typeof value !== "boolean") throw new Error(`Invalid ${label}: expected boolean.`);
  }
  return true;
}

export class ActionRegistry {
  constructor() {
    this.entries = new Map();
  }

  register(definition) {
    if (!definition || typeof definition.name !== "string" || !definition.name.trim()) {
      throw new Error("Action definition requires a non-empty name.");
    }
    if (!["read", "write", "irreversible"].includes(definition.effect)) {
      throw new Error(`Action "${definition.name}" must declare effect read, write, or irreversible.`);
    }
    if (typeof definition.execute !== "function") {
      throw new Error(`Action "${definition.name}" must supply an execute function.`);
    }
    const entry = {
      name: definition.name.trim(),
      description: String(definition.description || ""),
      effect: definition.effect,
      availability: definition.availability || "local-only",
      callerOrigins: Array.isArray(definition.callerOrigins) ? [...definition.callerOrigins] : [],
      inputSchema: definition.inputSchema || { type: "object", properties: {} },
      outputSchema: definition.outputSchema || null,
      execute: definition.execute
    };
    this.entries.set(entry.name, entry);
    return entry.name;
  }

  get(name) {
    return this.entries.get(name) || null;
  }

  list() {
    return [...this.entries.values()];
  }
}

/**
 * Hidden-iframe MessageChannel client for calling a peer site's nsdeploy-actions-v1 bridge.
 */
export class ActionBridgeClient {
  constructor(url, brand = "Peer site") {
    this.url = url;
    this.brand = brand;
    this.pending = new Map();
    this.seq = 0;
    this.port = null;
    this.frame = null;
  }

  async connect(timeoutMs = 8000) {
    if (this.port) return;
    if (typeof document === "undefined" || typeof window === "undefined") {
      throw new Error("ActionBridgeClient requires a browser environment.");
    }
    const origin = new URL(this.url).origin;
    let peer = null;

    const ready = new Promise((resolve, reject) => {
      const cleanup = () => {
        clearTimeout(timer);
        window.removeEventListener("message", onMessage);
      };
      const onMessage = (event) => {
        if (
          event.source !== peer ||
          event.origin !== origin ||
          event.data?.protocol !== BRIDGE_PROTOCOL ||
          event.data?.type !== "ready"
        ) {
          return;
        }
        const channel = new MessageChannel();
        this.port = channel.port1;
        this.port.onmessage = ({ data }) => {
          const item = this.pending.get(data?.id);
          if (!item) return;
          this.pending.delete(data.id);
          clearTimeout(item.timer);
          if (data.ok) item.resolve(data.value);
          else item.reject(new Error(data.error || "Remote action bridge error."));
        };
        peer.postMessage({ protocol: BRIDGE_PROTOCOL, type: "connect" }, origin, [channel.port2]);
        cleanup();
        resolve();
      };
      const timer = setTimeout(() => {
        cleanup();
        reject(new Error(`Action bridge at ${origin} timed out; no action was executed.`));
      }, timeoutMs);
      window.addEventListener("message", onMessage);
    });

    this.frame = document.createElement("iframe");
    this.frame.hidden = true;
    this.frame.title = `${this.brand} Action Bridge`;
    this.frame.sandbox = "allow-scripts allow-same-origin";
    this.frame.src = this.url;
    document.body.append(this.frame);
    peer = this.frame.contentWindow;

    try {
      await ready;
    } catch (error) {
      this.dispose();
      throw error;
    }
  }

  request(type, payload = {}, timeoutMs = 12000) {
    if (!this.port) return Promise.reject(new Error("Action bridge not connected."));
    const id = ++this.seq;
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        this.pending.delete(id);
        reject(new Error("Action response timed out; outcome unknown. Verify before retrying."));
      }, timeoutMs);
      this.pending.set(id, { resolve, reject, timer });
      this.port.postMessage({ ...cloneData(payload), id, type });
    });
  }

  dispose() {
    this.port?.close();
    this.port = null;
    this.frame?.remove();
    this.frame = null;
    for (const item of this.pending.values()) {
      clearTimeout(item.timer);
      item.reject(new Error("Action bridge closed; outcome unknown."));
    }
    this.pending.clear();
  }
}

/**
 * Serves RxGuard Commons' shared read-only actions inside ./bridge/action-bridge.html.
 */
export async function serveActionBridge() {
  const base = new URL("./", location.href).href.replace(/\/$/, "");
  const response = await fetch(`${base}/agent-manifest.json`);
  if (!response.ok) throw new Error("Cannot load bridge agent-manifest.json.");
  const manifest = await response.json();
  if (!manifest.actions || manifest.actions.version !== 1 || !manifest.actions.module) {
    throw new Error("Unsupported or missing bridge actions manifest.");
  }

  const registry = new ActionRegistry();
  const moduleUrl = sameOriginAsset(base, manifest.actions.module);
  const mod = await import(moduleUrl);
  if (typeof mod.registerActions !== "function") {
    throw new Error("Bridge action module must export registerActions.");
  }
  await mod.registerActions({ register: (def) => registry.register(def) });

  const peer = window.opener || (window.parent !== window ? window.parent : null);
  if (!peer) {
    document.body.textContent = "RxGuard Commons Action Bridge (nsdeploy-actions-v1) ready. Load via a peer Open Agentic Website.";
    return;
  }

  let connected = false;
  const announceReady = () => {
    if (!connected) peer.postMessage({ protocol: BRIDGE_PROTOCOL, type: "ready" }, "*");
  };
  const interval = setInterval(announceReady, 250);
  announceReady();
  window.addEventListener("pagehide", () => clearInterval(interval), { once: true });

  window.addEventListener("message", (event) => {
    if (
      connected ||
      event.source !== peer ||
      event.origin === "null" ||
      event.data?.protocol !== BRIDGE_PROTOCOL ||
      event.data?.type !== "connect" ||
      event.ports.length !== 1
    ) {
      return;
    }
    connected = true;
    clearInterval(interval);

    const caller = event.origin;
    const allowed = registry.list().filter(
      (entry) =>
        entry.availability !== "local-only" &&
        (entry.callerOrigins.includes(caller) || entry.callerOrigins.includes("*"))
    );

    const port = event.ports[0];
    const seenRequestIds = new Set();
    let busy = false;

    port.onmessage = async ({ data }) => {
      const id = data?.id;
      if (!Number.isSafeInteger(id)) return;
      try {
        const request = cloneData(data);
        if (request.type === "catalog") {
          const catalog = allowed.map(({ name, description, inputSchema, outputSchema, effect, availability }) => ({
            name,
            description,
            inputSchema,
            outputSchema,
            effect,
            availability
          }));
          port.postMessage({ id, ok: true, value: catalog });
          return;
        }
        if (request.type !== "execute" || busy) {
          throw new Error("Invalid or concurrent action request.");
        }
        const entry = allowed.find((e) => e.name === request.name);
        if (!entry) throw new Error("Action is not exposed to this caller origin.");
        if (entry.effect !== "read") {
          throw new Error("Bridge only permits read-only actions in hidden frames.");
        }
        if (typeof request.requestId !== "string" || !request.requestId || request.requestId.length > 200 || seenRequestIds.has(request.requestId)) {
          throw new Error("Invalid or repeated requestId.");
        }
        validateData(entry.inputSchema, request.args ?? {}, "args");
        busy = true;
        try {
          seenRequestIds.add(request.requestId);
          const value = cloneData(await entry.execute(request.args ?? {}, { requestId: request.requestId, callerOrigin: caller }));
          port.postMessage({ id, ok: true, value });
        } finally {
          busy = false;
        }
      } catch (error) {
        port.postMessage({ id, ok: false, error: String(error.message || error) });
      }
    };
    port.start();
  });
}
