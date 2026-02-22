// utils/typeEffectiveness.js

export function buildTypeChartMap(edges) {
  const chart = new Map(); // "ATK|DEF" -> number
  for (const row of edges || []) {
    const atk = norm(row.Attacking);
    const def = norm(row.Defending);
    const eff = Number(row.Effectiveness);

    if (!atk || !def || Number.isNaN(eff)) continue;
    chart.set(`${atk}|${def}`, eff);
  }
  return chart;
}

export function getAllAttackTypes(edges) {
  const set = new Set();
  for (const row of edges || []) {
    const atk = norm(row.Attacking);
    if (atk) set.add(atk);
  }
  return [...set].sort((a, b) => a.localeCompare(b));
}

export function calcWeakResGrouped(chartMap, attackTypes, defendingTypes) {
  const defs = uniq((defendingTypes || []).map(norm).filter(Boolean));

  const weakGroups = new Map([
    ["8x", []],
    ["4x", []],
    ["2x", []],
  ]);

  const resGroups = new Map([
    ["0x", []],
    ["0.5x", []],
    ["0.25x", []],
    ["0.125x", []],
  ]);

  for (const atkTypeRaw of attackTypes || []) {
    const atk = norm(atkTypeRaw);
    if (!atk) continue;

    const mult = getMultiplier(chartMap, atk, defs);

    if (mult === 8) weakGroups.get("8x").push(atk);
    else if (mult === 4) weakGroups.get("4x").push(atk);
    else if (mult === 2) weakGroups.get("2x").push(atk);

    if (mult === 0) resGroups.get("0x").push(atk);
    else if (mult === 0.5) resGroups.get("0.5x").push(atk);
    else if (mult === 0.25) resGroups.get("0.25x").push(atk);
    else if (mult === 0.125) resGroups.get("0.125x").push(atk);
  }

  for (const [, arr] of weakGroups) arr.sort((a, b) => a.localeCompare(b));
  for (const [, arr] of resGroups) arr.sort((a, b) => a.localeCompare(b));

  return {
    weaknesses: Object.fromEntries(weakGroups),
    resistances: Object.fromEntries(resGroups),
  };
}

export function formatWeaknesses(grouped) {
  const g = grouped?.weaknesses ?? {};
  const lines = ["Weaknesses"];
  for (const key of ["8x", "4x", "2x"]) {
    const arr = g[key] || [];
    if (arr.length) lines.push(`${key}: ${arr.join(", ")}`);
  }
  if (lines.length === 1) lines.push("—");
  return lines.join("\n");
}

export function formatResistances(grouped) {
  const g = grouped?.resistances ?? {};
  const lines = ["Resistances & Immunities"];
  for (const key of ["0x", "0.5x", "0.25x", "0.125x"]) {
    const arr = g[key] || [];
    if (arr.length) lines.push(`${key}: ${arr.join(", ")}`);
  }
  if (lines.length === 1) lines.push("—");
  return lines.join("\n");
}

/* helpers */
function norm(x) {
  return String(x ?? "").trim().toUpperCase();
}
function uniq(arr) {
  return [...new Set(arr)];
}
function getMultiplier(chartMap, atk, defs) {
  let mult = 1;
  for (const def of defs) {
    const eff = chartMap.get(`${atk}|${def}`);
    const v = typeof eff === "number" ? eff : 1;
    mult *= v;
    if (mult === 0) return 0;
  }
  return snap(mult);
}
function snap(x) {
  const allowed = [0, 0.125, 0.25, 0.5, 1, 2, 4, 8];
  let best = allowed[0];
  let bestDiff = Math.abs(x - best);
  for (const a of allowed) {
    const d = Math.abs(x - a);
    if (d < bestDiff) {
      best = a;
      bestDiff = d;
    }
  }
  if (bestDiff > 1e-6) return Math.round(x * 1000) / 1000;
  return best;
}