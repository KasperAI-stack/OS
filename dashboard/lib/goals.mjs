/* HeyOtto Tasks — mål (M19). Ingen AI: regler.

   Bruges både af appen (hentes med import() i dashboard/index.html) og af serveren
   (/ext/goals, MCP og Assistentens data_read), så der kun findes én udgave af reglerne.

   Data (alle tre lister kan mangle i ældre data):
     maal3: [{ id, title, til, hvorfor }]                         3-årsmål
     maal1: [{ id, title, aar, parent, maalepunkt }]              1-årsmål; parent = et 3-årsmåls id
     kpier: [{ id, name, enhed, retning: "op"|"ned", samles: "sum"|"gennemsnit"|"seneste",
               goal, standard, maal: { "ÅÅÅÅ-MM": tal }, faktisk: { "ÅÅÅÅ-MM": tal } }]
   På et projekt: goal (et 1-årsmåls id) eller goal_none (begrundelse), start, deadline,
   deadline_first (den første deadline, sat af appen), outcome ("droppet") og done_at. */

const DONE = /^(færdig|faerdig)$/i;
const DROPPED = /^droppet$/i;
const isDay = (s) => typeof s === "string" && /^\d{4}-\d{2}-\d{2}$/.test(s);
const isMon = (s) => typeof s === "string" && /^\d{4}-(0[1-9]|1[0-2])$/.test(s);
const st = (t) => String((t && t.status) || "").trim();
const numOr = (v) => { const x = typeof v === "number" ? v : parseFloat(v); return isFinite(x) ? x : null; };

export const PSTATE = {
  "droppet":      { key: "droppet",      label: "Droppet",      css: "st-droppet",      pill: "s-droppet" },
  "naaet":        { key: "naaet",        label: "Nået",         css: "st-faerdig",      pill: "s-faerdig" },
  "ikke-naaet":   { key: "ikke-naaet",   label: "Ikke nået",    css: "st-blokeret",     pill: "s-blokeret" },
  "risiko":       { key: "risiko",       label: "I risiko",     css: "st-ukendt",       pill: "s-ukendt" },
  "udskudt":      { key: "udskudt",      label: "Udskudt",      css: "st-i-gang",       pill: "s-i-gang" },
  "i-gang":       { key: "i-gang",       label: "I gang",       css: "st-i-gang",       pill: "s-i-gang" },
  "ikke-startet": { key: "ikke-startet", label: "Ikke startet", css: "st-ikke-startet", pill: "s-ikke-startet" }
};
// Rækkefølgen i filtre og forklaringer
export const PSTATE_ORDER = ["naaet", "i-gang", "udskudt", "risiko", "ikke-naaet", "ikke-startet", "droppet"];

export const lists = (data) => ({
  maal3: Array.isArray(data && data.maal3) ? data.maal3 : [],
  maal1: Array.isArray(data && data.maal1) ? data.maal1 : [],
  kpier: Array.isArray(data && data.kpier) ? data.kpier : []
});

export const isRealProject = (p) => !!p && p.kind !== "drift" && p.kind !== "adhoc";

/* ---------- Et 1-årsmåls periode ----------
   "Hvor skal vi være om et år?" Et 1-årsmål har en start (fra, ÅÅÅÅ-MM) og en dato, hvor målet skal
   være nået (dato, ÅÅÅÅ-MM-DD), normalt 12 måneder. Ældre mål med kun aar gælder januar–december. */
const addMonths = (m, n) => {
  const i = Number(m.slice(0, 4)) * 12 + Number(m.slice(5, 7)) - 1 + n;
  return Math.floor(i / 12) + "-" + String(i % 12 + 1).padStart(2, "0");
};
const monthEnd = (m) => m + "-" + String(new Date(Date.UTC(+m.slice(0, 4), +m.slice(5, 7), 0)).getUTCDate()).padStart(2, "0");
export { addMonths, monthEnd };

// Et nyt 1-årsmål: fra denne måned til udgangen af måneden 11 måneder frem (12 måneder i alt)
export function defaultPeriod(todayIso) {
  const fra = todayIso.slice(0, 7);
  return { fra, dato: monthEnd(addMonths(fra, 11)) };
}
export function goalPeriod(g) {
  const y = Number(g && g.aar) || null;
  const fra = isMon(g && g.fra) ? g.fra : (y ? y + "-01" : "");
  const dato = isDay(g && g.dato) ? g.dato : (y ? y + "-12-31" : "");
  if (!fra || !dato) return null;
  const ms = [];
  for (let m = fra; m <= dato.slice(0, 7) && ms.length < 36; m = addMonths(m, 1)) ms.push(m);
  return { fra, dato, months: ms };
}
// Aktuelt: målet er ikke nået sin dato endnu (eller har ingen periode)
export function isCurrentGoal(g, todayIso) {
  const p = goalPeriod(g);
  return !p || p.dato >= todayIso;
}

// Dage mellem to datoer (b − a), regnet i UTC, så sommertid ikke giver en halv dag
export function daysBetween(a, b) {
  const u = (s) => Date.UTC(Number(s.slice(0, 4)), Number(s.slice(5, 7)) - 1, Number(s.slice(8, 10)));
  return Math.round((u(b) - u(a)) / 86400000);
}

/* ---------- Projektets status ----------
   Første regel, der passer, vinder (se M19):
     Droppet → Nået → Ikke nået → I risiko → Udskudt → I gang → Ikke startet.
   "Udskudt" står også som flag (postponed, dage) ved de andre, så tidslinjen kan vise
   den første deadline, selv når projektet er i risiko eller ikke nået.
   fcTasks er prognosens tasks ({ id: { status, finish } }); den kan mangle. */
export function projectState(p, tasks, fcTasks, todayIso) {
  const deadline = isDay(p && p.deadline) ? p.deadline : "";
  const first = isDay(p && p.deadline_first) ? p.deadline_first : "";
  const postponed = deadline && first && deadline > first ? daysBetween(first, deadline) : 0;
  const counted = (tasks || []).filter((t) => !DROPPED.test(st(t)));
  const open = counted.filter((t) => !DONE.test(st(t)));
  const out = (key, extra = {}) => ({ ...PSTATE[key], deadline, first, postponed, open: open.length, done: counted.length - open.length, total: counted.length, ...extra });

  if (p && p.outcome === "droppet") return out("droppet");
  if (counted.length && !open.length) return out("naaet", { doneAt: isDay(p.done_at) ? p.done_at : "" });
  if (deadline && deadline < todayIso) return out("ikke-naaet");
  if (deadline) {
    const fc = fcTasks || {};
    const late = open.filter((t) => {
      const f = fc[t.id];
      return (isDay(t.due) && t.due > deadline) || (f && ((f.finish && f.finish > deadline) || f.status === "risiko" || f.status === "over"));
    });
    if (late.length) return out("risiko", { late: late.map((t) => t.id) });
  }
  if (postponed) return out("udskudt");
  if (counted.some((t) => DONE.test(st(t)) || /^(i gang|blokeret)$/i.test(st(t)))) return out("i-gang");
  return out("ikke-startet");
}

// Projektets spænd i måneder (ÅÅÅÅ-MM): start → deadline. Mangler de, bruges opgaverne.
export function projectSpan(p, tasks) {
  let a = isDay(p.start) ? p.start.slice(0, 7) : "", b = isDay(p.deadline) ? p.deadline.slice(0, 7) : "";
  for (const t of tasks || []) {
    const s = isMon(t.start) ? t.start : (isMon(t.sprint) ? t.sprint : "");
    const e = isMon(t.end) ? t.end : (isDay(t.due) ? t.due.slice(0, 7) : s);
    if (!isDay(p.start) && s && (!a || s < a)) a = s;
    if (!isDay(p.deadline) && e && (!b || e > b)) b = e;
  }
  if (!a && !b) return null;
  if (!a) a = b;
  if (!b || b < a) b = a;
  return { from: a, to: b };
}

/* ---------- Tjek af projekter (appen viser dem som problemer i data) ---------- */
export function goalProblems(data) {
  const { maal3, maal1, kpier } = lists(data);
  const out = [];
  const ids3 = new Set(maal3.map((g) => g.id)), ids1 = new Set(maal1.map((g) => g.id));
  // Et 1-årsmål kan stå alene; kun en kobling til et 3-årsmål, der ikke findes, er en fejl
  for (const g of maal1) if (g.parent && !ids3.has(g.parent)) out.push("1-årsmålet „" + (g.title || g.id) + "“ peger på et 3-årsmål, der ikke findes");
  for (const p of (data.projects || []).filter(isRealProject)) {
    if (p.goal && !ids1.has(p.goal)) out.push("Projektet „" + (p.name || p.id) + "“ peger på et mål, der ikke findes (" + p.goal + ")");
  }
  for (const t of data.tasks || []) if (t.goal && !ids1.has(t.goal)) out.push((t.id || "En opgave") + ": peger på et mål, der ikke findes (" + t.goal + ")");
  for (const k of kpier) {
    if (k.goal && !ids1.has(k.goal)) out.push("KPI'en „" + (k.name || k.id) + "“ peger på et mål, der ikke findes (" + k.goal + ")");
    for (const m of Object.keys(k.faktisk || {}).concat(Object.keys(k.maal || {}))) {
      if (!isMon(m)) out.push("KPI'en „" + (k.name || k.id) + "“ har en ugyldig måned: " + m);
    }
  }
  return out;
}

// Mangler projektet et mål? (kun rigtige projekter; drift og ad hoc er ikke projekter)
export const needsGoal = (p) => isRealProject(p) && !p.goal && !String(p.goal_none || "").trim();

/* ---------- KPI'er ---------- */

export const months = (year) => Array.from({ length: 12 }, (_, i) => year + "-" + String(i + 1).padStart(2, "0"));

// Målet for en måned: en afvigelse for netop den måned, ellers standarden
export function kpiTarget(k, month) {
  const own = k && k.maal ? numOr(k.maal[month]) : null;
  return own != null ? own : numOr(k && k.standard);
}
export const kpiActual = (k, month) => (k && k.faktisk ? numOr(k.faktisk[month]) : null);

// Andel nået: faktisk/mål, eller mål/faktisk når mindre er bedre
function ratio(k, actual, target) {
  if (actual == null || target == null) return null;
  if (k.retning === "ned") return actual <= 0 ? (target >= 0 ? 1 : null) : target / actual;
  return target === 0 ? (actual >= 0 ? 1 : null) : actual / target;
}
export const tone = (r) => (r == null ? "" : r >= 1 ? "good" : r >= 0.8 ? "warn" : "crit");

export function kpiMonth(k, month) {
  const actual = kpiActual(k, month), target = kpiTarget(k, month);
  const r = ratio(k, actual, target);
  return { month, actual, target, ratio: r, tone: tone(r) };
}

// År til dato: de måneder i året, der er begyndt (til og med denne måned). En måned, der er
// slut uden et tal, står i missing. Denne måned tæller kun med, hvis der er tastet et tal.
export function kpiYtd(k, year, todayIso) {
  const cur = todayIso.slice(0, 7);
  const ms = months(year).filter((m) => m <= cur);
  const missing = ms.filter((m) => m < cur && kpiActual(k, m) == null);
  const used = ms.filter((m) => kpiActual(k, m) != null && kpiTarget(k, m) != null);
  const how = k.samles === "gennemsnit" || k.samles === "seneste" ? k.samles : "sum";
  let actual = null, target = null;
  if (used.length) {
    if (how === "seneste") {
      const last = used[used.length - 1];
      actual = kpiActual(k, last); target = kpiTarget(k, last);
    } else {
      actual = used.reduce((s, m) => s + kpiActual(k, m), 0);
      target = used.reduce((s, m) => s + kpiTarget(k, m), 0);
      if (how === "gennemsnit") { actual /= used.length; target /= used.length; }
    }
  }
  const r = ratio(k, actual, target);
  return { year, how, actual, target, ratio: r, tone: tone(r), months: used.length, missing };
}

/* ---------- Et 1-årsmål samlet ---------- */

// Alle rigtige projekter med status, pr. mål. states: { projektId: projectState(...) }
export function projectStates(data, fcTasks, todayIso) {
  const out = {};
  for (const p of (data.projects || []).filter(isRealProject)) {
    out[p.id] = projectState(p, (data.tasks || []).filter((t) => t.project === p.id), fcTasks, todayIso);
  }
  return out;
}

export function goalSummary(data, goal, states, todayIso) {
  const projects = (data.projects || []).filter((p) => isRealProject(p) && p.goal === goal.id);
  const counts = {};
  for (const k of PSTATE_ORDER) counts[k] = 0;
  for (const p of projects) {
    const s = states[p.id];
    if (s) counts[s.key]++;
  }
  const postponed = projects.filter((p) => states[p.id] && states[p.id].postponed).length;
  const counted = projects.filter((p) => states[p.id] && states[p.id].key !== "droppet").length;
  const kpis = lists(data).kpier.filter((k) => k.goal === goal.id).map((k) => ({ id: k.id, name: k.name, ...kpiYtd(k, Number(todayIso.slice(0, 4)), todayIso) }));
  return { id: goal.id, projects: projects.map((p) => p.id), counts, postponed, counted, reached: counts.naaet, share: counted ? counts.naaet / counted : 0, kpis };
}

/* ---------- Tid uden mål (timer pr. uge lige nu) ----------
   Opgaver i et projekt arver projektets mål. Ad hoc-opgaver kan have deres eget (t.goal).
   Drift og rutiner har intet mål. routineHours er rutinernes faste tid pr. uge. */
export function goalHours(data, routineHours = 0) {
  const byId = new Map((data.projects || []).map((p) => [p.id, p]));
  let withGoal = 0, noGoal = 0, drift = routineHours, adhoc = 0;
  for (const t of data.tasks || []) {
    if (DONE.test(st(t)) || DROPPED.test(st(t))) continue;
    const h = Math.max(0, numOr(t.hours) || 0);
    if (!h) continue;
    const p = byId.get(t.project);
    if (p && p.kind === "drift") drift += h;
    else if (!p || p.kind === "adhoc") { if (t.goal) withGoal += h; else adhoc += h; }
    else if (p.goal) withGoal += h;
    else noGoal += h;
  }
  const without = noGoal + drift + adhoc;
  return { withGoal, without, noGoalProjects: noGoal, drift, adhoc, total: withGoal + without };
}

/* ---------- Til API'et og Assistenten ---------- */
export function goalsOverview(data, fcTasks, todayIso) {
  const { maal3, maal1, kpier } = lists(data);
  const states = projectStates(data, fcTasks, todayIso);
  const names = new Map((data.projects || []).map((p) => [p.id, p.name]));
  return {
    today: todayIso,
    maal3: maal3.map((g) => ({ id: g.id, title: g.title, til: g.til ?? null, hvorfor: g.hvorfor || "" })),
    maal1: maal1.map((g) => {
      const s = goalSummary(data, g, states, todayIso);
      return {
        id: g.id, title: g.title, aar: g.aar ?? null, fra: (goalPeriod(g) || {}).fra || "", dato: (goalPeriod(g) || {}).dato || "",
        parent: g.parent || "", maalepunkt: g.maalepunkt || "",
        projects: s.projects.map((id) => ({ id, name: names.get(id) || id, status: states[id].label, deadline: states[id].deadline, deadline_first: states[id].first, postponedDays: states[id].postponed })),
        counts: s.counts, kpis: s.kpis.map((k) => ({ id: k.id, name: k.name, actual: k.actual, target: k.target, ratio: k.ratio, missingMonths: k.missing }))
      };
    }),
    kpier: kpier.map((k) => ({ id: k.id, name: k.name, enhed: k.enhed || "", retning: k.retning === "ned" ? "ned" : "op", samles: k.samles || "sum", goal: k.goal || "",
      standard: numOr(k.standard), top: !!k.top, maal: k.maal || {}, faktisk: k.faktisk || {} })),
    withoutGoal: (data.projects || []).filter(isRealProject).filter((p) => !p.goal)
      .map((p) => ({ id: p.id, name: p.name, status: states[p.id].label, reason: String(p.goal_none || "").trim() }))
  };
}

// Appen sætter selv de felter, der skal huskes: den første deadline og datoen, et projekt blev nået.
// Giver true, hvis noget blev ændret.
export function stampProjects(data, todayIso) {
  let changed = false;
  for (const p of (data.projects || []).filter(isRealProject)) {
    if (isDay(p.deadline) && !isDay(p.deadline_first)) { p.deadline_first = p.deadline; changed = true; }
    const tasks = (data.tasks || []).filter((t) => t.project === p.id && !DROPPED.test(st(t)));
    const reached = tasks.length && tasks.every((t) => DONE.test(st(t)));
    if (reached && !isDay(p.done_at)) { p.done_at = todayIso; changed = true; }
    if (!reached && p.done_at) { delete p.done_at; changed = true; }
  }
  return changed;
}
