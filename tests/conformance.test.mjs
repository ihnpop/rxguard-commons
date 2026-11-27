import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

import { auditRegimen, resolveDrug } from "../js/clinical-db.js";
import { buildDosingSchedule } from "../js/scheduler.js";
import { registerActions as registerBridgeActions } from "../bridge/bridge-actions.js";
import { registerActions as registerSiteActions } from "../site-actions.js";
import { ActionRegistry, validateData } from "../runtime/action-transport.js";
import { ByokManager } from "../runtime/byok.js";
import { buildPrivacyReceipt, filterSlyData, sanitizeOutboundRequest, sha256Hex } from "../runtime/sly-firewall.js";
import { AgenticWebEngine, validateAgentNetwork } from "../runtime/engine.js";

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)));
const readJson = (rel) => JSON.parse(readFileSync(join(ROOT, rel), "utf8"));

test("1. All MVP Profile 0.3 public JSON artifacts parse and conform", () => {
  const manifest = readJson("agent-manifest.json");
  const network = readJson("rxguard_commons.network.json");
  const links = readJson("links.json");
  const agentMcp = readJson("agent-mcp.json");
  const bridgeManifest = readJson("bridge/agent-manifest.json");
  const a2aCard = readJson(".well-known/agent-card.json");
  const nsdeploy = readJson(".well-known/nsdeploy.json");

  assert.equal(manifest.profile, "worldwide-agentic-web-mvp-0.3");
  assert.equal(manifest.networks[0].name, "rxguard_commons");
  assert.equal(manifest.networks[0].front_man, "triage_coordinator");
  assert.equal(manifest.peer_policy.mode, "closed");
  assert.ok(manifest.allowed_peers.includes("https://chen931222.github.io"));
  assert.equal(links.version, 1);
  assert.ok(links.networks.rxguard_commons.recall_check);
  assert.equal(agentMcp.protocol, "nsdeploy-agent-mcp/v1");
  assert.equal(bridgeManifest.actions.module, "./bridge-actions.js");
  assert.equal(a2aCard.openAgenticWeb.profile, "worldwide-agentic-web-mvp-0.3");
  assert.equal(nsdeploy.protocol, "nsdeploy-link/v1");

  const check = validateAgentNetwork(network, manifest.networks[0].front_man);
  assert.equal(check.valid, true, check.errors.join("; "));
  assert.equal(check.agentCount, 4);
});

test("2. Clinical DB resolves brand aliases and detects major & contraindicated interactions", () => {
  assert.equal(resolveDrug("Advil").generic, "ibuprofen");
  assert.equal(resolveDrug("Coumadin").generic, "warfarin");
  assert.equal(resolveDrug("Synthroid").generic, "levothyroxine");

  const audit = auditRegimen(
    ["Coumadin", "Advil", "Synthroid", "Tums", "Amoxicillin"],
    { pregnancy_status: "pregnant", recorded_allergies: ["penicillin"], renal_impairment_flag: true }
  );

  assert.ok(audit.counts.major >= 1, "Warfarin + Ibuprofen should trigger MAJOR alert");
  assert.ok(audit.counts.contraindicated >= 2, "Pregnancy warfarin + penicillin allergy amoxicillin should trigger CONTRAINDICATED");
  assert.ok(audit.interactions.some((i) => i.pair.includes("levothyroxine") && i.spacingHours === 4));
});

test("3. Dosing scheduler automatically separates Levothyroxine and Calcium by >=4 hours", () => {
  const sched = buildDosingSchedule(["levothyroxine", "calcium carbonate", "warfarin"]);
  assert.ok(sched.spacingNotes.length >= 1);
  const early = sched.slots.find((s) => s.id === "early_morning_fasting");
  const noon = sched.slots.find((s) => s.id === "noon");
  assert.ok(early.items.some((i) => i.drug === "levothyroxine"));
  assert.ok(noon.items.some((i) => i.drug === "calcium carbonate"));
});

test("4. Bridge actions expose strictly read-only public actions with valid schemas", async () => {
  const reg = new ActionRegistry();
  registerBridgeActions({ register: (d) => reg.register(d) });
  const list = reg.list();
  assert.equal(list.length, 3);
  for (const act of list) {
    assert.equal(act.effect, "read");
    assert.equal(act.availability, "bridge");
    assert.ok(act.callerOrigins.includes("*"));
  }
  const checkAct = reg.get("check_drug_interactions");
  assert.throws(() => validateData(checkAct.inputSchema, { medications: [], extra: 1 }));
  const res = await checkAct.execute({ medications: ["sildenafil", "nitroglycerin"] });
  assert.equal(res.overallStatus, "CRITICAL_CONFLICT_FOUND");
});

test("5. sly_data firewall blocks private fields cross-origin and redacts PII & BYOK keys", async () => {
  const sly = {
    patient_name: "Elena Vance",
    pregnancy_status: "pregnant",
    recorded_allergies: ["penicillin"]
  };
  const filtered = filterSlyData(sly, { isCrossOrigin: true, allowedFields: [] });
  assert.equal(filtered.forwardedKeys.length, 0);
  assert.equal(filtered.blockedKeys.length, 3);

  const byok = new ByokManager(null);
  byok.save({ provider: "mozilla_otari", apiKey: "otari_secret_test_key_9999" });
  const pub = byok.getPublicSummary();
  assert.equal("apiKey" in pub, false);
  assert.equal(pub.byokActive, true);

  const scrubbed = sanitizeOutboundRequest(
    "Check recalls for Elena Vance (elena@example.com) using otari_secret_test_key_9999",
    sly,
    (t) => byok.scrubSecrets(t)
  );
  assert.equal(scrubbed.sanitizedText.includes("Elena Vance"), false);
  assert.equal(scrubbed.sanitizedText.includes("elena@example.com"), false);
  assert.equal(scrubbed.sanitizedText.includes("otari_secret_test_key_9999"), false);

  const receipt = await buildPrivacyReceipt({
    runId: "test-run",
    networkName: "rxguard_commons",
    routerSummary: pub,
    contactedOrigins: ["https://api.fda.gov"],
    consentDecisions: [],
    slyDataBlockedKeys: filtered.blockedKeys,
    redactions: scrubbed.redactions,
    toolCalls: [],
    actionReceipts: []
  });
  assert.equal(receipt.integrity.algorithm, "SHA-256");
  assert.equal(receipt.integrity.digest.length, 64);
  const { integrity, ...body } = receipt;
  assert.equal(await sha256Hex(JSON.stringify(body)), integrity.digest);
});

test("6. AgenticWebEngine passes all 7 MVP 0.3 Section 6 interop checks, HITL gate, and consent gate", async () => {
  const manifest = readJson("agent-manifest.json");
  const network = readJson("rxguard_commons.network.json");
  const links = readJson("links.json");

  let hitlCalled = false;
  let consentCalled = false;

  const engine = new AgenticWebEngine({
    manifest,
    network,
    links,
    byok: new ByokManager(null),
    consentHandler: async () => {
      consentCalled = true;
      return false; // Decline peer contact and verify zero fetch occurs
    },
    confirmActionHandler: async () => {
      hitlCalled = true;
      return false; // Cancel irreversible clear action
    },
    fetchImpl: async () => {
      throw new Error("Network fetch MUST NOT happen when consent is declined!");
    }
  });

  registerSiteActions(
    { register: (d) => engine.registerAction(d) },
    {
      getMedications: () => ["warfarin", "ibuprofen"],
      getSlyData: () => ({}),
      getCabinetSnapshot: () => ({ medications: ["warfarin", "ibuprofen"], hasPrivateProfile: false }),
      addMedication: (g) => ({ ok: true, added: g }),
      clearCabinet: () => ({ ok: true, cleared: true }),
      exportSignedSafetyCard: () => ({ ok: true })
    }
  );

  // Irreversible HITL cancellation
  const cancelRes = await engine.invokeLocalAction("clear_medication_cabinet", {}, { actionReceipts: [], trace: [] });
  assert.equal(hitlCalled, true);
  assert.equal(cancelRes.status, "cancelled");

  // Consent decline prevents fetch
  const peerRes = await engine.invokePeerNetwork(
    "https://chen931222.github.io/recalled/recall_check",
    "Check stroller recalls",
    { patient_name: "Elena Vance" },
    { callStack: [], depth: 0, remoteCalls: 0, slyDataBlockedKeys: [], redactions: [], consentDecisions: [], contactedOrigins: [], trace: [] }
  );
  assert.equal(consentCalled, true);
  assert.equal(peerRes.status, "declined");

  // Full 7-point Section 6 self-test
  const report = await engine.runInteropSelfTest({ patient_name: "Elena Vance" });
  assert.equal(report.allPassed, true, JSON.stringify(report.checks, null, 2));
  assert.equal(report.passedCount, 7);
});
