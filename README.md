# RxGuard Commons

> **Open Agentic Medication Safety, Live U.S. FDA Recall & Patient Privacy Desk**  
> Built for the **Open Agentic Web Challenge** (Cognizant AI Lab · Mozilla · AWS) · Conforms to **Worldwide Agentic Web MVP Profile 0.3**

[![Live Site](https://img.shields.io/badge/Live_Agentic_Website-GitHub_Pages-0F766E?style=flat-square)](https://ihnpop.github.io/rxguard-commons/)
[![Demo Video](https://img.shields.io/badge/YouTube_Demo-1m45s-BE123C?style=flat-square)](https://youtu.be/8Bu124kpdmw)
[![Spec](https://img.shields.io/badge/Open_Agentic_Web-MVP_Profile_0.3-0369A1?style=flat-square)](./agent-manifest.json)
[![License](https://img.shields.io/badge/License-MIT-047857?style=flat-square)](./LICENSE)

[![RxGuard Commons Demo](docs/cover.png)](https://youtu.be/8Bu124kpdmw)

---

## Why RxGuard Commons?

Adverse drug events send over 1.3 million people to emergency rooms every year, yet checking medication conflicts online forces patients into a terrible trade-off: **hand over sensitive health records (allergies, pregnancy, diagnoses) to closed, server-side AI silos.**

**RxGuard Commons** proves how the **Open Agentic Web** solves real-world healthcare safety without surveillance:
- **100% Client-Side, Zero Server:** Runs entirely in the visitor's browser from static HTTPS hosting (GitHub Pages).
- **Works Immediately with Zero API Key:** Launches with a live deterministic clinical interaction engine (32 commonly prescribed medications, 28 evidence-based interaction pairs, therapeutic duplication checks, absorption-spacing solver) + live CORS calls directly to **U.S. FDA openFDA** (Drug Recalls & Boxed Warnings) and **NIH NLM RxNav**.
- **Deny-by-Default `sly_data` Patient Firewall:** Personal health context (patient name, pregnancy status, allergies, renal impairment) stays strictly inside the browser — never forwarded across peer origins, never sent to openFDA, and scrubbed from outbound requests with a verifiable **Web Crypto SHA-256 Privacy Receipt**.
- **Pluggable Inference (BYOK + Mozilla Otari):** Visitors can optionally attach their own **Mozilla Otari**, OpenAI, OpenRouter, Gemini, Groq, or Local Ollama key. Keys remain in origin-scoped `localStorage`, can be deleted with one click, and are never shared with peer sites.
- **True Bidirectional Open Agentic Web Interoperability:**
  - **Calls Live Peer Sites** (`Recalled?`, `Plainly`, `Agent Customs`) after an interactive **Consent Card** showing exact origin, sanitized preview, and blocked `sly_data` fields.
  - **Callable by Any Peer Site** via [`bridge/action-bridge.html`](./bridge/action-bridge.html) implementing the wire-compatible `nsdeploy-actions-v1` hidden-iframe `MessageChannel` protocol (`callerOrigins: ["*"]`, strictly read-only).

---

## 4-Agent Neuro SAN Architecture

Declared portably in [`rxguard_commons.network.json`](./rxguard_commons.network.json) and [`rxguard_commons.hocon`](./rxguard_commons.hocon):

1. **`triage_coordinator` (Front Agent):** Routes intent, enforces `allowed_peers` fail-closed policy, manages hop/depth budgets, triggers interactive Consent Cards, and verifies `sly_data` boundaries.
2. **`interaction_auditor`:** Evaluates drug-drug interactions (`CONTRAINDICATED` / `MAJOR` / `MODERATE`), therapeutic duplications, and browser-local `sly_data` allergy/pregnancy/renal alerts.
3. **`recall_watchdog`:** Fetches live U.S. FDA openFDA Drug Enforcement Recalls (Class I/II/III), FDA Boxed Warnings, Contraindications, and NIH RxNorm identifiers (`RxCUI`).
4. **`care_plan_writer`:** Builds an absorption-safe daily dosing schedule (automatically separating chelation conflicts like Levothyroxine or Ciprofloxacin vs Calcium/Iron by 4–6 hours) and routes `irreversible` actions (`export_signed_safety_card`, `clear_medication_cabinet`) through browser-owned HITL confirmation dialogs.

---

## Public Open Agentic Web Artifacts (MVP Profile 0.3)

| Artifact | Purpose |
|---|---|
| [`agent-manifest.json`](./agent-manifest.json) | Machine-readable site manifest, `allowed_peers`, `peer_policy`, router metadata, and action catalog |
| [`rxguard_commons.network.json`](./rxguard_commons.network.json) | Fully resolved 4-agent Neuro SAN JSON graph |
| [`rxguard_commons.hocon`](./rxguard_commons.hocon) | Canonical HOCON authoring source |
| [`links.json`](./links.json) | Publisher default peer-network bindings (`recall_check`, `plainly_document_helper`, `agent_customs`) |
| [`site-actions.js`](./site-actions.js) | Local `read`, `write`, and `irreversible` site actions |
| [`bridge/action-bridge.html`](./bridge/action-bridge.html) | `nsdeploy-actions-v1` hidden iframe action bridge exposing 3 read-only clinical actions (`check_drug_interactions`, `check_fda_recalls`, `get_drug_safety_summary`) |
| [`.well-known/agent-card.json`](./.well-known/agent-card.json) | A2A Agent Card for external discovery |
| [`.well-known/nsdeploy.json`](./.well-known/nsdeploy.json) | nsDeploy link export/import discovery metadata |

---

## Run Locally & Verify Conformance

Requires **Node.js 20+** (zero npm dependencies required):

```bash
# 1. Run automated MVP Profile 0.3 conformance & clinical engine test suite
node --test tests/conformance.test.mjs

# 2. Serve locally
python -m http.server 8080
# Open http://127.0.0.1:8080/
```

---

## Medical Disclaimer

RxGuard Commons provides informational evidence from curated clinical pharmacology rules, U.S. FDA openFDA, and NIH RxNorm. It does **not** provide medical diagnoses or prescriptions, and `"no matching alert found"` never guarantees safety. Always consult a licensed pharmacist or physician before changing medications.
