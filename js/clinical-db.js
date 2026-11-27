/**
 * Curated, deterministic clinical medication knowledge base for RxGuard Commons.
 * Sources: U.S. FDA Drug Labeling (DailyMed), NIH RxNorm, and standard clinical pharmacology.
 * Disclaimer: Informational safety reference only — not a substitute for professional medical advice.
 */

export const DRUG_CATALOG = [
  { id: "warfarin", generic: "warfarin", brands: ["coumadin", "jantoven"], drugClass: "Vitamin K Antagonist (Anticoagulant)", timing: "evening", foodRule: "Keep daily vitamin K intake consistent.", pregnancyRisk: "CONTRAINDICATED", renalFlag: false, allergyGroups: ["coumarin"] },
  { id: "ibuprofen", generic: "ibuprofen", brands: ["advil", "motrin", "nurofen"], drugClass: "NSAID", timing: "with_meal", foodRule: "Take with food or milk to reduce stomach irritation.", pregnancyRisk: "AVOID_THIRD_TRIMESTER", renalFlag: true, allergyGroups: ["nsaid"] },
  { id: "naproxen", generic: "naproxen", brands: ["aleve", "naprosyn"], drugClass: "NSAID", timing: "with_meal", foodRule: "Take with food or milk.", pregnancyRisk: "AVOID_THIRD_TRIMESTER", renalFlag: true, allergyGroups: ["nsaid"] },
  { id: "aspirin", generic: "aspirin", brands: ["bayer", "ecotrin", "acetylsalicylic acid"], drugClass: "Antiplatelet / Salicylate NSAID", timing: "morning", foodRule: "Take with food and a full glass of water.", pregnancyRisk: "CAUTION", renalFlag: true, allergyGroups: ["nsaid", "salicylate"] },
  { id: "levothyroxine", generic: "levothyroxine", brands: ["synthroid", "levoxyl", "tirosint"], drugClass: "Thyroid Hormone", timing: "early_morning_fasting", foodRule: "Take on an empty stomach 30–60 minutes before breakfast. Separate from calcium, iron, and antacids by at least 4 hours.", pregnancyRisk: "COMPATIBLE_MONITOR", renalFlag: false, allergyGroups: [] },
  { id: "calcium_carbonate", generic: "calcium carbonate", brands: ["tums", "caltrate", "os-cal", "calcium"], drugClass: "Mineral Supplement / Antacid", timing: "noon", foodRule: "Take with meals for optimal absorption; separate from levothyroxine and certain antibiotics.", pregnancyRisk: "COMPATIBLE", renalFlag: false, allergyGroups: [] },
  { id: "ferrous_sulfate", generic: "ferrous sulfate", brands: ["iron", "feosol", "slow fe"], drugClass: "Iron Supplement", timing: "noon", foodRule: "Best absorbed with vitamin C; separate from levothyroxine, calcium, and fluoroquinolones by 2–4 hours.", pregnancyRisk: "COMPATIBLE", renalFlag: false, allergyGroups: [] },
  { id: "metformin", generic: "metformin", brands: ["glucophage", "fortamet", "glumetza"], drugClass: "Biguanide (Antidiabetic)", timing: "with_meal", foodRule: "Take with meals to minimize GI upset.", pregnancyRisk: "COMPATIBLE_MONITOR", renalFlag: true, allergyGroups: [] },
  { id: "lisinopril", generic: "lisinopril", brands: ["prinivil", "zestril"], drugClass: "ACE Inhibitor", timing: "morning", foodRule: "May be taken with or without food; monitor blood pressure and potassium.", pregnancyRisk: "CONTRAINDICATED", renalFlag: true, allergyGroups: ["ace_inhibitor"] },
  { id: "losartan", generic: "losartan", brands: ["cozaar"], drugClass: "ARB (Angiotensin II Receptor Blocker)", timing: "morning", foodRule: "May be taken with or without food.", pregnancyRisk: "CONTRAINDICATED", renalFlag: true, allergyGroups: ["arb"] },
  { id: "spironolactone", generic: "spironolactone", brands: ["aldactone"], drugClass: "Potassium-Sparing Diuretic", timing: "morning", foodRule: "Take with food to increase absorption; avoid morning-to-bedtime nocturia.", pregnancyRisk: "AVOID", renalFlag: true, allergyGroups: [] },
  { id: "potassium_chloride", generic: "potassium chloride", brands: ["klor-con", "k-dur", "potassium"], drugClass: "Electrolyte Supplement", timing: "with_meal", foodRule: "Always take with food and a full glass of water.", pregnancyRisk: "COMPATIBLE", renalFlag: true, allergyGroups: [] },
  { id: "atorvastatin", generic: "atorvastatin", brands: ["lipitor"], drugClass: "Statin (HMG-CoA Reductase Inhibitor)", timing: "evening", foodRule: "Avoid large amounts of grapefruit juice.", pregnancyRisk: "CONTRAINDICATED", renalFlag: false, allergyGroups: [] },
  { id: "simvastatin", generic: "simvastatin", brands: ["zocor"], drugClass: "Statin (HMG-CoA Reductase Inhibitor)", timing: "bedtime", foodRule: "Take in the evening; avoid grapefruit juice.", pregnancyRisk: "CONTRAINDICATED", renalFlag: false, allergyGroups: [] },
  { id: "clarithromycin", generic: "clarithromycin", brands: ["biaxin"], drugClass: "Macrolide Antibiotic (Strong CYP3A4 Inhibitor)", timing: "morning_evening", foodRule: "Complete full prescribed course.", pregnancyRisk: "AVOID", renalFlag: true, allergyGroups: ["macrolide"] },
  { id: "amiodarone", generic: "amiodarone", brands: ["pacerone", "cordarone"], drugClass: "Class III Antiarrhythmic", timing: "with_meal", foodRule: "Take consistently with or without food; avoid grapefruit.", pregnancyRisk: "CONTRAINDICATED", renalFlag: false, allergyGroups: ["iodine"] },
  { id: "omeprazole", generic: "omeprazole", brands: ["prilosec", "losec"], drugClass: "Proton Pump Inhibitor (PPI)", timing: "early_morning_fasting", foodRule: "Take 30–60 minutes before first meal.", pregnancyRisk: "COMPATIBLE_MONITOR", renalFlag: false, allergyGroups: [] },
  { id: "clopidogrel", generic: "clopidogrel", brands: ["plavix"], drugClass: "P2Y12 Antiplatelet", timing: "morning", foodRule: "May be taken with or without food.", pregnancyRisk: "CAUTION", renalFlag: false, allergyGroups: [] },
  { id: "apixaban", generic: "apixaban", brands: ["eliquis"], drugClass: "Direct Factor Xa Anticoagulant (DOAC)", timing: "morning_evening", foodRule: "Take twice daily approximately 12 hours apart.", pregnancyRisk: "CAUTION", renalFlag: true, allergyGroups: [] },
  { id: "sertraline", generic: "sertraline", brands: ["zoloft"], drugClass: "SSRI Antidepressant", timing: "morning", foodRule: "Take consistently at the same time each day.", pregnancyRisk: "CAUTION", renalFlag: false, allergyGroups: [] },
  { id: "fluoxetine", generic: "fluoxetine", brands: ["prozac"], drugClass: "SSRI Antidepressant", timing: "morning", foodRule: "Morning dosing reduces insomnia risk.", pregnancyRisk: "CAUTION", renalFlag: false, allergyGroups: [] },
  { id: "tramadol", generic: "tramadol", brands: ["ultram"], drugClass: "Opioid / Serotonergic Analgesic", timing: "as_needed", foodRule: "May cause drowsiness; avoid alcohol.", pregnancyRisk: "AVOID", renalFlag: true, allergyGroups: ["opioid"] },
  { id: "sumatriptan", generic: "sumatriptan", brands: ["imitrex"], drugClass: "Triptan (Serotonin 5-HT1 Agonist)", timing: "as_needed", foodRule: "Take at onset of migraine.", pregnancyRisk: "CAUTION", renalFlag: false, allergyGroups: [] },
  { id: "sildenafil", generic: "sildenafil", brands: ["viagra", "revatio"], drugClass: "PDE5 Inhibitor", timing: "as_needed", foodRule: "High-fat meals may delay onset.", pregnancyRisk: "COMPATIBLE_SPECIALIST", renalFlag: false, allergyGroups: [] },
  { id: "nitroglycerin", generic: "nitroglycerin", brands: ["nitrostat", "nitrolingual"], drugClass: "Organic Nitrate", timing: "as_needed", foodRule: "Keep in original amber glass container.", pregnancyRisk: "CAUTION", renalFlag: false, allergyGroups: [] },
  { id: "ciprofloxacin", generic: "ciprofloxacin", brands: ["cipro"], drugClass: "Fluoroquinolone Antibiotic", timing: "morning_evening", foodRule: "Separate from calcium, iron, zinc, magnesium, or dairy by 2 hours before or 6 hours after.", pregnancyRisk: "AVOID", renalFlag: true, allergyGroups: ["fluoroquinolone"] },
  { id: "amoxicillin", generic: "amoxicillin", brands: ["amoxil", "augmentin"], drugClass: "Penicillin Antibiotic", timing: "morning_evening", foodRule: "May be taken with or without food; complete full course.", pregnancyRisk: "COMPATIBLE", renalFlag: true, allergyGroups: ["penicillin", "beta-lactam"] },
  { id: "acetaminophen", generic: "acetaminophen", brands: ["tylenol", "paracetamol", "panadol"], drugClass: "Analgesic / Antipyretic", timing: "as_needed", foodRule: "Do not exceed 3,000–4,000 mg/day from all combined products.", pregnancyRisk: "COMPATIBLE_MONITOR", renalFlag: false, allergyGroups: [] },
  { id: "amlodipine", generic: "amlodipine", brands: ["norvasc"], drugClass: "Calcium Channel Blocker", timing: "morning", foodRule: "May be taken with or without food.", pregnancyRisk: "CAUTION", renalFlag: false, allergyGroups: [] },
  { id: "furosemide", generic: "furosemide", brands: ["lasix"], drugClass: "Loop Diuretic", timing: "morning", foodRule: "Take in morning/early afternoon to avoid nighttime urination.", pregnancyRisk: "CAUTION", renalFlag: true, allergyGroups: ["sulfa"] },
  { id: "lithium", generic: "lithium", brands: ["lithobid", "eskalith"], drugClass: "Mood Stabilizer", timing: "evening", foodRule: "Maintain steady hydration and sodium intake.", pregnancyRisk: "AVOID", renalFlag: true, allergyGroups: [] },
  { id: "digoxin", generic: "digoxin", brands: ["lanoxin"], drugClass: "Cardiac Glycoside", timing: "morning", foodRule: "Avoid taking simultaneously with high-fiber bran meals.", pregnancyRisk: "CAUTION", renalFlag: true, allergyGroups: [] }
];

export const INTERACTION_RULES = [
  {
    pair: ["sildenafil", "nitroglycerin"],
    severity: "CONTRAINDICATED",
    type: "Pharmacodynamic",
    title: "Severe, Potentially Fatal Hypotension",
    mechanism: "Combined nitric oxide/cGMP vasodilation causes profound, refractory drops in systemic blood pressure.",
    action: "Never co-administer nitrates with PDE5 inhibitors. Seek immediate prescriber review.",
    citation: "FDA Boxed/Contraindication Labeling (Sildenafil & Nitroglycerin)"
  },
  {
    pair: ["simvastatin", "clarithromycin"],
    severity: "CONTRAINDICATED",
    type: "Pharmacokinetic (CYP3A4)",
    title: "Severe Myopathy & Rhabdomyolysis Risk",
    mechanism: "Clarithromycin strongly inhibits CYP3A4 metabolism of simvastatin, dramatically raising statin blood levels.",
    action: "Contraindicated combination per FDA label. Prescriber typically suspends simvastatin or selects a non-interacting antibiotic.",
    citation: "FDA Drug Safety Communication — Simvastatin CYP3A4 Contraindications"
  },
  {
    pair: ["warfarin", "ibuprofen"],
    severity: "MAJOR",
    type: "Pharmacodynamic + GI Bleed",
    title: "High Risk of Serious Gastrointestinal & Systemic Bleeding",
    mechanism: "Ibuprofen impairs platelet function, erodes gastric mucosa, and may displace warfarin from plasma proteins, raising bleeding risk significantly.",
    action: "Avoid OTC NSAIDs with warfarin unless explicitly directed by a clinician; ask pharmacist about safer pain alternatives and INR monitoring.",
    citation: "FDA Warfarin Boxed Warning & NSAID Interaction Labeling"
  },
  {
    pair: ["warfarin", "naproxen"],
    severity: "MAJOR",
    type: "Pharmacodynamic + GI Bleed",
    title: "High Risk of Serious Gastrointestinal & Systemic Bleeding",
    mechanism: "Naproxen inhibits COX-1 platelet aggregation and injures GI mucosa while warfarin inhibits clotting factor synthesis.",
    action: "Avoid concurrent use without physician supervision and close INR monitoring.",
    citation: "FDA Warfarin & Naproxen Labeling"
  },
  {
    pair: ["warfarin", "aspirin"],
    severity: "MAJOR",
    type: "Additive Antithrombotic",
    title: "Substantially Elevated Bleeding Risk",
    mechanism: "Dual anticoagulant plus antiplatelet therapy compounds risk of major GI and intracranial hemorrhage.",
    action: "Verify with cardiologist/prescriber whether dual therapy is intentionally indicated (e.g., mechanical valve) and whether gastroprotection is needed.",
    citation: "FDA Warfarin Labeling"
  },
  {
    pair: ["warfarin", "amiodarone"],
    severity: "MAJOR",
    type: "Pharmacokinetic (CYP2C9)",
    title: "Markedly Elevated INR & Bleeding Risk",
    mechanism: "Amiodarone inhibits hepatic CYP2C9 clearance of S-warfarin; effects can persist for weeks after stopping amiodarone.",
    action: "Typically requires empiric warfarin dose reduction (30–50%) and frequent INR checks supervised by prescriber.",
    citation: "FDA Amiodarone & Warfarin Labeling"
  },
  {
    pair: ["apixaban", "ibuprofen"],
    severity: "MAJOR",
    type: "Additive Bleeding",
    title: "Increased Major Bleeding Risk with DOAC + NSAID",
    mechanism: "NSAID-induced gastric mucosal injury and platelet inhibition combine with Factor Xa anticoagulation.",
    action: "Avoid regular NSAID use with apixaban; consult prescriber for pain management options.",
    citation: "FDA Apixaban (Eliquis) Prescribing Information"
  },
  {
    pair: ["apixaban", "naproxen"],
    severity: "MAJOR",
    type: "Additive Bleeding",
    title: "Increased Major Bleeding Risk with DOAC + NSAID",
    mechanism: "Naproxen increases apixaban exposure and compounds GI bleeding risk.",
    action: "Consult prescriber before combining.",
    citation: "FDA Apixaban Prescribing Information"
  },
  {
    pair: ["lisinopril", "spironolactone"],
    severity: "MAJOR",
    type: "Electrolyte (Hyperkalemia)",
    title: "Risk of Severe Hyperkalemia (High Blood Potassium)",
    mechanism: "Both ACE inhibitors and spironolactone reduce aldosterone-mediated renal potassium excretion.",
    action: "Requires periodic serum potassium and kidney function (creatinine/eGFR) lab monitoring.",
    citation: "FDA Lisinopril & Spironolactone Labeling"
  },
  {
    pair: ["lisinopril", "potassium_chloride"],
    severity: "MAJOR",
    type: "Electrolyte (Hyperkalemia)",
    title: "Additive Hyperkalemia Risk",
    mechanism: "ACE inhibitors decrease potassium excretion; exogenous potassium supplements can rapidly elevate serum potassium.",
    action: "Do not take potassium supplements or salt substitutes with lisinopril without explicit lab-guided prescriber approval.",
    citation: "FDA Lisinopril Labeling"
  },
  {
    pair: ["losartan", "potassium_chloride"],
    severity: "MAJOR",
    type: "Electrolyte (Hyperkalemia)",
    title: "Additive Hyperkalemia Risk",
    mechanism: "ARBs reduce aldosterone secretion and potassium clearance.",
    action: "Monitor serum potassium closely with prescriber.",
    citation: "FDA Losartan Labeling"
  },
  {
    pair: ["lisinopril", "losartan"],
    severity: "MAJOR",
    type: "Dual RAAS Blockade",
    title: "Dual RAAS Blockade — Kidney Injury, Hypotension & Hyperkalemia",
    mechanism: "Combining an ACE inhibitor and an ARB increases risk of acute kidney injury, hypotension, and hyperkalemia without added mortality benefit.",
    action: "Generally avoided per FDA & clinical guidelines; confirm immediately with prescriber.",
    citation: "FDA Dual RAAS Blockade Warning"
  },
  {
    pair: ["lisinopril", "ibuprofen"],
    severity: "MODERATE",
    type: "Renal / Hemodynamic",
    title: "Reduced Blood Pressure Control & Kidney Stress ('Triple Whammy' Risk)",
    mechanism: "NSAIDs constrict afferent renal arterioles while ACE inhibitors dilate efferent arterioles, lowering GFR and blunting antihypertensive effect.",
    action: "Monitor blood pressure and kidney function; especially hazardous if also taking a diuretic (like furosemide).",
    citation: "FDA Lisinopril & NSAID Labeling"
  },
  {
    pair: ["lithium", "ibuprofen"],
    severity: "MAJOR",
    type: "Renal Clearance",
    title: "Risk of Lithium Toxicity",
    mechanism: "NSAIDs reduce renal prostaglandin-mediated lithium clearance, raising serum lithium levels into toxic range.",
    action: "Avoid OTC NSAIDs while on lithium; monitor lithium levels if anti-inflammatory therapy is required.",
    citation: "FDA Lithium Boxed Warning & NSAID Interaction"
  },
  {
    pair: ["lithium", "lisinopril"],
    severity: "MAJOR",
    type: "Renal Clearance",
    title: "Elevated Serum Lithium & Toxicity Risk",
    mechanism: "ACE inhibitors decrease sodium/lithium excretion, potentially increasing lithium concentrations.",
    action: "Requires closer serum lithium monitoring and hydration counseling with prescriber.",
    citation: "FDA Lithium & Lisinopril Labeling"
  },
  {
    pair: ["clopidogrel", "omeprazole"],
    severity: "MAJOR",
    type: "Pharmacokinetic (CYP2C19)",
    title: "Reduced Antiplatelet Effectiveness of Clopidogrel",
    mechanism: "Omeprazole inhibits CYP2C19, the enzyme required to convert clopidogrel into its active antiplatelet metabolite.",
    action: "FDA label advises avoiding omeprazole with clopidogrel; clinicians often consider pantoprazole as a lower-interaction alternative.",
    citation: "FDA Boxed Warning / Drug Safety Communication — Clopidogrel + Omeprazole"
  },
  {
    pair: ["sertraline", "tramadol"],
    severity: "MAJOR",
    type: "Serotonergic / Seizure",
    title: "Risk of Serotonin Syndrome & Lowered Seizure Threshold",
    mechanism: "Both agents increase CNS synaptic serotonin; tramadol also lowers seizure threshold.",
    action: "Use only under close clinician supervision; seek urgent care for agitation, fever, tremor, or rapid heart rate.",
    citation: "FDA Tramadol & SSRI Serotonin Syndrome Warning"
  },
  {
    pair: ["fluoxetine", "tramadol"],
    severity: "MAJOR",
    type: "Serotonergic + CYP2D6",
    title: "Serotonin Syndrome Risk & Reduced Tramadol Analgesia",
    mechanism: "Combined serotonergic activity increases serotonin syndrome risk, while CYP2D6 inhibition reduces conversion of tramadol to its active opioid metabolite.",
    action: "Consult prescriber for alternative analgesic options.",
    citation: "FDA Tramadol & Fluoxetine Labeling"
  },
  {
    pair: ["sertraline", "sumatriptan"],
    severity: "MODERATE",
    type: "Serotonergic",
    title: "Potential Serotonin Syndrome Risk",
    mechanism: "Additive serotonergic signaling between SSRI and 5-HT1 triptan agonists.",
    action: "Monitor for restlessness, sweating, or tachycardia when starting or increasing doses.",
    citation: "FDA Triptan + SSRI Safety Advisory"
  },
  {
    pair: ["sertraline", "ibuprofen"],
    severity: "MODERATE",
    type: "Additive GI Bleeding",
    title: "Elevated Upper GI Bleeding Risk",
    mechanism: "SSRIs deplete platelet serotonin stores needed for clotting, amplifying NSAID gastric bleeding risk.",
    action: "Use caution and discuss stomach protection with pharmacist if frequent NSAID use is needed.",
    citation: "FDA SSRI Bleeding Risk Labeling"
  },
  {
    pair: ["levothyroxine", "calcium_carbonate"],
    severity: "MODERATE",
    type: "Absorption / Chelation",
    title: "Reduced Thyroid Hormone Absorption (Timing Conflict)",
    mechanism: "Calcium ions bind levothyroxine in the gastrointestinal tract, forming insoluble complexes that lower thyroid levels (raising TSH).",
    action: "Separate administration by at least 4 hours (e.g., Levothyroxine at 06:30 AM fasting, Calcium at 12:30 PM with lunch).",
    spacingHours: 4,
    citation: "FDA Levothyroxine Prescribing Information"
  },
  {
    pair: ["levothyroxine", "ferrous_sulfate"],
    severity: "MODERATE",
    type: "Absorption / Chelation",
    title: "Reduced Thyroid Hormone Absorption (Timing Conflict)",
    mechanism: "Ferrous iron forms ferric-thyroxine complexes in the gut, significantly impairing levothyroxine absorption.",
    action: "Separate levothyroxine and iron supplements by at least 4 hours.",
    spacingHours: 4,
    citation: "FDA Levothyroxine Prescribing Information"
  },
  {
    pair: ["ciprofloxacin", "calcium_carbonate"],
    severity: "MAJOR",
    type: "Absorption / Chelation",
    title: "Severe Antibiotic Failure Risk (Chelation Conflict)",
    mechanism: "Divalent cations (calcium, magnesium, aluminum) chelate ciprofloxacin in the gut, slashing absorption by up to 50–90%.",
    action: "Take ciprofloxacin at least 2 hours before or 6 hours after calcium, antacids, or dairy-heavy meals.",
    spacingHours: 6,
    citation: "FDA Ciprofloxacin Prescribing Information"
  },
  {
    pair: ["ciprofloxacin", "ferrous_sulfate"],
    severity: "MAJOR",
    type: "Absorption / Chelation",
    title: "Severe Antibiotic Failure Risk (Iron Chelation)",
    mechanism: "Iron strongly chelates fluoroquinolone antibiotics, preventing therapeutic blood levels.",
    action: "Separate ciprofloxacin by at least 2 hours before or 6 hours after iron supplements.",
    spacingHours: 6,
    citation: "FDA Ciprofloxacin Prescribing Information"
  },
  {
    pair: ["amiodarone", "digoxin"],
    severity: "MAJOR",
    type: "Pharmacokinetic (P-gp)",
    title: "Digoxin Toxicity Risk (P-Glycoprotein Inhibition)",
    mechanism: "Amiodarone inhibits P-glycoprotein transport and renal/non-renal digoxin clearance, roughly doubling serum digoxin concentrations.",
    action: "FDA label recommends reducing digoxin dose by ~50% and monitoring serum digoxin levels closely.",
    citation: "FDA Amiodarone & Digoxin Labeling"
  },
  {
    pair: ["atorvastatin", "clarithromycin"],
    severity: "MAJOR",
    type: "Pharmacokinetic (CYP3A4)",
    title: "Increased Statin Exposure & Muscle Injury Risk",
    mechanism: "Clarithromycin inhibits CYP3A4 and OATP1B1, elevating atorvastatin blood levels.",
    action: "Limit atorvastatin dose (<=20 mg/day) or temporarily hold during short macrolide course per prescriber guidance.",
    citation: "FDA Atorvastatin Prescribing Information"
  },
  {
    pair: ["simvastatin", "amlodipine"],
    severity: "MODERATE",
    type: "Pharmacokinetic (CYP3A4)",
    title: "Dose-Dependent Myopathy Risk",
    mechanism: "Amlodipine increases systemic exposure to simvastatin.",
    action: "FDA label caps simvastatin at 20 mg daily when co-administered with amlodipine.",
    citation: "FDA Simvastatin Dose Limitation Safety Communication"
  },
  {
    pair: ["ibuprofen", "naproxen"],
    severity: "MAJOR",
    type: "Therapeutic Duplication",
    title: "Duplicate NSAID Therapy — High GI Ulcer & Kidney Injury Risk",
    mechanism: "Combining two systemic NSAIDs increases GI bleeding and nephrotoxicity without improving pain relief.",
    action: "Do not take two oral NSAIDs together; verify with pharmacist.",
    citation: "FDA NSAID Class Boxed Warning"
  }
];

/**
 * Normalize a raw drug name (brand or generic) into a catalog entry if known.
 */
export function resolveDrug(input) {
  const clean = String(input || "").trim().toLowerCase().replace(/[^a-z0-9\s-]/g, "");
  if (!clean) return null;
  for (const drug of DRUG_CATALOG) {
    if (drug.id === clean || drug.generic === clean) return drug;
    if (drug.brands.some((b) => b === clean)) return drug;
  }
  for (const drug of DRUG_CATALOG) {
    if (clean.includes(drug.generic) || drug.generic.includes(clean)) return drug;
    if (drug.brands.some((b) => clean.includes(b))) return drug;
  }
  return {
    id: clean.replace(/\s+/g, "_"),
    generic: clean,
    brands: [],
    drugClass: "Unclassified / External FDA Lookup",
    timing: "morning",
    foodRule: "Consult package label or pharmacist for timing instructions.",
    pregnancyRisk: "UNKNOWN",
    renalFlag: false,
    allergyGroups: [],
    externalOnly: true
  };
}

/**
 * Deterministic clinical safety audit combining drug-drug interactions,
 * duplicate therapeutic classes, and OPTIONAL browser-local sly_data checks
 * (never transmitted externally).
 */
export function auditRegimen(medNames, localSlyData = null) {
  const normalized = [];
  const seenIds = new Set();
  for (const raw of medNames || []) {
    const resolved = resolveDrug(raw);
    if (resolved && !seenIds.has(resolved.id)) {
      seenIds.add(resolved.id);
      normalized.push({ input: String(raw).trim(), ...resolved });
    }
  }

  const interactions = [];
  for (let i = 0; i < normalized.length; i++) {
    for (let j = i + 1; j < normalized.length; j++) {
      const a = normalized[i];
      const b = normalized[j];
      for (const rule of INTERACTION_RULES) {
        const match =
          (rule.pair[0] === a.id && rule.pair[1] === b.id) ||
          (rule.pair[1] === a.id && rule.pair[0] === b.id);
        if (match) {
          interactions.push({
            drugs: [a.generic, b.generic],
            ...rule
          });
        }
      }
    }
  }

  // Detect duplicate therapeutic classes (e.g., two SSRIs or two statins)
  const byClass = new Map();
  for (const d of normalized) {
    if (d.externalOnly) continue;
    const list = byClass.get(d.drugClass) || [];
    list.push(d.generic);
    byClass.set(d.drugClass, list);
  }
  const duplications = [];
  for (const [drugClass, list] of byClass.entries()) {
    if (list.length > 1) {
      duplications.push({
        drugClass,
        drugs: list,
        severity: "MODERATE",
        note: `Multiple medications in the same class (${drugClass}). Confirm intentional therapy with prescriber.`
      });
    }
  }

  // Local-only sly_data checks (kept strictly inside the visitor's browser)
  const localProfileAlerts = [];
  if (localSlyData && typeof localSlyData === "object") {
    const isPregnant = Boolean(localSlyData.pregnancy_status && localSlyData.pregnancy_status !== "none" && localSlyData.pregnancy_status !== "no");
    const hasRenal = Boolean(localSlyData.renal_impairment_flag);
    const allergies = Array.isArray(localSlyData.recorded_allergies)
      ? localSlyData.recorded_allergies.map((x) => String(x).toLowerCase().trim()).filter(Boolean)
      : [];

    for (const d of normalized) {
      if (isPregnant && (d.pregnancyRisk === "CONTRAINDICATED" || d.pregnancyRisk === "AVOID" || d.pregnancyRisk === "AVOID_THIRD_TRIMESTER")) {
        localProfileAlerts.push({
          severity: d.pregnancyRisk === "CONTRAINDICATED" ? "CONTRAINDICATED" : "MAJOR",
          drug: d.generic,
          category: "Pregnancy Safety (Local sly_data)",
          message: `${d.generic} carries FDA pregnancy risk flag (${d.pregnancyRisk}). Discuss immediately with OB/GYN before taking.`
        });
      }
      if (hasRenal && d.renalFlag) {
        localProfileAlerts.push({
          severity: "MODERATE",
          drug: d.generic,
          category: "Renal Caution (Local sly_data)",
          message: `${d.generic} requires kidney-function (eGFR) dose review or caution in renal impairment.`
        });
      }
      for (const allergy of allergies) {
        const hitDirect = d.generic.includes(allergy) || allergy.includes(d.generic);
        const hitGroup = d.allergyGroups.some((g) => allergy.includes(g) || g.includes(allergy));
        if (hitDirect || hitGroup) {
          localProfileAlerts.push({
            severity: "CONTRAINDICATED",
            drug: d.generic,
            category: "Allergy Match (Local sly_data)",
            message: `Local private allergy record ("${allergy}") matches ${d.generic} (${d.drugClass}). Do NOT take without physician clearance.`
          });
        }
      }
    }
  }

  // Sort interactions by clinical severity
  const rank = { CONTRAINDICATED: 0, MAJOR: 1, MODERATE: 2 };
  interactions.sort((a, b) => (rank[a.severity] ?? 9) - (rank[b.severity] ?? 9));

  const counts = {
    contraindicated: interactions.filter((x) => x.severity === "CONTRAINDICATED").length +
      localProfileAlerts.filter((x) => x.severity === "CONTRAINDICATED").length,
    major: interactions.filter((x) => x.severity === "MAJOR").length +
      localProfileAlerts.filter((x) => x.severity === "MAJOR").length,
    moderate: interactions.filter((x) => x.severity === "MODERATE").length +
      localProfileAlerts.filter((x) => x.severity === "MODERATE").length +
      duplications.length
  };

  const overallStatus = counts.contraindicated > 0
    ? "CRITICAL_CONFLICT_FOUND"
    : counts.major > 0
      ? "MAJOR_ALERT_FOUND"
      : counts.moderate > 0
        ? "CAUTION_OR_SPACING_NEEDED"
        : "NO_MATCHING_ALERT_IN_CHECKED_RULES";

  return {
    checkedAt: new Date().toISOString(),
    medications: normalized,
    overallStatus,
    counts,
    interactions,
    duplications,
    localProfileAlerts,
    disclaimer: "Informational evidence from curated FDA/clinical rules only. 'No matching alert found' never guarantees safety. Confirm all medication decisions with a licensed pharmacist or clinician."
  };
}
