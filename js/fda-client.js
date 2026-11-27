/**
 * Live CORS-enabled public health API client for RxGuard Commons.
 * Connects directly from the visitor's browser to:
 *  - U.S. FDA openFDA Drug Labeling API (https://api.fda.gov/drug/label.json)
 *  - U.S. FDA openFDA Drug Enforcement Recall API (https://api.fda.gov/drug/enforcement.json)
 *  - U.S. NIH NLM RxNav API (https://rxnav.nlm.nih.gov/REST/rxcui.json)
 *
 * Privacy guarantee: Only generic medication names are transmitted. No patient sly_data ever leaves the browser.
 */

const CACHE = new Map();
const CACHE_TTL_MS = 5 * 60 * 1000;

function sanitizeDrugQuery(drugName) {
  return String(drugName || "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, "")
    .slice(0, 60);
}

function getCached(key) {
  const hit = CACHE.get(key);
  if (!hit) return null;
  if (Date.now() - hit.ts > CACHE_TTL_MS) {
    CACHE.delete(key);
    return null;
  }
  return hit.data;
}

function setCached(key, data) {
  CACHE.set(key, { ts: Date.now(), data });
  return data;
}

async function fetchJsonWithTimeout(url, fetchImpl = globalThis.fetch, timeoutMs = 10000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetchImpl.call(globalThis, url, {
      method: "GET",
      headers: { Accept: "application/json" },
      signal: controller.signal
    });
    if (response.status === 404) {
      return { status: 404, data: null };
    }
    if (!response.ok) {
      throw new Error(`HTTP ${response.status} from ${new URL(url).origin}`);
    }
    return { status: response.status, data: await response.json() };
  } finally {
    clearTimeout(timer);
  }
}

function truncateExcerpt(arr, maxLen = 420) {
  if (!Array.isArray(arr) || !arr.length) return null;
  const text = String(arr[0]).replace(/\s+/g, " ").trim();
  if (text.length <= maxLen) return text;
  return `${text.slice(0, maxLen).trim()}…`;
}

/**
 * Resolve NIH RxNorm Concept Unique Identifier (RxCUI).
 */
export async function lookupRxCui(drugName, fetchImpl = globalThis.fetch) {
  const q = sanitizeDrugQuery(drugName);
  if (!q) return { query: "", rxcui: null, source: "NIH RxNav" };
  const key = `rxcui:${q}`;
  const cached = getCached(key);
  if (cached) return cached;

  const url = `https://rxnav.nlm.nih.gov/REST/rxcui.json?name=${encodeURIComponent(q)}`;
  try {
    const { data } = await fetchJsonWithTimeout(url, fetchImpl);
    const idList = data?.idGroup?.rxnormId || [];
    return setCached(key, {
      query: q,
      rxcui: idList[0] || null,
      source: "NIH NLM RxNav",
      endpoint: url
    });
  } catch (error) {
    return { query: q, rxcui: null, source: "NIH NLM RxNav", error: String(error.message || error) };
  }
}

/**
 * Fetch live U.S. FDA Drug Labeling (Boxed Warning, Contraindications, Drug Interactions, Warnings).
 */
export async function fetchFdaDrugLabel(drugName, fetchImpl = globalThis.fetch) {
  const q = sanitizeDrugQuery(drugName);
  if (!q) return { ok: false, error: "Empty drug name." };
  const key = `label:${q}`;
  const cached = getCached(key);
  if (cached) return cached;

  const search = encodeURIComponent(`openfda.generic_name:"${q}"+openfda.brand_name:"${q}"`);
  const url = `https://api.fda.gov/drug/label.json?search=${search}&limit=1`;
  try {
    const [{ status, data }, rxInfo] = await Promise.all([
      fetchJsonWithTimeout(url, fetchImpl),
      lookupRxCui(q, fetchImpl)
    ]);

    if (status === 404 || !data?.results?.length) {
      return setCached(key, {
        ok: true,
        found: false,
        drug: q,
        rxcui: rxInfo.rxcui,
        source: "U.S. FDA openFDA Drug Labeling",
        sourceUrl: url,
        message: `No exact openFDA drug label matched "${q}".`
      });
    }

    const r = data.results[0];
    const openfda = r.openfda || {};
    const result = {
      ok: true,
      found: true,
      drug: q,
      rxcui: rxInfo.rxcui || (openfda.rxcui ? openfda.rxcui[0] : null),
      brandNames: (openfda.brand_name || []).slice(0, 4),
      genericNames: (openfda.generic_name || []).slice(0, 4),
      manufacturer: (openfda.manufacturer_name || [])[0] || "Unknown",
      route: (openfda.route || []).slice(0, 3),
      effectiveTime: r.effective_time || null,
      hasBoxedWarning: Array.isArray(r.boxed_warning) && r.boxed_warning.length > 0,
      boxedWarning: truncateExcerpt(r.boxed_warning, 520),
      contraindications: truncateExcerpt(r.contraindications, 420),
      drugInteractionsExcerpt: truncateExcerpt(r.drug_interactions, 420),
      warningsExcerpt: truncateExcerpt(r.warnings || r.warnings_and_cautions, 420),
      source: "U.S. FDA openFDA Drug Labeling",
      sourceUrl: url
    };
    return setCached(key, result);
  } catch (error) {
    return {
      ok: false,
      found: false,
      drug: q,
      source: "U.S. FDA openFDA Drug Labeling",
      error: String(error.message || error)
    };
  }
}

/**
 * Fetch live U.S. FDA Drug Enforcement Recalls (Class I, II, III) for a specific drug or latest nationwide recalls.
 */
export async function fetchFdaDrugRecalls(drugName = "", limit = 5, fetchImpl = globalThis.fetch) {
  const q = sanitizeDrugQuery(drugName);
  const safeLimit = Math.min(Math.max(Number(limit) || 5, 1), 10);
  const key = `recalls:${q || "__latest__"}:${safeLimit}`;
  const cached = getCached(key);
  if (cached) return cached;

  const base = "https://api.fda.gov/drug/enforcement.json";
  const url = q
    ? `${base}?search=product_description:${encodeURIComponent(`"${q}"`)}&sort=report_date:desc&limit=${safeLimit}`
    : `${base}?sort=report_date:desc&limit=${safeLimit}`;

  try {
    const { status, data } = await fetchJsonWithTimeout(url, fetchImpl);
    if (status === 404 || !data?.results?.length) {
      return setCached(key, {
        ok: true,
        query: q || "latest_fda_recalls",
        totalMatches: 0,
        recalls: [],
        source: "U.S. FDA openFDA Drug Enforcement API",
        sourceUrl: url,
        note: q
          ? `No matching FDA drug enforcement recall found for "${q}". Note: absence of a match does not guarantee safety; verify lot numbers directly on fda.gov.`
          : "No recent recalls returned."
      });
    }

    const recalls = data.results.map((item) => ({
      recallNumber: item.recall_number || item.event_id || "N/A",
      classification: item.classification || "Unclassified",
      status: item.status || "Unknown",
      reportDate: item.report_date
        ? `${item.report_date.slice(0, 4)}-${item.report_date.slice(4, 6)}-${item.report_date.slice(6, 8)}`
        : "Unknown",
      recallingFirm: item.recalling_firm || "Unknown firm",
      productDescription: String(item.product_description || "").slice(0, 220),
      reasonForRecall: String(item.reason_for_recall || "").slice(0, 260),
      distributionPattern: String(item.distribution_pattern || "").slice(0, 120)
    }));

    return setCached(key, {
      ok: true,
      query: q || "latest_fda_recalls",
      totalMatches: data?.meta?.results?.total || recalls.length,
      recalls,
      source: "U.S. FDA openFDA Drug Enforcement API",
      sourceUrl: url,
      fetchedAt: new Date().toISOString()
    });
  } catch (error) {
    return {
      ok: false,
      query: q || "latest_fda_recalls",
      totalMatches: 0,
      recalls: [],
      source: "U.S. FDA openFDA Drug Enforcement API",
      error: String(error.message || error)
    };
  }
}
