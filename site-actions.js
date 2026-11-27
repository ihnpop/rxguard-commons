/**
 * Local Site Actions registered on RxGuard Commons' main origin.
 * Implements Open Agentic Web MVP Profile 0.3 effect classifications:
 *  - "read": runs immediately without mutation (get_cabinet_state, check_drug_interactions, check_fda_recalls, get_drug_safety_summary, build_dosing_schedule)
 *  - "write": reversible local UI state change (add_medication_to_cabinet)
 *  - "irreversible": requires explicit browser-owned HITL confirmation dialog with exact payload (export_signed_safety_card, clear_medication_cabinet)
 */

import { auditRegimen, resolveDrug } from "./js/clinical-db.js";
import { fetchFdaDrugLabel, fetchFdaDrugRecalls } from "./js/fda-client.js";
import { buildDosingSchedule } from "./js/scheduler.js";

export function registerActions(actions, hostBridge = null) {
  const getHost = () => hostBridge || globalThis.__RXGUARD_HOST__ || null;

  actions.register({
    name: "get_cabinet_state",
    description: "Read the visitor's active local medication cabinet list and anonymized summary flags (without leaking raw PII).",
    effect: "read",
    availability: "local-only",
    callerOrigins: [],
    inputSchema: { type: "object", properties: {}, additionalProperties: false },
    execute: async () => {
      const host = getHost();
      if (!host) return { medications: [], hasPrivateProfile: false };
      return host.getCabinetSnapshot();
    }
  });

  actions.register({
    name: "check_drug_interactions",
    description: "Run deterministic clinical interaction audit across provided medications (or active cabinet) plus local-only sly_data checks.",
    effect: "read",
    availability: "local-only",
    callerOrigins: [],
    inputSchema: {
      type: "object",
      properties: {
        medications: {
          type: "array",
          items: { type: "string", minLength: 1, maxLength: 60 },
          description: "Optional list of drug names; defaults to the active cabinet."
        }
      },
      additionalProperties: false
    },
    execute: async ({ medications } = {}) => {
      const host = getHost();
      const meds = Array.isArray(medications) && medications.length
        ? medications
        : (host ? host.getMedications() : []);
      const slyData = host ? host.getSlyData() : null;
      return auditRegimen(meds, slyData);
    }
  });

  actions.register({
    name: "check_fda_recalls",
    description: "Query live U.S. FDA openFDA Drug Enforcement Recalls (Class I/II/III).",
    effect: "read",
    availability: "local-only",
    callerOrigins: [],
    inputSchema: {
      type: "object",
      properties: {
        drug_name: { type: "string", maxLength: 60 },
        limit: { type: "integer", minimum: 1, maximum: 10 }
      },
      additionalProperties: false
    },
    execute: async ({ drug_name = "", limit = 5 } = {}) => {
      return fetchFdaDrugRecalls(drug_name, limit);
    }
  });

  actions.register({
    name: "get_drug_safety_summary",
    description: "Query live U.S. FDA Drug Labeling (Boxed Warnings, Contraindications) and NIH RxNorm ID.",
    effect: "read",
    availability: "local-only",
    callerOrigins: [],
    inputSchema: {
      type: "object",
      properties: {
        drug_name: { type: "string", minLength: 2, maxLength: 60 }
      },
      required: ["drug_name"],
      additionalProperties: false
    },
    execute: async ({ drug_name }) => {
      return fetchFdaDrugLabel(drug_name);
    }
  });

  actions.register({
    name: "build_dosing_schedule",
    description: "Generate an absorption-safe daily schedule separating timing conflicts (e.g., Levothyroxine vs Calcium/Iron).",
    effect: "read",
    availability: "local-only",
    callerOrigins: [],
    inputSchema: {
      type: "object",
      properties: {
        medications: {
          type: "array",
          items: { type: "string", minLength: 1, maxLength: 60 }
        }
      },
      additionalProperties: false
    },
    execute: async ({ medications } = {}) => {
      const host = getHost();
      const meds = Array.isArray(medications) && medications.length
        ? medications
        : (host ? host.getMedications() : []);
      const slyData = host ? host.getSlyData() : null;
      return buildDosingSchedule(meds, slyData);
    }
  });

  actions.register({
    name: "add_medication_to_cabinet",
    description: "Add a medication to the visitor's local browser cabinet and refresh the clinical safety audit.",
    effect: "write",
    availability: "local-only",
    callerOrigins: [],
    inputSchema: {
      type: "object",
      properties: {
        drug_name: { type: "string", minLength: 2, maxLength: 60 }
      },
      required: ["drug_name"],
      additionalProperties: false
    },
    execute: async ({ drug_name }) => {
      const host = getHost();
      const resolved = resolveDrug(drug_name);
      if (!resolved) return { ok: false, reason: "Invalid medication name." };
      if (!host) return { ok: true, added: resolved.generic, persisted: false };
      return host.addMedication(resolved.generic);
    }
  });

  actions.register({
    name: "export_signed_safety_card",
    description: "Generate and download a cryptographically SHA-256 hashed Medication Safety Card & Privacy Receipt JSON (irreversible export; requires explicit user confirmation).",
    effect: "irreversible",
    availability: "local-only",
    callerOrigins: [],
    inputSchema: {
      type: "object",
      properties: {
        include_redacted_summary: { type: "boolean", description: "Always true; personal PII is redacted before export." }
      },
      additionalProperties: false
    },
    execute: async ({ include_redacted_summary = true } = {}) => {
      const host = getHost();
      if (!host) return { ok: false, reason: "Host page not attached." };
      return host.exportSignedSafetyCard({ includeRedactedSummary: include_redacted_summary });
    }
  });

  actions.register({
    name: "clear_medication_cabinet",
    description: "Permanently clear all medications from the local browser cabinet (irreversible; requires explicit user confirmation).",
    effect: "irreversible",
    availability: "local-only",
    callerOrigins: [],
    inputSchema: { type: "object", properties: {}, additionalProperties: false },
    execute: async () => {
      const host = getHost();
      if (!host) return { ok: false, reason: "Host page not attached." };
      return host.clearCabinet();
    }
  });
}
