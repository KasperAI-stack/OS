/* Opdigtede demo-data til forhåndsvisningen (scripts/preview.mts). Ingen rigtige personer,
   kunder eller tal. Datoerne regnes fra i dag, så visningerne altid har en aktuel sprint,
   deadlines denne uge og én overskredet opgave. */

const pad = (n: number) => String(n).padStart(2, "0");
const iso = (d: Date) => d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
const month = (d: Date) => d.getFullYear() + "-" + pad(d.getMonth() + 1);
const days = (n: number) => { const d = new Date(); d.setDate(d.getDate() + n); return d; };
const months = (n: number) => { const d = new Date(); d.setDate(1); d.setMonth(d.getMonth() + n); return d; };
const lastOf = (d: Date) => iso(new Date(d.getFullYear(), d.getMonth() + 1, 0));

// Faktiske KPI-tal fra januar og frem til (ikke med) denne måned. null = ikke tastet.
function past(year: number, vals: (number | null)[]) {
  const cur = month(new Date()), out: Record<string, number> = {};
  vals.forEach((v, i) => { const m = year + "-" + pad(i + 1); if (v != null && m < cur) out[m] = v; });
  return out;
}

export function demoData({ over = false } = {}) {
  const now = month(new Date()), prev = month(months(-1)), next = month(months(1)), next2 = month(months(2));
  const t = (id: string, project: string, title: string, o: Record<string, unknown> = {}) =>
    ({ id, project, title, status: "Ikke startet", sprint: "", start: now, end: "", due: "", owner: "", epic: "", hours: 0, note: "", ...o });

  return {
    meta: { updated: iso(new Date()), note: "Demo-data til forhåndsvisning" },
    kapacitet: { contract: 37, meetings: 6, admin: 4, other: 2, ceiling: 85, adhoc: over ? 6 : 3 },
    uger: [],
    epics: { E1: "Lancering", E2: "Indhold" },
    projects: [
      { id: "drift", name: "Drift", kind: "drift", tagline: "Løbende arbejde, der kører hver uge" },
      { id: "adhoc", name: "Ad hoc", kind: "adhoc", tagline: "Det uplanlagte" },
      { id: "nyt-website", name: "Nyt website", kind: "projekt", tagline: "Ny forside og bookingflow før sæsonstart",
        goal: "m1-online", start: iso(months(-2)), deadline: iso(days(30)), deadline_first: iso(days(-6)) },
      { id: "vinterkampagne", name: "Vinterkampagne", kind: "projekt", tagline: "Annoncer og mails til vintersæsonen",
        goal: "m1-online", start: iso(months(-1)), deadline: iso(days(14)), deadline_first: iso(days(14)) },
      { id: "nyhedsbrev", name: "Nyhedsbrev", kind: "projekt", tagline: "Månedligt brev til eksisterende kunder", goal: "m1-igen", start: iso(months(-2)), deadline: iso(days(40)), deadline_first: iso(days(40)) },
      { id: "booking-v1", name: "Booking online v1", kind: "projekt", tagline: "Første version af online booking", goal: "m1-online", start: iso(months(-3)), deadline: iso(days(-20)), deadline_first: iso(days(-20)), done_at: iso(days(-22)) },
      // Planlagt hen over de næste 12 måneder for at nå 1-årsmålene
      { id: "ny-bookingside", name: "Ny bookingside", kind: "projekt", tagline: "Booking i tre trin", goal: "m1-online", start: iso(months(1)), deadline: iso(months(3)) },
      { id: "anmeldelser", name: "Anmeldelser på siden", kind: "projekt", tagline: "Gæsternes anmeldelser ved hver rejse", goal: "m1-online", deadline: iso(months(5)) },
      { id: "mobilbetaling", name: "Mobilbetaling", kind: "projekt", tagline: "Betal med MobilePay", goal: "m1-online", deadline: iso(months(7)) },
      { id: "soegeannoncer", name: "Søgeannoncer", kind: "projekt", tagline: "Annoncer på de vigtigste søgninger", goal: "m1-online", deadline: iso(months(9)) },
      { id: "genkoebsmail", name: "Genkøbsmail", kind: "projekt", tagline: "Mail et år efter rejsen", goal: "m1-igen", deadline: iso(months(3)) },
      { id: "kundeklub", name: "Kundeklub", kind: "projekt", tagline: "Fordele til faste gæster", goal: "m1-igen", deadline: iso(months(8)) },
      { id: "tilbudsskabeloner", name: "Skabeloner til tilbud", kind: "projekt", tagline: "Tilbud på ti minutter", goal: "m1-manuelt", deadline: iso(months(2)) },
      { id: "auto-rapport", name: "Automatisk ugerapport", kind: "projekt", tagline: "Rapporten laver sig selv", goal: "m1-manuelt" },
      { id: "prisliste", name: "Ny prisliste", kind: "projekt", tagline: "Priser for næste sæson", goal: "m1-manuelt", start: iso(months(-3)), deadline: iso(days(-10)), deadline_first: iso(days(-10)) },
      { id: "gdpr", name: "GDPR-oprydning", kind: "projekt", tagline: "Gamle kundedata slettes", goal_none: "Lovkrav: skal gøres uanset mål", start: iso(days(10)), deadline: iso(months(2)) },
      { id: "faktura", name: "Automatisk faktura", kind: "projekt", tagline: "Fakturaer direkte fra bookingen", goal: "m1-manuelt", outcome: "droppet", start: iso(months(-6)), deadline: iso(months(-1)) }
    ],
    // Mål (M19): opdigtede mål og tal
    maal3: [
      { id: "m3-vaekst", title: "Dobbelt så mange gæster som i dag", til: new Date().getFullYear() + 3, hvorfor: "Så forretningen kan bære to faste ansatte mere" },
      { id: "m3-drift", title: "En forretning, der kører uden mig hver dag", til: new Date().getFullYear() + 3 }
    ],
    maal1: [
      // Hvor skal virksomheden være om et år? Hvert mål gælder 12 måneder fra sin start.
      { id: "m1-online", title: "Flere bookinger online", fra: month(months(-1)), dato: lastOf(months(10)), aar: months(10).getFullYear(), parent: "m3-vaekst", maalepunkt: "60 % af bookingerne laves online" },
      { id: "m1-igen", title: "Faste kunder kommer igen", fra: month(months(-1)), dato: lastOf(months(10)), aar: months(10).getFullYear(), parent: "m3-vaekst", maalepunkt: "30 % genkøb" },
      { id: "m1-manuelt", title: "Halvt så meget manuelt arbejde", fra: month(months(-2)), dato: lastOf(months(9)), aar: months(9).getFullYear(), parent: "m3-drift" }
    ],
    kpier: [
      { id: "kpi-ctr", name: "CTR", enhed: "%", retning: "op", samles: "gennemsnit", goal: "m1-online", standard: 2.5, top: true,
        faktisk: past(new Date().getFullYear(), [1.9, 2.1, 2.4, 2.6, 2.2, 2.0, 2.3, 2.7, 2.8, 2.6, null]) },
      { id: "kpi-aov", name: "AOV", enhed: "kr.", retning: "op", samles: "gennemsnit", goal: "m1-online", standard: 18000, top: true,
        faktisk: past(new Date().getFullYear(), [16500, 17200, 19100, 18800, 17900, 16200, 15800, 18400, 19600, 20100, null]) },
      { id: "kpi-genkoeb", name: "Genkøb", enhed: "%", retning: "op", samles: "seneste", goal: "m1-igen", standard: 30, top: true,
        faktisk: past(new Date().getFullYear(), [18, 19, 21, 22, 22, 23, 24, 24, 25, 26, null]) },
      { id: "kpi-leads", name: "Leads", enhed: "stk.", retning: "op", samles: "sum", goal: "m1-online", standard: 40, maal: { [new Date().getFullYear() + "-01"]: 60 },
        faktisk: past(new Date().getFullYear(), [52, 38, 41, 44, 39, 30, 28, 35, 42, 47, null]) },
      { id: "kpi-bookinger", name: "Bookinger", enhed: "stk.", retning: "op", samles: "sum", goal: "m1-igen", standard: 12,
        faktisk: past(new Date().getFullYear(), [10, 9, 13, 14, 12, 8, null, 11, 12, 15, null]) },
      { id: "kpi-svartid", name: "Svartid på mails", enhed: "timer", retning: "ned", samles: "gennemsnit", goal: "m1-manuelt", standard: 24,
        faktisk: past(new Date().getFullYear(), [30, 28, 26, 25, 22, 20, 26, 24, 21, 19, null]) }
    ],
    sprints: [
      { project: "nyt-website", month: prev, goal: "Wireframes godkendt" },
      { project: "nyt-website", month: now, goal: "Forsiden er live på staging, og bookingflowet kan testes" },
      { project: "nyt-website", month: next, goal: "" },
      { project: "vinterkampagne", month: now, goal: "Tre annoncevarianter kører med eget budget" },
      { project: "nyhedsbrev", month: now, goal: "" }
    ],
    tasks: [
      t("w1", "nyt-website", "Forside: hero og tekst", { sprint: now, status: "I gang", hours: over ? 8 : 5, due: iso(days(3)), epic: "E1", owner: "Kasper", remaining: 6 }),
      t("w2", "nyt-website", "Bookingflow: trin 2 og 3", { sprint: now, status: "Ikke startet", hours: over ? 6 : 3, due: iso(days(12)), epic: "E1", start: now, end: next }),
      t("w3", "nyt-website", "Billeder fra fotograf", { sprint: now, status: "Blokeret", due: iso(days(-2)), note: "Venter på aftale om rettigheder", epic: "E2" }),
      t("w4", "nyt-website", "Opsæt staging", { sprint: now, status: "Færdig", epic: "E1" }),
      t("w5", "nyt-website", "Wireframes", { sprint: prev, start: prev, status: "Færdig" }),
      t("w6", "nyt-website", "SEO-gennemgang", { sprint: next, start: next, end: next2, hours: 0 }),
      t("k1", "vinterkampagne", "Annoncetekster, tre varianter", { sprint: now, status: "I gang", hours: 3, due: iso(days(1)), priority: "høj" }),
      t("k2", "vinterkampagne", "Målgrupper og budget", { sprint: now, status: "Ikke startet", hours: 2, due: iso(days(5)) }),
      t("k3", "vinterkampagne", "Rapport efter første uge", { sprint: now, status: "Ikke startet", due: iso(days(16)) }),
      t("n1", "nyhedsbrev", "Skriv udkast", { sprint: now, status: "Ikke startet", hours: 1.5, due: iso(days(8)) }),
      t("b1", "booking-v1", "Bookingformular", { start: month(months(-8)), end: month(months(-6)), status: "Færdig" }),
      t("b2", "booking-v1", "Betaling", { start: month(months(-6)), status: "Færdig" }),
      t("p1", "prisliste", "Priser fra leverandører", { start: month(months(-2)), status: "Færdig" }),
      t("p2", "prisliste", "Prisliste til hjemmesiden", { start: month(months(-1)), status: "I gang", hours: 1, due: iso(days(-10)) }),
      t("g1", "gdpr", "Liste over gamle kundedata", { start: month(days(10)) }),
      t("f1", "faktura", "Undersøg fakturamodul", { start: month(months(-5)), status: "Droppet" }),
      t("a1", "adhoc", "Svar revisor om bilag", { due: iso(days(0)), hours: 0.5 }),
      t("a2", "adhoc", "Ny pris fra trykkeri", { status: "Ikke startet" }),
      t("d1", "drift", "Ugentlig rapport", { status: "I gang", hours: 2 })
    ],
    rutiner: [
      { id: "ugerapport", name: "Ugerapport til ledelsen", every: "uge", weekday: 5, hours: 1, active: true, project: "", owner: "", note: "", last: "" },
      { id: "indbakke", name: "Tøm indbakken", every: "dag", hours: 0.5, active: true, project: "", owner: "", note: "", last: "" },
      { id: "regnskab", name: "Bilag til regnskab", every: "maaned", monthday: 0, hours: 1, active: false, project: "", owner: "", note: "", last: "" }
    ]
  };
}
