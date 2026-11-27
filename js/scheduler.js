/**
 * Automated Daily Dosing Schedule & Absorption-Conflict Solver.
 * Places medications into optimal daily windows (Early Morning Fasting, Morning, Noon, Evening, Bedtime, As Needed)
 * and automatically enforces 4-to-6-hour chelation spacing (e.g., Levothyroxine / Ciprofloxacin vs Calcium / Iron).
 */

import { auditRegimen, resolveDrug } from "./clinical-db.js";

export const SCHEDULE_SLOTS = [
  { id: "early_morning_fasting", label: "06:30 AM — Early Morning (Empty Stomach)", hour: 6.5 },
  { id: "morning", label: "08:00 AM — Breakfast / Morning", hour: 8.0 },
  { id: "noon", label: "12:30 PM — Lunch / Midday", hour: 12.5 },
  { id: "evening", label: "06:30 PM — Dinner / Evening", hour: 18.5 },
  { id: "bedtime", label: "10:00 PM — Bedtime", hour: 22.0 },
  { id: "as_needed", label: "As Needed (PRN — Check Warnings)", hour: null }
];

export function buildDosingSchedule(medNames, localSlyData = null) {
  const audit = auditRegimen(medNames, localSlyData);
  const slotMap = new Map(SCHEDULE_SLOTS.map((s) => [s.id, []]));
  const spacingNotes = [];

  const hasFastingThyroid = audit.medications.some((m) => m.id === "levothyroxine");
  const hasFluoroquinolone = audit.medications.some((m) => m.id === "ciprofloxacin");

  for (const med of audit.medications) {
    const resolved = resolveDrug(med.generic);
    const t = resolved.timing || "morning";

    if (t === "morning_evening") {
      slotMap.get("morning").push({
        drug: med.generic,
        drugClass: med.drugClass,
        note: resolved.foodRule,
        badge: "Dose 1 of 2"
      });
      slotMap.get("evening").push({
        drug: med.generic,
        drugClass: med.drugClass,
        note: resolved.foodRule,
        badge: "Dose 2 of 2"
      });
    } else if (t === "with_meal") {
      slotMap.get("morning").push({
        drug: med.generic,
        drugClass: med.drugClass,
        note: resolved.foodRule,
        badge: "With food"
      });
    } else if (slotMap.has(t)) {
      let chosenSlot = t;
      let badge = "Optimal window";

      // Enforce chelation separation automatically
      if ((med.id === "calcium_carbonate" || med.id === "ferrous_sulfate") && (hasFastingThyroid || hasFluoroquinolone)) {
        chosenSlot = "noon";
        badge = hasFluoroquinolone ? "Separated >=4–6h from Ciprofloxacin" : "Separated >=4h from Levothyroxine";
        spacingNotes.push(
          `Moved ${med.generic} to 12:30 PM (Lunch) to maintain >=4–6 hour separation from ${hasFluoroquinolone ? "ciprofloxacin" : "levothyroxine"} and prevent absorption loss.`
        );
      }

      slotMap.get(chosenSlot).push({
        drug: med.generic,
        drugClass: med.drugClass,
        note: resolved.foodRule,
        badge
      });
    } else {
      slotMap.get("morning").push({
        drug: med.generic,
        drugClass: med.drugClass,
        note: resolved.foodRule,
        badge: "Standard"
      });
    }
  }

  // Flag any critical interactions that scheduling alone CANNOT solve
  const unresolvableByTiming = audit.interactions
    .filter((x) => !x.spacingHours && (x.severity === "CONTRAINDICATED" || x.severity === "MAJOR"))
    .map((x) => `${x.drugs.join(" + ")} (${x.severity}): ${x.title} — cannot be resolved by spacing alone; requires prescriber/pharmacist review.`);

  const slots = SCHEDULE_SLOTS.map((slot) => ({
    ...slot,
    items: slotMap.get(slot.id)
  }));

  return {
    generatedAt: new Date().toISOString(),
    medicationCount: audit.medications.length,
    slots,
    spacingNotes,
    unresolvableByTiming,
    disclaimer: "Reference schedule only. Always follow the exact dosing instructions on your prescription label and consult your pharmacist before altering dosing times."
  };
}
