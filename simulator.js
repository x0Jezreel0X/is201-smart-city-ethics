// Part D: Reference Implementation — 5-Layer Deterministic Ethics Simulator

const MAIN = {
  coverage:     { S: [3, 5, 6],   P: [0, -10, -22], G: [0, -3, -8],   C: [0, -4, -10], U: [0, -6, -14] },
  analytics:    { S: [0, 3, 4],   P: [0, -12, -25], G: [0, -4, -8],   C: [0, -3, -6],  U: [0, -6, -10] },
  retention:    { S: [0, 1, 2],   P: [6, 0, -18],                    C: [5, 0, -12],  U: [3, 0, -8] },
  oversight:    { S: [0, 0, -1],  P: [0, 6, 14],    G: [-15, 5, 20], C: [0, 3, 6] },
  transparency: { S: [0, 0, -1],  P: [0, 4, 8],     G: [-10, 8, 15], C: [0, -1, -3] },
  hosting:      { S: [0, 1],      P: [0, -8],       G: [0, -6],      C: [0, -12] },
  energy:       {                                                                    U: [0, 14] }
};

// Evidence grades (A: +/-20%, B: +/-35%, C: +/-60%) for Monte Carlo uncertainty
const RULE_META = {
  "coverage=0":     { grade: "B", because: "Targeted hotspot deployment limits general population exposure (RA 10173 proportionality)." },
  "coverage=1":     { grade: "B", because: "District-wide cameras expand coverage but increase routine bystander data capture." },
  "coverage=2":     { grade: "B", because: "Citywide deployment eliminates anonymous public spaces and scales power/storage demand." },
  "analytics=0":    { grade: "B", because: "Basic CCTV captures video without automated biometric extraction (NPC Circular 2024-02 Sec. 3 & 5)." },
  "analytics=1":    { grade: "B", because: "AI behavior analytics continuously processes personal behavioral data (NPC Advisory 2024-04)." },
  "analytics=2":    { grade: "A", because: "Facial recognition extracts sensitive biometric identifiers with documented demographic skew (NIST 2019; EU AI Act)." },
  "retention=0":    { grade: "B", because: "7-day retention aligns with data minimization and limits breach window (RA 10173 Sec. 11)." },
  "retention=1":    { grade: "B", because: "30-day retention balances routine incident review against moderate storage exposure." },
  "retention=2":    { grade: "B", because: "180-day storage heightens breach impact, profiling risk, and continuous storage energy." },
  "oversight=0":    { grade: "B", because: "Zero oversight violates accountability duties under RA 10173 and ACM Code of Ethics." },
  "oversight=1":    { grade: "B", because: "Internal access logs create basic traceability (NPC Circular 2024-02) but lack external independence." },
  "oversight=2":    { grade: "B", because: "Independent audit + judicial warrant establishes due process (RA 10173; Writ of Habeas Data)." },
  "transparency=0": { grade: "B", because: "Secret surveillance deprives citizens of notice and remedies (RA 10173; Writ of Habeas Data)." },
  "transparency=1": { grade: "B", because: "Published policies and signage satisfy baseline notice rules (NPC Circular 2024-02)." },
  "transparency=2": { grade: "B", because: "Public dashboards and Privacy Impact Assessments enable external verification (SF Admin Code 2019)." },
  "hosting=0":      { grade: "B", because: "Local government servers retain domestic data sovereignty and direct physical security control." },
  "hosting=1":      { grade: "B", because: "Foreign vendor cloud increases cross-border jurisdictional and third-party breach exposure." },
  "energy=0":       { grade: "A", because: "Standard grid power carries full continuous compute and cooling carbon footprint." },
  "energy=1":       { grade: "A", because: "Efficient edge hardware and renewable-backed power reduce operational emissions." },
  "I1":             { grade: "A", because: "Unaudited facial recognition leaves 10x–100x demographic false-positive disparities unchecked (NIST 2019; Gender Shades)." },
  "I2":             { grade: "B", because: "Long-retained footage hosted on foreign vendor servers compounds breach and sovereignty exposure." },
  "I3":             { grade: "C", because: "Auditors can only verify what is disclosed; transparency and oversight reinforce each other." },
  "I4a":            { grade: "B", because: "Targeted deployment keeps AI analytics focused on high-signal contexts with fewer false alerts." },
  "I4b":            { grade: "A", because: "Running AI video inference across citywide camera feeds multiplies compute and cooling energy." },
  "I5":             { grade: "B", because: "Combining biometric/behavioral AI with long retention enables retrospective movement profiling." },
  "I6":             { grade: "A", because: "Renewable-backed power offsets a larger absolute energy load when camera coverage is wide." }
};

const GRADE_BAND = { A: 0.20, B: 0.35, C: 0.60 };

const GROUPS = {
  R: { name: "General Residents (R)",          base: 0.30, slope: 0.20, protest: 0.00, access: 1.0, beta: 0.2 },
  M: { name: "Marginalized Communities (M)",   base: 0.50, slope: 0.25, protest: 0.00, access: 0.8, beta: 0.8 },
  A: { name: "Activists & Journalists (A)",    base: 0.20, slope: 0.20, protest: 0.20, access: 1.0, beta: 0.3 }
};

const TRUST_W = { G: 0.30, P: 0.25, E: 0.20, S: 0.15, C: 0.10 };

const INDICATORS = [
  { key: "S", label: "Public Safety (S)",             area: "Governance & Responsible Innovation" },
  { key: "P", label: "Privacy & Rights (P)",          area: "Privacy, Data & Digital Rights" },
  { key: "G", label: "Governance & Accountability (G)", area: "Technology Governance" },
  { key: "C", label: "Cybersecurity Resilience (C)",  area: "Cybersecurity" },
  { key: "U", label: "Sustainability (U)",            area: "Computing & Sustainability" },
  { key: "E", label: "Distributional Equity (E)",     area: "Equity & Social Justice (Layer 4)" },
  { key: "T", label: "Public Trust (T)",              area: "Derived Legitimacy Proxy (Layer 5)" }
];

const VAR_LEVELS = {
  coverage:     ["Targeted hotspots", "District-wide", "Citywide"],
  analytics:    ["Basic CCTV", "AI behavior analytics", "Facial recognition"],
  retention:    ["7 days", "30 days", "180 days"],
  oversight:    ["None", "Internal review", "Independent audit + warrant"],
  transparency: ["Secret", "Published policy", "Public dashboard + PIA"],
  hosting:      ["Local gov servers", "Foreign vendor cloud"],
  energy:       ["Standard grid", "Efficient / renewable"]
};

let currentMaximin = 0.7;
let tornadoChart = null;
let paretoChart = null;
let cachedParetoSpace = null;

const squash = (z) => 100 / (1 + Math.exp(-z / 20));

// Core 5-Layer Simulation Function
function simulate(x, main = MAIN, interScale = { I1: 1, I2: 1, I3: 1, I4a: 1, I4b: 1, I5: 1, I6: 1 }, maximin = currentMaximin) {
  const { coverage: c, analytics: a, retention: r, oversight: o, transparency: t, hosting: h, energy: e } = x;
  const z = { S: 0, P: 0, G: 0, C: 0, U: 0 };
  const log = [];

  const add = (ind, pts, ruleKey, label) => {
    if (pts === 0) return;
    z[ind] += pts;
    const meta = RULE_META[ruleKey] || { grade: "C", because: "Model parameter." };
    log.push({ ruleKey, label, ind, pts, grade: meta.grade, because: meta.because });
  };

  // Layer 1: Main effects
  for (const v in main) {
    const levelIdx = x[v];
    const ruleKey = `${v}=${levelIdx}`;
    const label = `${v} = ${VAR_LEVELS[v][levelIdx]}`;
    for (const k in main[v]) {
      add(k, main[v][k][levelIdx], ruleKey, label);
    }
  }

  // Layer 2: Interactions
  if (a === 2 && o === 0) {
    add("G", -10 * interScale.I1, "I1", "I1: Facial recognition × No oversight");
  }
  add("C", -10 * (r / 2) * h * interScale.I2, "I2", "I2: Retention × Foreign hosting");
  add("G", 10 * (t / 2) * (o / 2) * interScale.I3, "I3", "I3: Transparency × Oversight");
  add("S", 4 * (a / 2) * (1 - c / 2) * interScale.I4a, "I4a", "I4a: Targeted analytics precision");
  add("U", -8 * (c / 2) * (a / 2) * interScale.I4b, "I4b", "I4b: Coverage × Analytics energy");
  add("P", -10 * (a / 2) * (r / 2) * interScale.I5, "I5", "I5: Analytics × Retention profiling");
  add("U", 8 * (c / 2) * e * interScale.I6, "I6", "I6: Coverage × Renewable energy");

  // Layer 3: Logistic bounding
  const s = {};
  for (const k in z) s[k] = squash(z[k]);

  // Layer 4: Distributional equity (Rawlsian maximin vs Utilitarian mean)
  const groupDetails = {};
  const netArr = [];
  for (const [gKey, g] of Object.entries(GROUPS)) {
    const exposure = Math.min(1, g.base + g.slope * c + (a >= 1 ? g.protest : 0));
    const bias = g.beta * (a / 2) * (1 - 0.6 * (o / 2));
    const netVal = g.access * (s.S / 100) - exposure * (1 - s.P / 100) * (1 + bias);
    groupDetails[gKey] = { name: g.name, exposure, bias, net: netVal };
    netArr.push(netVal);
  }
  const meanNet = netArr.reduce((acc, v) => acc + v, 0) / netArr.length;
  const minNet = Math.min(...netArr);
  s.E = 50 + 50 * Math.tanh(2 * (maximin * minNet + (1 - maximin) * meanNet));

  // Layer 5: Derived Public Trust
  s.T = 50 + Object.entries(TRUST_W).reduce((acc, [k, lambda]) => acc + lambda * (s[k] - 50), 0);

  return { scores: s, z, log, groupDetails };
}

// Triangular distribution sampler for Monte Carlo
function tri(lo, base, hi) {
  if (lo === hi) return base;
  const u = Math.random();
  const f = (base - lo) / (hi - lo);
  return u < f
    ? lo + Math.sqrt(u * (hi - lo) * (base - lo))
    : hi - Math.sqrt((1 - u) * (hi - lo) * (hi - base));
}

function samplePerturbed(baseVal, grade) {
  if (baseVal === 0) return 0;
  const pct = GRADE_BAND[grade] || 0.35;
  const delta = Math.abs(baseVal) * pct;
  return tri(baseVal - delta, baseVal, baseVal + delta);
}

// Layer 5: 1,000-run Monte Carlo uncertainty bands (10th to 90th percentile)
function runMonteCarlo(x, runs = 1000) {
  const buckets = { S: [], P: [], G: [], C: [], U: [], E: [], T: [] };

  for (let i = 0; i < runs; i++) {
    const pMain = {};
    for (const v in MAIN) {
      pMain[v] = {};
      for (const k in MAIN[v]) {
        pMain[v][k] = MAIN[v][k].map((val, idx) => {
          const grade = (RULE_META[`${v}=${idx}`] || { grade: "B" }).grade;
          return samplePerturbed(val, grade);
        });
      }
    }
    const pInter = {
      I1:  samplePerturbed(1, RULE_META.I1.grade),
      I2:  samplePerturbed(1, RULE_META.I2.grade),
      I3:  samplePerturbed(1, RULE_META.I3.grade),
      I4a: samplePerturbed(1, RULE_META.I4a.grade),
      I4b: samplePerturbed(1, RULE_META.I4b.grade),
      I5:  samplePerturbed(1, RULE_META.I5.grade),
      I6:  samplePerturbed(1, RULE_META.I6.grade)
    };
    const res = simulate(x, pMain, pInter, currentMaximin);
    for (const k in buckets) buckets[k].push(res.scores[k]);
  }

  const bands = {};
  for (const k in buckets) {
    buckets[k].sort((a, b) => a - b);
    bands[k] = {
      p10: buckets[k][Math.floor(runs * 0.10)],
      p90: buckets[k][Math.floor(runs * 0.90)]
    };
  }
  return bands;
}

// Enumerate all 3^5 * 2^2 = 972 configurations and compute Pareto frontier on ['S','P','E','G']
const dominates = (A, B, ks = ["S", "P", "E", "G"]) =>
  ks.every((k) => A[k] >= B[k]) && ks.some((k) => A[k] > B[k]);

function computeAll972(maximin) {
  const all = [];
  for (let c = 0; c < 3; c++)
    for (let a = 0; a < 3; a++)
      for (let r = 0; r < 3; r++)
        for (let o = 0; o < 3; o++)
          for (let t = 0; t < 3; t++)
            for (let h = 0; h < 2; h++)
              for (let e = 0; e < 2; e++) {
                const x = { coverage: c, analytics: a, retention: r, oversight: o, transparency: t, hosting: h, energy: e };
                const { scores } = simulate(x, MAIN, undefined, maximin);
                all.push({ x, scores, pareto: true });
              }

  for (let i = 0; i < all.length; i++) {
    for (let j = 0; j < all.length; j++) {
      if (i !== j && dominates(all[j].scores, all[i].scores)) {
        all[i].pareto = false;
        break;
      }
    }
  }
  return all;
}

function getSelections() {
  return {
    coverage:     Number(document.getElementById("coverage").value),
    analytics:    Number(document.getElementById("analytics").value),
    retention:    Number(document.getElementById("retention").value),
    oversight:    Number(document.getElementById("oversight").value),
    transparency: Number(document.getElementById("transparency").value),
    hosting:      Number(document.getElementById("hosting").value),
    energy:       Number(document.getElementById("energy").value)
  };
}

let radarChart = null;

function renderRadarChart(scores) {
  const ctx = document.getElementById("radarChart").getContext("2d");
  if (radarChart) radarChart.destroy();

  radarChart = new Chart(ctx, {
    type: "radar",
    data: {
      labels: [
        "Safety (S)",
        "Privacy (P)",
        "Governance (G)",
        "Cybersecurity (C)",
        "Sustainability (U)",
        "Equity (E)",
        "Public Trust (T)"
      ],
      datasets: [{
        label: "Active Policy Profile",
        data: [scores.S, scores.P, scores.G, scores.C, scores.U, scores.E, scores.T],
        backgroundColor: "rgba(56, 189, 248, 0.22)",
        borderColor: "#38bdf8",
        pointBackgroundColor: "#38bdf8",
        borderWidth: 2
      }]
    },
    options: {
      layout: { padding: 14 },
      scales: {
        r: {
          min: 0,
          max: 100,
          ticks: { stepSize: 25, color: "#94a3b8", backdropColor: "transparent" },
          grid: { color: "#26334d" },
          angleLines: { color: "#26334d" },
          pointLabels: { color: "#f8fafc", font: { size: 11, weight: "600" } }
        }
      },
      plugins: { legend: { display: false } }
    }
  });
}

function renderAll() {
  const x = getSelections();
  const { scores, z, log, groupDetails } = simulate(x);
  const bands = runMonteCarlo(x, 1000);

  // 1. Render 7 Indicators + 10th-90th percentile bands
  const indContainer = document.getElementById("indicators-container");
  indContainer.innerHTML = "";
  let widestSpread = { key: "S", spread: 0 };

  INDICATORS.forEach((meta) => {
    const val = scores[meta.key];
    const p10 = bands[meta.key].p10;
    const p90 = bands[meta.key].p90;
    const spread = p90 - p10;
    if (spread > widestSpread.spread) widestSpread = { key: meta.label, spread };

    const color = val >= 62 ? "var(--good)" : val >= 42 ? "var(--warn)" : "var(--bad)";
    const zTag = z[meta.key] !== undefined ? `z = ${z[meta.key].toFixed(1)} &rarr; ` : "";

    indContainer.innerHTML += `
      <div class="indicator-row">
        <div class="indicator-header">
          <span>${meta.label} <small style="color:var(--muted); font-weight:400;">· ${meta.area}</small></span>
          <span>
            <span class="ci-band">${zTag}[${p10.toFixed(0)}–${p90.toFixed(0)}]</span>
            <strong style="color:${color}; margin-left:0.35rem;">${val.toFixed(1)}</strong>
          </span>
        </div>
        <div class="bar-bg">
          <div class="bar-fill" style="width:${val}%; background:${color};"></div>
        </div>
      </div>
    `;
  });

  document.getElementById("uncertainty-callout").innerHTML =
    widestSpread.spread >= 14
      ? `<strong>Uncertainty Note:</strong> Wide 10th–90th percentile spread on <strong>${widestSpread.key} (&plusmn;${(widestSpread.spread / 2).toFixed(1)} pts)</strong> indicates sensitivity to Grade B/C weight assumptions.`
      : `<strong>Uncertainty Note:</strong> Narrow Monte Carlo bands across indicators show this configuration's trade-off profile is robust to parameter uncertainty.`;

  // 2. Render Layer 4 Group Net Impacts
  const groupsContainer = document.getElementById("groups-container");
  groupsContainer.innerHTML = "";
  Object.values(groupDetails).forEach((g) => {
    const netColor = g.net >= 0.05 ? "var(--good)" : g.net >= -0.05 ? "var(--warn)" : "var(--bad)";
    groupsContainer.innerHTML += `
      <div class="group-card">
        <h3>${g.name}</h3>
        <div style="font-size:1.25rem; font-weight:700; color:${netColor}; margin-bottom:0.3rem;">
          Net Impact: ${g.net >= 0 ? "+" : ""}${g.net.toFixed(3)}
        </div>
        <div style="font-size:0.82rem; color:var(--muted);">
          Surveillance Exposure: <strong>${(g.exposure * 100).toFixed(0)}%</strong> ·
          Unmitigated Bias Factor: <strong>+${(g.bias * 100).toFixed(0)}%</strong>
        </div>
      </div>
    `;
  });

  // 3. Render Rule Log Table
  const logBody = document.getElementById("rule-log-body");
  logBody.innerHTML = "";
  log.forEach((entry) => {
    const ptColor = entry.pts > 0 ? "var(--good)" : "var(--bad)";
    logBody.innerHTML += `
      <tr>
        <td><strong>${entry.label}</strong></td>
        <td><span class="badge">${entry.ind}</span></td>
        <td style="color:${ptColor}; font-weight:700;">${entry.pts > 0 ? "+" : ""}${entry.pts.toFixed(1)}</td>
        <td><span class="badge grade-${entry.grade}">Grade ${entry.grade}</span> ${entry.because}</td>
      </tr>
    `;
  });

  // 4. Pareto Check & Plain-Language Trade-Off Summary
  if (!cachedParetoSpace) cachedParetoSpace = computeAll972(currentMaximin);
  const currentMatch = cachedParetoSpace.find((item) =>
    Object.keys(x).every((k) => item.x[k] === x[k])
  );
  const paretoCount = cachedParetoSpace.filter((item) => item.pareto).length;

  document.getElementById("pareto-badge-box").innerHTML = currentMatch && currentMatch.pareto
    ? `<span class="badge grade-A">PARETO-OPTIMAL (Non-Dominated across S, P, E, G)</span>`
    : `<span class="badge grade-C">PARETO-DOMINATED (Another setup improves S, P, E, or G without worsening others)</span>`;

  const ranked = [...INDICATORS].sort((a, b) => scores[b.key] - scores[a.key]);
  const top = ranked[0];
  const bottom = ranked[ranked.length - 1];
  const worstGroup = Object.values(groupDetails).sort((a, b) => a.net - b.net)[0];

  document.getElementById("tradeoff-summary").innerHTML = `
    Your current setup achieves its highest score in <strong>${top.label} (${scores[top.key].toFixed(1)})</strong> while creating the sharpest deficit in <strong>${bottom.label} (${scores[bottom.key].toFixed(1)})</strong>.
    Under <strong>${currentMaximin === 0.7 ? "Rawlsian Maximin (0.7)" : "Utilitarian Average (0.0)"}</strong> weighting, <strong>${worstGroup.name}</strong> experiences the lowest net outcome (<strong>${worstGroup.net >= 0 ? "+" : ""}${worstGroup.net.toFixed(3)}</strong>).
    Across all 972 possible configurations, <strong>${paretoCount}</strong> lie on the non-dominated Pareto frontier—confirming that no single design wins on safety, privacy, equity, and governance simultaneously.
  `;

  // 5. Render Tornado Sensitivity Chart
  renderTornado(x);

  // 6. Render 972-Configuration Pareto Scatter Plot
  renderParetoChart(cachedParetoSpace, scores);
}

function renderTornado(x) {
  const target = document.getElementById("sensitivity-target").value;
  const swings = [];

  for (const [v, levels] of Object.entries(VAR_LEVELS)) {
    const vals = levels.map((_, idx) => {
      const copy = { ...x, [v]: idx };
      return simulate(copy).scores[target];
    });
    const minV = Math.min(...vals);
    const maxV = Math.max(...vals);
    swings.push({ variable: v.toUpperCase(), range: maxV - minV, minV, maxV });
  }
  swings.sort((a, b) => b.range - a.range);

  const ctx = document.getElementById("tornadoChart").getContext("2d");
  if (tornadoChart) tornadoChart.destroy();
  tornadoChart = new Chart(ctx, {
    type: "bar",
    data: {
      labels: swings.map((s) => s.variable),
      datasets: [{
        label: `Score Swing Range on ${target} (pts)`,
        data: swings.map((s) => Number(s.range.toFixed(1))),
        backgroundColor: "rgba(56, 189, 248, 0.75)",
        borderColor: "#38bdf8",
        borderWidth: 1
      }]
    },
    options: {
      indexAxis: "y",
      scales: {
        x: { min: 0, max: 60, grid: { color: "#26334d" }, ticks: { color: "#94a3b8" } },
        y: { grid: { display: false }, ticks: { color: "#f8fafc", font: { weight: "bold" } } }
      },
      plugins: { legend: { display: false } }
    }
  });
}

function renderParetoChart(space, activeScores) {
  const dominatedPts = [];
  const paretoPts = [];
  space.forEach((item) => {
    const pt = { x: Number(item.scores.P.toFixed(1)), y: Number(item.scores.S.toFixed(1)) };
    if (item.pareto) paretoPts.push(pt);
    else dominatedPts.push(pt);
  });

  const ctx = document.getElementById("paretoChart").getContext("2d");
  if (paretoChart) paretoChart.destroy();
  paretoChart = new Chart(ctx, {
    type: "scatter",
    data: {
      datasets: [
        {
          label: "Dominated (972 space)",
          data: dominatedPts,
          backgroundColor: "rgba(148, 163, 184, 0.25)",
          pointRadius: 2.5
        },
        {
          label: "Pareto-Optimal Frontier",
          data: paretoPts,
          backgroundColor: "rgba(245, 158, 11, 0.85)",
          pointRadius: 3.5
        },
        {
          label: "Current Setup",
          data: [{ x: Number(activeScores.P.toFixed(1)), y: Number(activeScores.S.toFixed(1)) }],
          backgroundColor: "#38bdf8",
          borderColor: "#ffffff",
          borderWidth: 2,
          pointRadius: 7
        }
      ]
    },
    options: {
      scales: {
        x: { min: 15, max: 85, title: { display: true, text: "Privacy & Rights (P)", color: "#94a3b8" }, grid: { color: "#26334d" }, ticks: { color: "#94a3b8" } },
        y: { min: 45, max: 75, title: { display: true, text: "Public Safety (S)", color: "#94a3b8" }, grid: { color: "#26334d" }, ticks: { color: "#94a3b8" } }
      },
      plugins: { legend: { labels: { color: "#e2e8f0", boxWidth: 12 } } }
    }
  });
}

function applyPreset(name) {
  const presets = {
    // Part B9 Worked Example: c=1, a=1, r=1, o=1, t=1, h=0, e=0
    b9:      { coverage: 1, analytics: 1, retention: 1, oversight: 1, transparency: 1, hosting: 0, energy: 0 },
    rights:  { coverage: 0, analytics: 0, retention: 0, oversight: 2, transparency: 2, hosting: 0, energy: 1 },
    dragnet: { coverage: 2, analytics: 2, retention: 2, oversight: 0, transparency: 0, hosting: 1, energy: 0 }
  };
  const sel = presets[name];
  for (const [k, v] of Object.entries(sel)) document.getElementById(k).value = v;
  renderAll();
}

function setMaximin(val) {
  currentMaximin = val;
  cachedParetoSpace = null;
  document.getElementById("btn-rawls").classList.toggle("active-toggle", val === 0.7);
  document.getElementById("btn-util").classList.toggle("active-toggle", val === 0.0);
  renderAll();
}

["coverage", "analytics", "retention", "oversight", "transparency", "hosting", "energy"].forEach((id) => {
  document.getElementById(id).addEventListener("change", renderAll);
});
document.getElementById("sensitivity-target").addEventListener("change", () => renderTornado(getSelections()));
window.addEventListener("DOMContentLoaded", renderAll);