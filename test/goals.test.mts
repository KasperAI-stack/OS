// M19: reglerne for mål, projektstatus og KPI'er (dashboard/lib/goals.mjs)
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  projectState, projectSpan, goalProblems, needsGoal, kpiTarget, kpiMonth, kpiYtd,
  goalSummary, projectStates, goalHours, goalsOverview, stampProjects, goalPeriod, defaultPeriod, isCurrentGoal
} from "../dashboard/lib/goals.mjs";

const TODAY = "2027-06-15";
const P = (o: Record<string, unknown> = {}) => ({ id: "p", name: "P", kind: "projekt", goal: "g1", ...o });
const T = (status: string, o: Record<string, unknown> = {}) => ({ id: "t" + Math.random(), project: "p", title: "x", status, ...o });

test("status: droppet vinder over alt", () => {
  assert.equal(projectState(P({ outcome: "droppet", deadline: "2027-01-01" }), [T("Ikke startet")], {}, TODAY).key, "droppet");
});

test("status: nået, når alle opgaver (uden droppede) er færdige — også efter deadline", () => {
  const s = projectState(P({ deadline: "2027-01-01", done_at: "2027-01-05" }), [T("Færdig"), T("Droppet")], {}, TODAY);
  assert.equal(s.key, "naaet");
  assert.equal(s.doneAt, "2027-01-05");
  assert.equal(projectState(P(), [], {}, TODAY).key, "ikke-startet", "uden opgaver er intet nået");
});

test("status: ikke nået, når deadline er passeret", () => {
  assert.equal(projectState(P({ deadline: "2027-06-14" }), [T("I gang")], {}, TODAY).key, "ikke-naaet");
  assert.equal(projectState(P({ deadline: "2027-06-15" }), [T("I gang")], {}, TODAY).key, "i-gang", "deadline i dag er ikke passeret");
});

test("status: i risiko, når en opgave ligger efter projektets deadline eller prognosen siger det", () => {
  const p = P({ deadline: "2027-07-01" });
  assert.equal(projectState(p, [T("I gang", { due: "2027-07-10" })], {}, TODAY).key, "risiko");
  const t = T("I gang", { id: "a" });
  assert.equal(projectState(p, [t], { a: { status: "ok", finish: "2027-07-03" } }, TODAY).key, "risiko");
  assert.equal(projectState(p, [t], { a: { status: "risiko", finish: "" } }, TODAY).key, "risiko");
  assert.equal(projectState(p, [t], { a: { status: "ok", finish: "2027-06-20" } }, TODAY).key, "i-gang");
});

test("status: udskudt, og flaget følger med, når projektet også er i risiko", () => {
  const s = projectState(P({ deadline: "2027-08-01", deadline_first: "2027-07-01" }), [T("I gang")], {}, TODAY);
  assert.equal(s.key, "udskudt");
  assert.equal(s.postponed, 31);
  const r = projectState(P({ deadline: "2027-08-01", deadline_first: "2027-07-01" }), [T("I gang", { due: "2027-09-01" })], {}, TODAY);
  assert.equal(r.key, "risiko");
  assert.equal(r.postponed, 31);
  assert.equal(projectState(P({ deadline: "2027-07-01", deadline_first: "2027-08-01" }), [T("I gang")], {}, TODAY).postponed, 0, "fremrykket er ikke udskudt");
});

test("status: i gang og ikke startet", () => {
  assert.equal(projectState(P(), [T("Ikke startet"), T("Færdig")], {}, TODAY).key, "i-gang");
  assert.equal(projectState(P(), [T("Blokeret")], {}, TODAY).key, "i-gang");
  assert.equal(projectState(P(), [T("Ikke startet")], {}, TODAY).key, "ikke-startet");
});

test("spænd: start og deadline, ellers opgaverne", () => {
  assert.deepEqual(projectSpan(P({ start: "2027-02-10", deadline: "2027-05-01" }), []), { from: "2027-02", to: "2027-05" });
  assert.deepEqual(projectSpan(P(), [T("I gang", { start: "2027-03", end: "2027-04" }), T("x", { sprint: "2027-01", due: "2027-06-02" })]), { from: "2027-01", to: "2027-06" });
  assert.equal(projectSpan(P(), []), null);
});

test("tjek: mål, der ikke findes, og projekter uden mål", () => {
  const data = {
    maal3: [{ id: "v", title: "V" }], maal1: [{ id: "g1", title: "G", parent: "v" }, { id: "g2", title: "Forkert", parent: "x" }, { id: "g3", title: "Alene", parent: "" }],
    kpier: [{ id: "k", name: "K", goal: "nej", faktisk: { "2027-13": 1 } }],
    projects: [P({ goal: "findes-ikke" }), { id: "drift", kind: "drift" }], tasks: [{ id: "a1", project: "adhoc", goal: "g1" }]
  };
  const probs = goalProblems(data);
  assert.equal(probs.length, 4, probs.join("\n"));
  assert.equal(needsGoal(P({ goal: "" })), true);
  assert.equal(needsGoal(P({ goal: "", goal_none: "Lovkrav" })), false);
  assert.equal(needsGoal({ id: "drift", kind: "drift" }), false);
});

test("KPI: mål pr. måned, afvigelser og retning", () => {
  const k = { id: "k", standard: 40, maal: { "2027-12": 60 }, faktisk: { "2027-01": 44, "2027-02": 30 } };
  assert.equal(kpiTarget(k, "2027-03"), 40);
  assert.equal(kpiTarget(k, "2027-12"), 60);
  assert.equal(kpiMonth(k, "2027-01").tone, "good");
  assert.equal(kpiMonth(k, "2027-02").tone, "crit");
  assert.equal(kpiMonth(k, "2027-03").actual, null);
  const down = { id: "c", retning: "ned", standard: 10, faktisk: { "2027-01": 12 } };
  assert.equal(kpiMonth(down, "2027-01").tone, "warn", "12 mod 10, når mindre er bedre: 83 %");
});

test("KPI: år til dato, manglende måneder og måden at samle på", () => {
  const k = { id: "k", standard: 10, faktisk: { "2027-01": 10, "2027-02": 8, "2027-04": 12, "2027-06": 1 } };
  const y = kpiYtd(k, 2027, TODAY);
  assert.equal(y.actual, 31);
  assert.equal(y.target, 40);
  assert.deepEqual(y.missing, ["2027-03", "2027-05"]);
  assert.equal(y.tone, "crit");
  assert.equal(kpiYtd({ ...k, samles: "gennemsnit" }, 2027, TODAY).actual, 31 / 4);
  assert.equal(kpiYtd({ ...k, samles: "seneste" }, 2027, TODAY).actual, 1);
  assert.equal(kpiYtd({ id: "x", standard: 5 }, 2027, TODAY).ratio, null);
});

test("et 1-årsmål samlet: projekter pr. status og KPI'er", () => {
  const data = {
    maal1: [{ id: "g1", aar: 2027, parent: "v" }], kpier: [{ id: "k", name: "Leads", goal: "g1", standard: 10, faktisk: { "2027-01": 10 } }],
    projects: [P({ id: "a" }), P({ id: "b", deadline: "2027-01-01" }), P({ id: "c", outcome: "droppet" }), P({ id: "d", goal: "andet" })],
    tasks: [{ id: "1", project: "a", status: "Færdig" }, { id: "2", project: "b", status: "I gang" }]
  };
  const s = goalSummary(data, data.maal1[0], projectStates(data, {}, TODAY), TODAY);
  assert.deepEqual(s.projects, ["a", "b", "c"]);
  assert.equal(s.counts.naaet, 1);
  assert.equal(s.counts["ikke-naaet"], 1);
  assert.equal(s.counted, 2, "droppede tæller ikke med i andelen");
  assert.equal(s.share, 0.5);
  assert.equal(s.kpis[0].ratio, 1);
});

test("tid uden mål: projekter arver målet, drift og rutiner har intet", () => {
  const data = {
    projects: [P({ id: "a" }), P({ id: "b", goal: "" }), { id: "drift", kind: "drift" }, { id: "adhoc", kind: "adhoc" }],
    tasks: [
      { id: "1", project: "a", status: "I gang", hours: 5 }, { id: "2", project: "b", status: "I gang", hours: 2 },
      { id: "3", project: "drift", status: "I gang", hours: 1 }, { id: "4", project: "adhoc", status: "I gang", hours: 1.5 },
      { id: "5", project: "adhoc", status: "I gang", hours: 1, goal: "g1" }, { id: "6", project: "a", status: "Færdig", hours: 9 }
    ]
  };
  const h = goalHours(data, 2);
  assert.equal(h.withGoal, 6);
  assert.equal(h.without, 2 + 3 + 1.5);
  assert.equal(h.total, 12.5);
});

test("stempler: første deadline og datoen, projektet blev nået", () => {
  const p: any = P({ deadline: "2027-07-01" });
  const data = { projects: [p], tasks: [{ id: "1", project: "p", status: "Færdig" }] };
  assert.equal(stampProjects(data, TODAY), true);
  assert.equal(p.deadline_first, "2027-07-01");
  assert.equal(p.done_at, TODAY);
  p.deadline = "2027-08-01";
  assert.equal(stampProjects(data, "2027-06-20"), false, "den første deadline og nået-datoen flytter sig ikke");
  assert.equal(p.deadline_first, "2027-07-01");
  data.tasks.push({ id: "2", project: "p", status: "I gang" });
  stampProjects(data, TODAY);
  assert.equal(p.done_at, undefined, "en ny åben opgave gør projektet ikke-nået igen");
});

test("1-årsmålets periode: 12 måneder frem, og ældre mål med kun et år", () => {
  assert.deepEqual(defaultPeriod("2026-11-29"), { fra: "2026-11", dato: "2027-10-31" });
  const p = goalPeriod({ fra: "2026-11", dato: "2027-10-31" })!;
  assert.equal(p.months.length, 12);
  assert.equal(p.months[0], "2026-11");
  assert.equal(p.months[11], "2027-10");
  assert.deepEqual(goalPeriod({ aar: 2026 })!.months.length, 12, "kun aar: januar–december");
  assert.equal(goalPeriod({ aar: 2026 })!.dato, "2026-12-31");
  assert.equal(goalPeriod({}), null);
  assert.equal(isCurrentGoal({ aar: 2025 }, TODAY), false);
  assert.equal(isCurrentGoal({ fra: "2027-01", dato: "2027-12-31" }, TODAY), true);
});

test("oversigten til API'et", () => {
  const data = {
    maal3: [{ id: "v", title: "Vækst", til: 2029 }], maal1: [{ id: "g1", title: "50 kunder", aar: 2027, parent: "v" }], kpier: [],
    projects: [P({ id: "a", name: "Web" }), P({ id: "b", name: "Lov", goal: "", goal_none: "Lovkrav" })], tasks: []
  };
  const o = goalsOverview(data, {}, TODAY);
  assert.equal(o.maal1[0].projects[0].name, "Web");
  assert.deepEqual(o.withoutGoal, [{ id: "b", name: "Lov", status: "Ikke startet", reason: "Lovkrav" }]);
  assert.deepEqual(goalsOverview({ projects: [], tasks: [] }, {}, TODAY).maal1, [], "ældre data uden mål virker");
});
