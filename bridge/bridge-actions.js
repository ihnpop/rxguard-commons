/**
 * Read-only clinical safety actions shared by RxGuard Commons with ANY peer site
 * on the Open Agentic Web via the nsdeploy-actions-v1 hidden iframe bridge.
 *
 * Security invariants:
 *  - Every shared action here is strictly effect: "read" and availability: "bridge".
 *  - No patient sly_data or local cabinet state is ever exposed to cross-origin callers.
 *  - All arguments are validated against strict JSON Schemas before execution.
 */

import { auditRegimen } from "../js/clinical-db.js";
import { fetchFdaDrugLabel, fetchFdaDrugRecalls } from "../js/fda-client.js";

const PUBLIC_CALLERS = ["*"];

export function registerActions(actions) {
  actions.register({
    name: "check_drug_interactions",
    description: "Audit a list of medication names for deterministic drug-drug interactions, therapeutic duplications, and spacing conflicts. Returns severity levels and official citations without accessing any private patient profile.",
    effect: "read",
    availability: "bridge",
    callerOrigins: PUBLIC_CALLERS,
    inputSchema: {
      type: "object",
      properties: {
        medications: {
          type: "array",
          minItems: 1,
          maxItems: 20,
          items: { type: "string", minLength: 2, maxLength: 60 },
          description: "Generic or brand medication names (e.g., ['warfarin', 'ibuprofen'])."
        }
      },
      required: ["medications"],
      additionalProperties: false
    },
    execute: async ({ medications }) => {
      return auditRegimen(medications, null);
    }
  });

  actions.register({
    name: "check_fda_recalls",
    description: "Query live U.S. FDA openFDA Drug Enforcement Recalls (Class I, II, III) for a given medication name or latest nationwide recalls.",
    effect: "read",
    availability: "bridge",
    callerOrigins: PUBLIC_CALLERS,
    inputSchema: {
      type: "object",
      properties: {
        drug_name: {
          type: "string",
          maxLength: 60,
          description: "Generic or brand drug name to search, or empty string for latest FDA recalls."
        },
        limit: {
          type: "integer",
          minimum: 1,
          maximum: 10,
          description: "Maximum number of recall records to return (default 5)."
        }
      },
      additionalProperties: false
    },
    execute: async ({ drug_name = "", limit = 5 }) => {
      return fetchFdaDrugRecalls(drug_name, limit);
    }
  });

  actions.register({
    name: "get_drug_safety_summary",
    description: "Fetch live U.S. FDA Drug Labeling (Boxed Warnings, Contraindications, Warnings) and NIH RxNorm identifier (RxCUI) for a single medication.",
    effect: "read",
    availability: "bridge",
    callerOrigins: PUBLIC_CALLERS,
    inputSchema: {
      type: "object",
      properties: {
        drug_name: {
          type: "string",
          minLength: 2,
          maxLength: 60,
          description: "Generic or brand medication name."
        }
      },
      required: ["drug_name"],
      additionalProperties: false
    },
    execute: async ({ drug_name }) => {
      return fetchFdaDrugLabel(drug_name);
    }
  });
}
