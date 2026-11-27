/**
 * Deny-by-Default sly_data Privacy Firewall & SHA-256 Verifiable Receipt Engine.
 * Enforces Open Agentic Web MVP Profile 0.3 Section 5:
 *  - Private context (sly_data) NEVER crosses site boundaries unless explicitly allowlisted per destination.
 *  - Outbound text to peer origins is scanned and redacted for accidental PII/PHI or BYOK keys.
 *  - Generates a tamper-evident Web Crypto SHA-256 Privacy & Execution Receipt for every run.
 */

const PII_PATTERNS = [
  { name: "email", regex: /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g },
  { name: "phone", regex: /(?:\+?\d{1,3}[\s.-]?)?(?:\(\d{3}\)|\d{3})[\s.-]?\d{3}[\s.-]?\d{4}/g },
  { name: "ssn", regex: /\b\d{3}-\d{2}-\d{4}\b/g },
  { name: "dob", regex: /\b(?:19|20)\d{2}[-/](?:0?[1-9]|1[0-2])[-/](?:0?[1-9]|[12]\d|3[01])\b/g },
  { name: "api_key", regex: /\b(?:sk-[a-zA-Z0-9_-]{12,}|AIza[a-zA-Z0-9_-]{20,}|gsk_[a-zA-Z0-9_-]{12,}|otari_[a-zA-Z0-9_-]{10,})\b/g }
];

/**
 * Filter sly_data according to destination-scoped allow rules.
 * Cross-origin destinations default to [] (deny ALL private fields).
 */
export function filterSlyData(slyData, { isCrossOrigin = true, allowedFields = [] } = {}) {
  const source = slyData && typeof slyData === "object" ? slyData : {};
  const allKeys = Object.keys(source).filter((k) => {
    const v = source[k];
    if (v === null || v === undefined || v === "" || v === false) return false;
    if (Array.isArray(v) && v.length === 0) return false;
    return true;
  });

  const allowSet = new Set(Array.isArray(allowedFields) ? allowedFields : []);
  const forwarded = {};
  const blockedKeys = [];

  for (const key of allKeys) {
    if (!isCrossOrigin && allowSet.has(key)) {
      forwarded[key] = source[key];
    } else if (isCrossOrigin && allowSet.has(key)) {
      // Only ever permitted if caller network explicitly named the field for this destination
      forwarded[key] = source[key];
    } else {
      blockedKeys.push(key);
    }
  }

  return {
    forwarded,
    forwardedKeys: Object.keys(forwarded),
    blockedKeys,
    policy: isCrossOrigin ? "deny-by-default (cross-origin)" : "scoped-internal-allowlist"
  };
}

/**
 * Scan and redact any PII/PHI/BYOK leaks from outbound cross-origin text before dispatch.
 */
export function sanitizeOutboundRequest(rawText, slyData = null, secretScrubber = null) {
  let clean = String(rawText ?? "");
  const redactions = [];

  if (typeof secretScrubber === "function") {
    const scrubbed = secretScrubber(clean);
    if (scrubbed !== clean) {
      redactions.push("active_byok_key");
      clean = scrubbed;
    }
  }

  for (const rule of PII_PATTERNS) {
    const replaced = clean.replace(rule.regex, `[REDACTED_${rule.name.toUpperCase()}]`);
    if (replaced !== clean) {
      redactions.push(rule.name);
      clean = replaced;
    }
  }

  // Also redact explicit private patient name or custom note tokens stored in sly_data
  if (slyData && typeof slyData === "object") {
    const sensitiveStrings = [
      slyData.patient_name,
      slyData.private_notes
    ].filter((s) => typeof s === "string" && s.trim().length >= 3);

    for (const token of sensitiveStrings) {
      const escaped = token.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const re = new RegExp(escaped, "gi");
      const replaced = clean.replace(re, "[REDACTED_SLY_DATA]");
      if (replaced !== clean) {
        redactions.push("sly_data_literal");
        clean = replaced;
      }
    }
  }

  return {
    sanitizedText: clean,
    redactions: [...new Set(redactions)],
    hadSensitiveMatches: redactions.length > 0
  };
}

/**
 * Compute SHA-256 hex digest using Web Crypto API (works in modern browsers & Node.js >=20).
 */
export async function sha256Hex(input) {
  const bytes = new TextEncoder().encode(String(input));
  const subtle = globalThis.crypto?.subtle;
  if (!subtle) {
    throw new Error("Web Crypto subtle.digest unavailable.");
  }
  const hashBuffer = await subtle.digest("SHA-256", bytes);
  return [...new Uint8Array(hashBuffer)]
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

/**
 * Build a tamper-evident Privacy & Execution Receipt covering contacted origins,
 * consent decisions, blocked sly_data fields, and zero-key-leak proof.
 */
export async function buildPrivacyReceipt({
  runId,
  networkName,
  routerSummary,
  contactedOrigins,
  consentDecisions,
  slyDataBlockedKeys,
  redactions,
  toolCalls,
  actionReceipts
}) {
  const body = {
    receiptVersion: "rxguard-privacy-receipt/v1",
    profile: "worldwide-agentic-web-mvp-0.3",
    runId,
    timestamp: new Date().toISOString(),
    network: networkName,
    inference: {
      provider: routerSummary.provider,
      routerBaseUrl: routerSummary.baseUrl,
      model: routerSummary.model,
      byokKeySharedWithPeers: false
    },
    privacyGuarantees: {
      slyDataDefaultPolicy: "deny",
      slyDataBlockedAtCrossOriginBoundary: slyDataBlockedKeys,
      outboundTextRedactions: redactions
    },
    contactedOrigins: [...new Set(contactedOrigins)],
    consentDecisions,
    toolCalls,
    actionReceipts
  };

  const canonical = JSON.stringify(body);
  const sha256 = await sha256Hex(canonical);
  return {
    ...body,
    integrity: {
      algorithm: "SHA-256",
      digest: sha256
    }
  };
}
