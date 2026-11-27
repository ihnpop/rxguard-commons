/**
 * RxGuard Commons — Main Clinical HUD & Open Agentic Web Workbench Controller.
 */

import { auditRegimen, DRUG_CATALOG, resolveDrug } from "./clinical-db.js";
import { fetchFdaDrugLabel, fetchFdaDrugRecalls } from "./fda-client.js";
import { buildDosingSchedule } from "./scheduler.js";
import { registerActions } from "../site-actions.js";
import { ByokManager, PROVIDER_PRESETS } from "../runtime/byok.js";
import { AgenticWebEngine } from "../runtime/engine.js";
import { buildPrivacyReceipt } from "../runtime/sly-firewall.js";

const SCENARIOS = {
  cardio_pain: {
    meds: ["warfarin", "ibuprofen", "levothyroxine", "calcium carbonate"],
    pregnancy: "none",
    allergies: "penicillin",
    renal: false
  },
  antibiotic_mineral: {
    meds: ["ciprofloxacin", "calcium carbonate", "ferrous sulfate", "metformin"],
    pregnancy: "none",
    allergies: "",
    renal: true
  },
  pregnancy_check: {
    meds: ["lisinopril", "warfarin", "ibuprofen", "amoxicillin"],
    pregnancy: "pregnant",
    allergies: "penicillin",
    renal: false
  },
  statin_macrolide: {
    meds: ["simvastatin", "clarithromycin", "clopidogrel", "omeprazole"],
    pregnancy: "none",
    allergies: "",
    renal: false
  }
};

const state = {
  medications: [...SCENARIOS.cardio_pain.meds],
  engine: null,
  byok: new ByokManager(),
  lastReceipt: null,
  lastAudit: null,
  lastFdaRecalls: 0
};

function esc(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function getSlyData() {
  const nameEl = document.getElementById("sly-name");
  const pregEl = document.getElementById("sly-pregnancy");
  const algEl = document.getElementById("sly-allergies");
  const renEl = document.getElementById("sly-renal");
  return {
    patient_name: nameEl?.value?.trim() || "",
    pregnancy_status: pregEl?.value || "none",
    recorded_allergies: (algEl?.value || "")
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean),
    renal_impairment_flag: Boolean(renEl?.checked)
  };
}

function showConsentDialog(details) {
  return new Promise((resolve) => {
    const dialog = document.getElementById("dialog-consent");
    const box = document.getElementById("consent-details");
    const btnOk = document.getElementById("btn-consent-approve");
    const btnNo = document.getElementById("btn-consent-deny");

    box.innerHTML = `
      <div><strong>Destination Origin:</strong> <code>${esc(details.origin)}</code></div>
      <div><strong>Target Peer Network:</strong> ${esc(details.label)} (<code>${esc(details.networkName)}</code>)</div>
      <div><strong>Purpose:</strong> ${esc(details.purpose)}</div>
      <div><strong>Sanitized Outbound Preview:</strong> <code>${esc(details.requestPreview)}</code></div>
      <div><strong>Private sly_data Forwarded:</strong> <span class="badge badge-emerald">NONE (${details.slyDataBlocked.length} local fields blocked)</span></div>
      <div><strong>BYOK API Key Shared With Peer:</strong> <span class="badge badge-emerald">NO (Isolated to Caller Router)</span></div>
    `;

    const finish = (decision) => {
      btnOk.onclick = null;
      btnNo.onclick = null;
      dialog.close();
      resolve(decision);
    };
    btnOk.onclick = () => finish(true);
    btnNo.onclick = () => finish(false);
    dialog.addEventListener("cancel", (e) => {
      e.preventDefault();
      finish(false);
    }, { once: true });

    dialog.showModal();
  });
}

function showHitlDialog(details) {
  return new Promise((resolve) => {
    const dialog = document.getElementById("dialog-hitl");
    const pre = document.getElementById("hitl-details");
    const btnOk = document.getElementById("btn-hitl-confirm");
    const btnNo = document.getElementById("btn-hitl-cancel");

    pre.textContent = JSON.stringify(details, null, 2);
    const finish = (decision) => {
      btnOk.onclick = null;
      btnNo.onclick = null;
      dialog.close();
      resolve(decision);
    };
    btnOk.onclick = () => finish(true);
    btnNo.onclick = () => finish(false);
    dialog.addEventListener("cancel", (e) => {
      e.preventDefault();
      finish(false);
    }, { once: true });

    dialog.showModal();
  });
}

function renderCabinet() {
  const ul = document.getElementById("cabinet-list");
  document.getElementById("kpi-med-count").textContent = String(state.medications.length);

  if (!state.medications.length) {
    ul.innerHTML = `<li class="empty-state">No medications in cabinet. Add a drug above or select a clinical scenario.</li>`;
    return;
  }

  ul.innerHTML = state.medications
    .map((med, idx) => {
      const info = resolveDrug(med);
      return `
        <li class="cabinet-item">
          <div>
            <div class="cabinet-drug-name">${esc(info.generic)}</div>
            <div class="cabinet-drug-class">${esc(info.drugClass)}</div>
          </div>
          <button type="button" class="remove-btn" data-remove-idx="${idx}" aria-label="Remove ${esc(info.generic)}">&times;</button>
        </li>
      `;
    })
    .join("");

  ul.querySelectorAll("[data-remove-idx]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const idx = Number(btn.getAttribute("data-remove-idx"));
      state.medications.splice(idx, 1);
      refreshLocalClinicalViews();
      refreshLiveFdaRadar();
    });
  });
}

function renderAuditAndSchedule() {
  const slyData = getSlyData();
  const audit = auditRegimen(state.medications, slyData);
  state.lastAudit = audit;

  const totalAlerts = audit.counts.contraindicated + audit.counts.major + audit.counts.moderate;
  const kpiAlerts = document.getElementById("kpi-alert-count");
  const kpiMeta = document.getElementById("kpi-alert-meta");
  kpiAlerts.textContent = String(totalAlerts);
  kpiAlerts.className = `kpi-value ${totalAlerts > 0 ? "kpi-alert" : "kpi-safe"}`;
  kpiMeta.textContent = `${audit.counts.contraindicated} critical · ${audit.counts.major} major · ${audit.counts.moderate} mod`;

  const badge = document.getElementById("overall-status-badge");
  if (audit.counts.contraindicated > 0) {
    badge.className = "badge badge-crimson";
    badge.textContent = "Critical Conflict";
  } else if (audit.counts.major > 0) {
    badge.className = "badge badge-amber";
    badge.textContent = "Major Alert";
  } else if (audit.counts.moderate > 0) {
    badge.className = "badge badge-blue";
    badge.textContent = "Spacing / Caution";
  } else {
    badge.className = "badge badge-emerald";
    badge.textContent = "No Checked Conflicts";
  }

  const out = document.getElementById("interaction-results");
  const blocks = [];

  for (const alert of audit.localProfileAlerts) {
    blocks.push(`
      <div class="alert-card alert-${esc(alert.severity)}">
        <div class="alert-head">
          <span class="alert-title">${esc(alert.drug.toUpperCase())} — ${esc(alert.category)}</span>
          <span class="badge badge-crimson">${esc(alert.severity)}</span>
        </div>
        <p class="alert-body">${esc(alert.message)}</p>
        <div class="alert-cite">Evaluated locally via browser-only sly_data (0 bytes transmitted)</div>
      </div>
    `);
  }

  for (const item of audit.interactions) {
    const bClass = item.severity === "CONTRAINDICATED" ? "badge-crimson" : item.severity === "MAJOR" ? "badge-amber" : "badge-blue";
    blocks.push(`
      <div class="alert-card alert-${esc(item.severity)}">
        <div class="alert-head">
          <span class="alert-title">${esc(item.drugs.map((d) => d.toUpperCase()).join(" + "))} — ${esc(item.title)}</span>
          <span class="badge ${bClass}">${esc(item.severity)}</span>
        </div>
        <p class="alert-body"><strong>Mechanism:</strong> ${esc(item.mechanism)}<br/><strong>Guidance:</strong> ${esc(item.action)}</p>
        <div class="alert-cite">Source: ${esc(item.citation)}</div>
      </div>
    `);
  }

  for (const dup of audit.duplications) {
    blocks.push(`
      <div class="alert-card alert-MODERATE">
        <div class="alert-head">
          <span class="alert-title">Duplicate Class: ${esc(dup.drugClass)}</span>
          <span class="badge badge-blue">DUPLICATION</span>
        </div>
        <p class="alert-body">${esc(dup.note)} (${esc(dup.drugs.join(", "))})</p>
      </div>
    `);
  }

  if (!blocks.length) {
    blocks.push(`
      <div class="alert-card alert-SAFE">
        <div class="alert-head">
          <span class="alert-title">No matching interaction found in checked clinical rules</span>
          <span class="badge badge-emerald">CHECKED</span>
        </div>
        <p class="alert-body">${esc(audit.disclaimer)}</p>
      </div>
    `);
  }
  out.innerHTML = blocks.join("");

  // Render Schedule
  const schedule = buildDosingSchedule(state.medications, slyData);
  const notesEl = document.getElementById("schedule-notes");
  const noteHtml = [];
  for (const n of schedule.spacingNotes) {
    noteHtml.push(`<div class="alert-card alert-SAFE"><p class="alert-body"><strong>Auto-Separated:</strong> ${esc(n)}</p></div>`);
  }
  for (const u of schedule.unresolvableByTiming) {
    noteHtml.push(`<div class="alert-card alert-MAJOR"><p class="alert-body"><strong>Clinician Review Required:</strong> ${esc(u)}</p></div>`);
  }
  notesEl.innerHTML = noteHtml.join("");

  const grid = document.getElementById("schedule-grid");
  const activeSlots = schedule.slots.filter((s) => s.items.length > 0);
  if (!activeSlots.length) {
    grid.innerHTML = `<div class="empty-state">Add medications to compute a conflict-free daily schedule.</div>`;
  } else {
    grid.innerHTML = activeSlots
      .map(
        (slot) => `
          <div class="slot-box">
            <div class="slot-title">${esc(slot.label)}</div>
            ${slot.items
              .map(
                (m) => `
                  <div class="slot-med">
                    <div><strong>${esc(m.drug)}</strong> <span class="badge badge-teal">${esc(m.badge)}</span></div>
                    <div class="cabinet-drug-class">${esc(m.note)}</div>
                  </div>
                `
              )
              .join("")}
          </div>
        `
      )
      .join("");
  }
}

async function refreshLiveFdaRadar() {
  const container = document.getElementById("fda-results");
  const badge = document.getElementById("fda-live-badge");
  const kpiRecall = document.getElementById("kpi-recall-count");
  const kpiMeta = document.getElementById("kpi-recall-meta");

  const drugs = state.medications.slice(0, 3);
  if (!drugs.length) {
    container.innerHTML = `<div class="empty-state">Add medications to query live U.S. FDA recalls and boxed warnings.</div>`;
    kpiRecall.textContent = "0";
    kpiMeta.textContent = "Cabinet empty";
    return;
  }

  badge.textContent = "Fetching openFDA…";
  container.innerHTML = `<div class="empty-state">Querying live U.S. FDA openFDA &amp; NIH RxNav APIs (generic drug names only)…</div>`;

  try {
    const results = await Promise.all(
      drugs.map(async (drug) => {
        const [label, recall] = await Promise.all([
          fetchFdaDrugLabel(drug),
          fetchFdaDrugRecalls(drug, 2)
        ]);
        return { drug, label, recall };
      })
    );

    const totalRecalls = results.reduce((acc, r) => acc + (r.recall.recalls?.length || 0), 0);
    const boxedCount = results.filter((r) => r.label.hasBoxedWarning).length;
    state.lastFdaRecalls = totalRecalls;

    kpiRecall.textContent = String(totalRecalls);
    kpiMeta.textContent = `${boxedCount} boxed warning(s) live`;
    badge.textContent = "Live openFDA Verified";

    container.innerHTML = results
      .map(({ drug, label, recall }) => {
        const rxTag = label.rxcui ? `RxCUI ${esc(label.rxcui)}` : "RxCUI n/a";
        const bwBadge = label.hasBoxedWarning
          ? `<span class="badge badge-crimson">FDA BOXED WARNING</span>`
          : `<span class="badge badge-emerald">No Boxed Warning</span>`;

        const recallRows = (recall.recalls || [])
          .map(
            (rc) => `
              <div style="margin-top:6px;padding-top:6px;border-top:1px solid var(--border);font-size:0.82rem;">
                <span class="badge ${rc.classification === "Class I" ? "badge-crimson" : "badge-amber"}">${esc(rc.classification)}</span>
                <strong>${esc(rc.recallNumber)}</strong> (${esc(rc.reportDate)}) — ${esc(rc.recallingFirm)}
                <div class="cabinet-drug-class">${esc(rc.reasonForRecall)}</div>
              </div>
            `
          )
          .join("");

        return `
          <div class="alert-card ${label.hasBoxedWarning ? "alert-MAJOR" : ""}">
            <div class="alert-head">
              <span class="alert-title">${esc(drug.toUpperCase())} <code style="font-size:0.76rem">${rxTag}</code></span>
              ${bwBadge}
            </div>
            <p class="alert-body">
              ${
                label.boxedWarning
                  ? `<strong>Boxed Warning Excerpt:</strong> ${esc(label.boxedWarning)}`
                  : label.warningsExcerpt
                    ? `<strong>FDA Warnings Excerpt:</strong> ${esc(label.warningsExcerpt)}`
                    : esc(label.message || label.error || "Label metadata fetched from openFDA.")
              }
            </p>
            ${
              recallRows
                ? recallRows
                : `<div class="alert-cite">Live FDA Enforcement Check: 0 recent recalls matched "${esc(drug)}".</div>`
            }
          </div>
        `;
      })
      .join("");
  } catch (err) {
    badge.textContent = "FDA Offline";
    container.innerHTML = `<div class="alert-card alert-MAJOR"><p class="alert-body">Live FDA lookup error: ${esc(err.message)}</p></div>`;
  }
}

function refreshLocalClinicalViews() {
  renderCabinet();
  renderAuditAndSchedule();
}

function updateRouterUi() {
  const summary = state.byok.getPublicSummary();
  const pill = document.getElementById("router-pill-label");
  const badge = document.getElementById("chat-mode-badge");
  const dot = document.getElementById("router-dot");

  if (summary.byokActive) {
    pill.textContent = `BYOK: ${summary.provider} (${summary.model})`;
    badge.textContent = `BYOK · ${summary.model}`;
    badge.className = "badge badge-blue";
    dot.style.background = "var(--accent)";
  } else {
    pill.textContent = "Zero-Key Grounded Mode";
    badge.textContent = "Zero-Key Deterministic";
    badge.className = "badge badge-emerald";
    dot.style.background = "var(--emerald)";
  }
}

function highlightActiveAgents(activeList) {
  document.querySelectorAll(".agent-node").forEach((el) => {
    const name = el.getAttribute("data-agent");
    el.classList.toggle("active-node", activeList.includes(name));
  });
}

function renderSafeMarkdown(text) {
  return esc(text)
    .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
    .replace(/\*(.+?)\*/g, "<em>$1</em>")
    .replace(/`([^`]+)`/g, "<code>$1</code>")
    .replace(/\n/g, "<br/>");
}

function appendChatMessage(role, text, meta = "") {
  const log = document.getElementById("chat-log");
  const div = document.createElement("div");
  div.className = `chat-msg ${role === "user" ? "chat-user" : "chat-assistant"}`;
  if (role === "assistant") {
    div.innerHTML = renderSafeMarkdown(text);
  } else {
    div.textContent = text;
  }
  if (meta) {
    const m = document.createElement("div");
    m.className = "chat-meta";
    m.textContent = meta;
    div.appendChild(m);
  }
  log.appendChild(div);
  log.scrollTop = log.scrollHeight;
}

async function runAgentChat(promptText) {
  const trimmed = String(promptText || "").trim();
  if (!trimmed || !state.engine) return;

  const btn = document.getElementById("btn-send-chat");
  btn.disabled = true;
  appendChatMessage("user", trimmed);

  try {
    const out = await state.engine.runQuery(trimmed, {
      medications: [...state.medications],
      slyData: getSlyData()
    });
    highlightActiveAgents(out.activeAgents);
    state.lastReceipt = out.receipt;
    document.getElementById("receipt-viewer").textContent = JSON.stringify(out.receipt, null, 2);

    const kpiPrivacyMeta = document.getElementById("kpi-privacy-meta");
    kpiPrivacyMeta.textContent = `SHA-256 ${out.receipt.integrity.digest.slice(0, 10)}…`;

    appendChatMessage(
      "assistant",
      out.answer,
      `Agents: ${out.activeAgents.join(" -> ")} | Receipt SHA-256: ${out.receipt.integrity.digest.slice(0, 14)}…`
    );
  } catch (err) {
    appendChatMessage("assistant", `Runtime error: ${err.message}`);
  } finally {
    btn.disabled = false;
  }
}

async function handlePeerCardInvoke(peerUrl, queryText) {
  const out = document.getElementById("peer-output");
  out.innerHTML = `<div class="empty-state">Evaluating origin policy &amp; preparing Consent Card for <code>${esc(peerUrl)}</code>…</div>`;

  const ctx = {
    runId: `peer-${Date.now().toString(36)}`,
    depth: 0,
    invocations: 1,
    remoteCalls: 0,
    callStack: ["triage_coordinator"],
    contactedOrigins: [],
    consentDecisions: [],
    slyDataBlockedKeys: [],
    redactions: [],
    toolCalls: [],
    actionReceipts: [],
    trace: []
  };

  try {
    const res = await state.engine.invokePeerNetwork(peerUrl, queryText, getSlyData(), ctx, { tryBridge: true });
    if (res.status === "declined") {
      out.innerHTML = `
        <div class="alert-card alert-MODERATE">
          <div class="alert-head"><span class="alert-title">Consent Declined by Visitor</span><span class="badge badge-blue">NO NETWORK SENT</span></div>
          <p class="alert-body">${esc(res.message)}</p>
        </div>
      `;
      return;
    }

    const receipt = await buildPrivacyReceipt({
      runId: ctx.runId,
      networkName: "rxguard_commons",
      routerSummary: state.byok.getPublicSummary(),
      contactedOrigins: ctx.contactedOrigins,
      consentDecisions: ctx.consentDecisions,
      slyDataBlockedKeys: [...new Set(ctx.slyDataBlockedKeys)],
      redactions: [...new Set(ctx.redactions)],
      toolCalls: [{ agent: "triage_coordinator", tool: peerUrl, status: "succeeded" }],
      actionReceipts: []
    });
    state.lastReceipt = receipt;
    document.getElementById("receipt-viewer").textContent = JSON.stringify(receipt, null, 2);

    out.innerHTML = `
      <div class="alert-card alert-SAFE">
        <div class="alert-head">
          <span class="alert-title">Peer Loaded &amp; Verified: ${esc(res.brand)} (${esc(res.networkName)})</span>
          <span class="badge badge-emerald">CORS + MVP 0.3 OK</span>
        </div>
        <p class="alert-body">${esc(res.reply)}</p>
        <div class="alert-cite">
          Origin: ${esc(res.origin)} | Front Agent: ${esc(res.frontMan)} (${res.agentCount} agents) |
          sly_data Blocked: [${esc(res.slyDataBlocked.join(", ") || "none")}] |
          Redactions: [${esc(res.redactionsApplied.join(", ") || "none")}] |
          Receipt SHA-256: ${esc(receipt.integrity.digest.slice(0, 18))}…
        </div>
      </div>
    `;
  } catch (err) {
    out.innerHTML = `
      <div class="alert-card alert-CONTRAINDICATED">
        <div class="alert-head">
          <span class="alert-title">Fail-Closed Policy / Security Block</span>
          <span class="badge badge-crimson">BLOCKED</span>
        </div>
        <p class="alert-body">${esc(err.message)}</p>
        <div class="alert-cite">Zero bytes transmitted to blocked origin.</div>
      </div>
    `;
  }
}

async function renderInteropSelfTest() {
  const container = document.getElementById("interop-results");
  container.innerHTML = `<div class="empty-state">Running 7-point MVP Profile 0.3 interoperability audit…</div>`;
  const report = await state.engine.runInteropSelfTest(getSlyData());
  container.innerHTML = report.checks
    .map(
      (c) => `
        <div class="alert-card ${c.passed ? "alert-SAFE" : "alert-CONTRAINDICATED"}">
          <div class="alert-head">
            <span class="alert-title">${esc(c.id)} · ${esc(c.name)}</span>
            <span class="badge ${c.passed ? "badge-emerald" : "badge-crimson"}">${c.passed ? "PASS" : "FAIL"}</span>
          </div>
          <p class="alert-body">${esc(c.detail)}</p>
        </div>
      `
    )
    .join("");
}

function wireByokModal() {
  const dialog = document.getElementById("dialog-byok");
  const sel = document.getElementById("byok-provider");
  const baseInput = document.getElementById("byok-base-url");
  const modelInput = document.getElementById("byok-model");
  const keyInput = document.getElementById("byok-key");

  sel.innerHTML = Object.values(PROVIDER_PRESETS)
    .map((p) => `<option value="${esc(p.id)}">${esc(p.label)}</option>`)
    .join("");

  const syncFieldsFromProfile = () => {
    sel.value = state.byok.profile.provider;
    baseInput.value = state.byok.profile.baseUrl;
    modelInput.value = state.byok.profile.model;
    keyInput.value = state.byok.profile.apiKey;
  };

  sel.addEventListener("change", () => {
    const preset = PROVIDER_PRESETS[sel.value];
    if (preset) {
      baseInput.value = preset.baseUrl;
      modelInput.value = preset.defaultModel;
    }
  });

  document.getElementById("btn-open-byok").addEventListener("click", () => {
    syncFieldsFromProfile();
    dialog.showModal();
  });
  document.getElementById("btn-close-byok").addEventListener("click", () => dialog.close());
  document.getElementById("btn-cancel-byok").addEventListener("click", () => dialog.close());

  document.getElementById("btn-delete-byok").addEventListener("click", () => {
    state.byok.deleteProfile();
    syncFieldsFromProfile();
    updateRouterUi();
    dialog.close();
  });

  document.getElementById("byok-form").addEventListener("submit", (e) => {
    e.preventDefault();
    state.byok.save({
      provider: sel.value,
      baseUrl: baseInput.value,
      model: modelInput.value,
      apiKey: keyInput.value
    });
    updateRouterUi();
    dialog.close();
  });
}

async function init() {
  // Populate drug datalist suggestions
  const datalist = document.getElementById("drug-suggestions");
  datalist.innerHTML = DRUG_CATALOG.map((d) => `<option value="${esc(d.generic)}">${esc(d.brands.join(", "))}</option>`).join("");

  // Load Open Agentic Web public artifacts
  const [manifest, network, links] = await Promise.all([
    fetch("./agent-manifest.json").then((r) => r.json()),
    fetch("./rxguard_commons.network.json").then((r) => r.json()),
    fetch("./links.json").then((r) => r.json())
  ]);

  // Attach host adapter for site-actions.js
  const hostAdapter = {
    getMedications: () => [...state.medications],
    getSlyData,
    getCabinetSnapshot: () => ({
      medications: [...state.medications],
      hasPrivateProfile: Boolean(getSlyData().patient_name || getSlyData().recorded_allergies.length || getSlyData().pregnancy_status !== "none")
    }),
    addMedication: (generic) => {
      if (!state.medications.includes(generic)) {
        state.medications.push(generic);
        refreshLocalClinicalViews();
        refreshLiveFdaRadar();
      }
      return { ok: true, added: generic, count: state.medications.length };
    },
    clearCabinet: () => {
      state.medications = [];
      refreshLocalClinicalViews();
      refreshLiveFdaRadar();
      return { ok: true, cleared: true };
    },
    exportSignedSafetyCard: async () => {
      const audit = auditRegimen(state.medications, getSlyData());
      const schedule = buildDosingSchedule(state.medications, getSlyData());
      const receipt = await buildPrivacyReceipt({
        runId: `card-${Date.now().toString(36)}`,
        networkName: "rxguard_commons",
        routerSummary: state.byok.getPublicSummary(),
        contactedOrigins: ["https://api.fda.gov", "https://rxnav.nlm.nih.gov"],
        consentDecisions: [],
        slyDataBlockedKeys: Object.keys(getSlyData()),
        redactions: ["patient_name_omitted"],
        toolCalls: [{ agent: "care_plan_writer", tool: "website_export_signed_safety_card", status: "succeeded" }],
        actionReceipts: [{ action: "export_signed_safety_card", effect: "irreversible", status: "succeeded" }]
      });
      const cardPayload = {
        title: "RxGuard Commons — Signed Medication Safety Card",
        generatedAt: new Date().toISOString(),
        medications: state.medications,
        overallStatus: audit.overallStatus,
        interactions: audit.interactions,
        schedule: schedule.slots.filter((s) => s.items.length > 0),
        privacyReceipt: receipt
      };
      state.lastReceipt = receipt;
      document.getElementById("receipt-viewer").textContent = JSON.stringify(receipt, null, 2);

      // Trigger clean JSON download in browser
      const blob = new Blob([JSON.stringify(cardPayload, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `rxguard-safety-card-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      return { ok: true, digest: receipt.integrity.digest };
    }
  };
  globalThis.__RXGUARD_HOST__ = hostAdapter;

  state.engine = new AgenticWebEngine({
    manifest,
    network,
    links,
    byok: state.byok,
    consentHandler: showConsentDialog,
    confirmActionHandler: showHitlDialog
  });
  registerActions({ register: (def) => state.engine.registerAction(def) }, hostAdapter);

  // Tabs switching
  document.querySelectorAll(".tab-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const target = btn.getAttribute("data-tab");
      document.querySelectorAll(".tab-btn").forEach((b) => {
        b.classList.toggle("active", b === btn);
        b.setAttribute("aria-selected", String(b === btn));
      });
      document.querySelectorAll(".tab-panel").forEach((p) => {
        p.classList.toggle("active", p.id === `panel-${target}`);
      });
      if (target === "conformance") renderInteropSelfTest();
    });
  });

  // Theme toggle
  document.getElementById("btn-theme-toggle").addEventListener("click", () => {
    const html = document.documentElement;
    html.setAttribute("data-theme", html.getAttribute("data-theme") === "dark" ? "light" : "dark");
  });

  // Add medication form
  document.getElementById("add-med-form").addEventListener("submit", (e) => {
    e.preventDefault();
    const input = document.getElementById("med-input");
    const resolved = resolveDrug(input.value);
    if (!resolved) return;
    if (!state.medications.includes(resolved.generic)) {
      state.medications.push(resolved.generic);
    }
    input.value = "";
    refreshLocalClinicalViews();
    refreshLiveFdaRadar();
  });

  // Scenario presets
  document.querySelectorAll("[data-preset]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const sc = SCENARIOS[btn.getAttribute("data-preset")];
      if (!sc) return;
      state.medications = [...sc.meds];
      document.getElementById("sly-pregnancy").value = sc.pregnancy;
      document.getElementById("sly-allergies").value = sc.allergies;
      document.getElementById("sly-renal").checked = sc.renal;
      refreshLocalClinicalViews();
      refreshLiveFdaRadar();
    });
  });

  // Private sly_data live re-audit (100% browser-local)
  ["sly-name", "sly-pregnancy", "sly-allergies", "sly-renal"].forEach((id) => {
    document.getElementById(id).addEventListener("change", () => renderAuditAndSchedule());
    document.getElementById(id).addEventListener("input", () => renderAuditAndSchedule());
  });

  // Action buttons (including HITL irreversible actions routed through runtime!)
  document.getElementById("btn-refresh-fda").addEventListener("click", () => refreshLiveFdaRadar());
  document.getElementById("btn-export-card").addEventListener("click", async () => {
    await state.engine.invokeLocalAction("export_signed_safety_card", { include_redacted_summary: true }, { actionReceipts: [], trace: [] });
  });
  document.getElementById("btn-clear-cabinet").addEventListener("click", async () => {
    await state.engine.invokeLocalAction("clear_medication_cabinet", {}, { actionReceipts: [], trace: [] });
  });

  // Chat form & sample prompts
  document.getElementById("chat-form").addEventListener("submit", (e) => {
    e.preventDefault();
    const input = document.getElementById("chat-input");
    const q = input.value;
    input.value = "";
    runAgentChat(q);
  });
  document.querySelectorAll(".sample-prompt-btn").forEach((btn) => {
    btn.addEventListener("click", () => runAgentChat(btn.getAttribute("data-prompt")));
  });

  document.getElementById("btn-copy-receipt").addEventListener("click", async () => {
    const text = document.getElementById("receipt-viewer").textContent;
    if (navigator.clipboard) await navigator.clipboard.writeText(text);
  });

  // Peer buttons
  document.querySelectorAll(".btn-invoke-peer").forEach((btn) => {
    btn.addEventListener("click", () => {
      handlePeerCardInvoke(btn.getAttribute("data-peer-url"), btn.getAttribute("data-peer-query"));
    });
  });

  // Interop self-test button
  document.getElementById("btn-run-interop").addEventListener("click", () => renderInteropSelfTest());

  wireByokModal();
  updateRouterUi();
  refreshLocalClinicalViews();
  refreshLiveFdaRadar();
  renderInteropSelfTest();

  appendChatMessage(
    "assistant",
    "Welcome to RxGuard Commons (4-Agent Open Agentic Web Studio). Select a prompt above or ask a question — I will orchestrate interaction_auditor, recall_watchdog (live openFDA), care_plan_writer, and consent-gated peer sites while keeping your sly_data strictly inside your browser."
  );
}

init().catch((err) => {
  console.error("RxGuard Commons initialization error:", err);
});
