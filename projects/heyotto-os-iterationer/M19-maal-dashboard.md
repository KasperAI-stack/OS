# M19: Mål-dashboard: 3-årsmål, 1-årsmål, KPI'er og projekterne, der skal nå dem

**Status (2026-11-29):** bygget og testet lokalt (alle tests grønne, a11y uden fund, set i lyst og mørkt på 1440 og 390 px). Ikke committet og ikke udrullet.

## Det er bygget

- **Siden "Mål"** (`#maal`, i sidebaren under Kapacitet og i mobilens "Mere"): årsvælger, tre tal (projekter nået, udskudt/i risiko/ikke nået, tid uden mål denne uge), 3-årsmålene som grupper med årets 1-årsmål som kort, tidslinjen for året med filter og KPI-tabellen. Tomme tilstande, Fortryd ved sletning.
- **Tjekket i projektdialogen:** et projekt kan ikke gemmes uden et 1-årsmål eller "Bidrager ikke til et mål" med en begrundelse. Felterne start, deadline og udfald (følger opgaverne / droppet). Drift og ad hoc springer tjekket over.
- **Projektsiden** viser status, målet og deadline (med den første deadline, når den er flyttet) og et banner, når målet mangler. **Projekter-siden** viser status, deadline og mål på hvert kort.
- **Ad hoc-opgaver** kan få et mål i opgavedialogen.
- **Regnestykket** i `dashboard/lib/goals.mjs` (tests i `test/goals.test.mts`). Appen husker selv `deadline_first` og `done_at` (`stampProjects`, ved hver ændring og ved opstart).
- **Alarmer:** "Projektet … er udskudt" (gul) og "Projektet … nåede ikke sin deadline" (rød) i `forecast.mjs`, så de også kommer som push og i "Assistenten siger" med en Åbn-knap.
- **API:** `GET /ext/goals`, MCP-værktøjet `list_goals`, og `/ext/projects` + `list_projects` med `goal`, `deadline`, `deadline_first`, `status` og `postponedDays`. Assistentens `data_read` giver målene med. Dokumenteret i `docs/api.md` og `docs/openapi.json`.

### Efter Kaspers feedback (2026-11-29)

- **"Rediger mål"** (sidens primære knap): én bred dialog med alle 3-årsmål, årets 1-årsmål og KPI'erne som rækker. Man kan tilføje, rette og slette det hele og gemme med ét tryk. Tomme nye rækker forsvinder. Sletning stoppes med en forklaring, når et mål har 1-årsmål eller projekter.
- **KPI-bokse øverst:** KPI'er med "Vis som boks øverst" (`top: true`) står som bokse over de andre tal, med år til dato (sum, gennemsnit eller seneste måned), andel af målet og den seneste måneds tal. Et klik åbner KPI'en, hvor denne og forrige måneds tal også kan tastes.
- **Målet er tidslinjen** (Kaspers rettelse: "hvert projekt skal ikke have en tidslinje. målet er en tidslinje og har en række projekter"). Et 1-årsmål har en periode: `fra` (måned) og `dato` (hvornår målet skal være nået), som standard de næste 12 måneder. Ældre mål med kun `aar` gælder januar–december. Hvert aktuelt 1-årsmål er én tidslinje fra start til flaget med datoen; projekterne står som kort (navn, status, deadline) i den måned, de skal være færdige. Projekter uden deadline står som "Ikke planlagt endnu". "+ Projekt" på målet opretter et projekt med målet valgt. Siden viser de aktuelle 1-årsmål (dato ikke passeret); tidligere mål ligger foldet nederst. KPI-tabellen har sin egen årsvælger, fordi KPI'er stadig regnes pr. kalenderår.

## Afvigelser fra planen herunder

- **Tre lister i stedet for ét objekt:** målene ligger som `DATA.maal3`, `DATA.maal1` og `DATA.kpier` (ikke `DATA.maal = { treaar, aar, kpier }`), fordi fletningen ved samtidige ændringer arbejder med lister på øverste niveau. Felterne er de samme, og KPI'en har også `samles` (åbent spørgsmål 2, standard `sum`).
- **KPI-tal kan tastes for alle måneder, der er begyndt**, ikke kun denne og forrige. Gamle tal skal kunne rettes.
- **Assistenten får målene gennem `data_read`** i stedet for et nyt værktøj, så alle slags kørsler ser dem uden at ændre værktøjslisterne.
- **Åbne spørgsmål besvaret med planens standard:** kalenderår, KPI'er lægges sammen som standard (kan vælges pr. KPI), og projekter kan kobles til næste års mål.

## Kasper skal selv

1. Se siden i forhåndsvisningen (`npm run preview` → `#maal`) eller efter udrulning.
2. Commit og push til `main` (så tester og udruller GitHub Actions).
3. **HeyOtto Studio:** tilføj `list_goals` under `"read"` i `studio.config.json` → `mcp` → `heyotto-tasks`. Studio afviser værktøjer, det ikke kender.
4. Skriv de rigtige 3-årsmål, 1-årsmål og KPI'er, og vælg mål på de eksisterende projekter (siden "Mål" viser dem, der mangler).

> Kaspers ønske (2026-11-29):
> - et mål-dashboard, hvor man indsætter 3-årige og 1-årige mål samt standard-KPI'er for hver måned
> - på dashboardet skal man kunne se en tidslinje med alle de projekter, der er sat i søen for at nå ens 1-årige mål (projekter er større opgaver med delopgaver, og de skal kobles på et mål). Man skal kunne se, hvad der er nået, udskudt, ikke nået osv.
> - alle projekter skal i et omfang hjælpe til ens 3- og 1-årige mål, derfor skal det tjekkes, når de oprettes

**Kaspers beslutninger (2026-11-29):**

1. **Tjekket ved oprettelse er påkrævet, men med en udvej.** Et projekt skal have et 1-årsmål. Man kan i stedet vælge "Bidrager ikke til et mål" og skrive en kort begrundelse. Så vises projektet som "uden mål" på dashboardet.
2. **Opgaver arver målet fra projektet.** En opgave i et projekt hører automatisk til projektets mål. Ad hoc-opgaver kan få et mål, men skal ikke. Dashboardet viser, hvor mange timer der går til arbejde uden mål.

## Analyse

### Hvad findes i dag

- **Projekter** (`DATA.projects`) har `id`, `name`, `kind` (projekt / drift / adhoc), `tagline` og `color`. De har **ingen deadline og ingen status**. Fremdriften findes kun i opgaverne.
- **Opgaver** (`DATA.tasks`) har `status`, `start`/`end` (måneder), `due` (dato), `remaining` og `priority`. Prognosen (`dashboard/lib/forecast.mjs`, M6) ved allerede, hvilke opgaver der er i risiko.
- **Sprints** har et sprintmål pr. projekt og måned. Det er projektets mål for en måned, ikke et forretningsmål. Det bliver ved med at være det.
- Projekter oprettes **kun i appen** (`editProject()` i `dashboard/index.html`). `/ext` og MCP kan ikke oprette projekter, så tjekket skal kun bo i projektdialogen.
- Serveren tjekker formen på `data` i `server/api.mts` (`validData`). Nye nøgler skal tilføjes der.

### Hvad mangler

1. Et sted til mål og KPI'er.
2. En kobling fra projekt til 1-årsmål.
3. En deadline på projektet. Uden den kan man ikke sige "udskudt" eller "ikke nået".
4. En **første** deadline, der huskes. "Udskudt" betyder, at deadlinen er flyttet senere end den første plan. Det kan ikke regnes ud bagefter, hvis den ikke gemmes.

## Datamodellen

Mål ligger i `data`, ligesom rutiner. Mål er noget, Kasper selv skriver og retter, og ændringerne skal kunne ses i Historik.

```js
DATA.maal = {
  treaar: [
    { id: "vaekst-2029", title: "HeyOtto er en forretning, jeg kan leve af", til: 2029, hvorfor: "…" }
  ],
  aar: [
    { id: "kunder-2027", aar: 2027, parent: "vaekst-2029",
      title: "50 betalende kunder i HeyOtto", maalepunkt: "50 kunder 31/12" }
  ],
  kpier: [
    { id: "leads", name: "Leads", enhed: "stk", retning: "op",   // "op": mere er bedre, "ned": mindre er bedre
      goal: "kunder-2027",                                     // valgfri: hvilket 1-årsmål KPI'en måler
      standard: 40,                                            // standardmål pr. måned
      maal: { "2027-12": 60 },                                 // afvigelser fra standarden for en måned
      faktisk: { "2027-01": 37, "2027-02": 44 } }              // tastes ind (eller sættes af Assistenten senere)
  ]
}
```

**Nye felter på projektet:**

| Felt | Betydning |
|---|---|
| `goal` | id på et 1-årsmål, eller `null` |
| `goal_none` | begrundelse, når projektet ikke bidrager til et mål (tekst, påkrævet når `goal` er `null`) |
| `start` | ÅÅÅÅ-MM-DD, valgfri. Mangler den, bruges den tidligste opgave |
| `deadline` | ÅÅÅÅ-MM-DD, valgfri, men et projekt uden deadline kan kun være "i gang" eller "nået" |
| `deadline_first` | den første deadline, sat automatisk første gang `deadline` gemmes. Kan ikke rettes i dialogen |
| `outcome` | sættes manuelt: `"droppet"`. Alt andet regnes ud |

**Opgaver:** et nyt valgfrit felt `goal` kun for ad hoc-opgaver (projekt med `kind: "adhoc"`). Opgaver i et projekt bruger projektets mål. Drift tæller som "uden mål" og vises for sig.

Gamle data uden `maal` virker uændret: appen og serveren lægger `{ treaar: [], aar: [], kpier: [] }` ind, når nøglen mangler.

### Projektets status (regnes ud, uden AI)

En ren funktion `projectState(project, tasks, forecast, todayIso)` i `dashboard/lib/goals.mjs`, delt mellem app og server som `forecast.mjs`:

| Status | Regel (første, der passer, vinder) |
|---|---|
| **Droppet** | `outcome === "droppet"` |
| **Nået** | mindst én opgave, og alle opgaver, der ikke er droppet, er færdige |
| **Ikke nået** | `deadline` < i dag, og ikke nået |
| **I risiko** | en åben opgave har deadline efter projektets deadline, eller prognosen siger, at en opgave bliver færdig efter projektets deadline |
| **Udskudt** | `deadline` > `deadline_first` (vises også sammen med "I risiko": "Udskudt 3 uger, i risiko") |
| **I gang** | mindst én opgave er i gang eller færdig |
| **Ikke startet** | ellers |

"Nået" registrerer datoen (`done_at`, den seneste færdige opgaves dato), så tidslinjen kan vise, om det var før eller efter deadline.

### 1-årsmålets status

- **Projekter:** "3 af 7 nået, 1 udskudt, 1 ikke nået".
- **KPI'er:** for hver KPI koblet til målet, år-til-dato: summen af `faktisk` mod summen af månedsmålene for de måneder, der er gået. Grøn ≥ 100 %, gul 80–99 %, rød < 80 % (for `retning: "ned"` omvendt).
- Ingen samlet "score", der blander de to. Det ville være et tal, ingen kan forklare.

## Siden "Mål"

Et nyt punkt i sidebarens top (`navBtn`, et nyt ikon `flag` i samme stil som de andre, som skal med i ikonkataloget i `DESIGN.md`) og i mobilens skuffe. Adresse `#maal`. Årsvælger øverst (standard: indeværende år). Bygget kun af komponenter i `dashboard/DESIGN.md`. Brug skillen `heyotto-tasks-design` før bygningen, og vis Kasper forhåndsvisningen, før resten bygges (tjeklistens punkt 5: det er en ny type side).

1. **3-årsmål** øverst: et kort pr. mål med titel, "til 2029" og de 1-årsmål, der hører under. Tom tilstand: "Skriv dit første 3-årsmål" med en knap.
2. **1-årsmål for året**: et kort pr. mål med projekttal, KPI-status og en lille ring for andelen af nåede projekter.
3. **Tidslinje for året** (hovedsagen): én række pr. 1-årsmål, projekterne som bjælker fra start til deadline under hver række. Genbruger tidslinjens gitter og måneder fra projektsiden.
   - Farve efter status (statusfarverne `--st-*`, ikke projektfarven).
   - Udskudt: en tynd markering ved `deadline_first` og bjælken forlænget til den nye deadline.
   - Nået: et flueben ved `done_at`.
   - Ikke nået: bjælken stopper ved deadline med rød status-pille.
   - Filter: Alle / Nået / Udskudt / Ikke nået / I risiko. Valget gemmes i browseren (visning er ikke data).
   - Sidst en række "Uden mål" med de projekter, der har `goal_none`, og begrundelsen som tooltip.
4. **KPI'er pr. måned**: en tabel med KPI'erne som rækker og årets 12 måneder som kolonner. Hver celle viser faktisk mod mål. Den indeværende og den forrige måned kan tastes direkte i cellen. Tom celle for en måned, der er gået: gul "mangler tal".
5. **Tid uden mål**: én linje nederst: "Denne uge går 6 t af 31 t til arbejde uden mål (drift 4 t, ad hoc 2 t)". Tallet kommer fra kapacitetsberegningen, der findes.

### Dialogerne

- **Nyt / ret 3-årsmål:** titel, til-år, hvorfor (valgfri).
- **Nyt / ret 1-årsmål:** titel, år, 3-årsmål (påkrævet), målepunkt (valgfri, "hvordan ved jeg, at det er nået?").
- **Ny / ret KPI:** navn, enhed, retning, 1-årsmål (valgfri), standardmål pr. måned, og en foldet sektion "Afvigende mål for enkelte måneder".
- **Slet** følger mønstret: udfør straks, tilbyd Fortryd. Et 1-årsmål med projekter kan ikke slettes, før projekterne er flyttet (som projekter med opgaver i dag).

### Tjekket ved oprettelse af projekter

I `editProject()` kommer to nye felter øverst under navnet:

- **"Hvilket mål hjælper projektet?"**: en liste over årets og næste års 1-årsmål, grupperet under deres 3-årsmål, og sidst "Bidrager ikke til et mål".
- Vælger man "Bidrager ikke til et mål", vises feltet **"Hvorfor skal det laves alligevel?"**, som skal udfyldes.
- Projektet kan ikke gemmes uden ét af de to. Fejlteksten: "Vælg det mål, projektet hjælper, eller skriv hvorfor det skal laves alligevel."
- Findes der ingen 1-årsmål endnu, står der et link "Skriv dine mål først" til `#maal`, og "Bidrager ikke" er stadig muligt, så man aldrig sidder fast.
- **Start** og **Deadline** som datofelter. Første gang deadline gemmes, sættes `deadline_first`.
- Typen "drift" og "adhoc" springer tjekket over: de er ikke projekter.

**Eksisterende projekter** uden mål tvinges ikke om. De står i "Uden mål" med teksten "mangler mål", og projektsiden viser en `.banner`: "Projektet er ikke koblet til et mål" med knappen "Vælg mål". Næste gang dialogen gemmes, gælder tjekket.

**Ad hoc-opgaver:** opgavedialogen får et valgfrit felt "Mål" kun, når projektet er "Uden projekt".

## Server, API og Assistenten

- `server/api.mts` (`validData`): `maal` er valgfri; er den sat, skal `treaar`, `aar` og `kpier` være lister, og hvert punkt skal have `id` og `title`/`name`. Et 1-årsmål skal pege på et 3-årsmål, der findes. Et projekt med `kind: "projekt"` uden både `goal` og `goal_none` afvises **ikke** af serveren (gamle projekter skal kunne gemmes); det er appens tjek.
- `/ext/goals` (scope `read`): mål, KPI'er og for hvert 1-årsmål dets projekter med status. `list_goals` som MCP-værktøj og som værktøj for Assistenten (`server/agent/tools.mts`), så Assistenten kan svare på "er vi på vej mod årets mål?" og nævne mål i ugeforslaget (M9).
- `/ext/projects` og `list_projects` giver også `goal`, `deadline`, `deadline_first` og den udregnede status.
- **Ingen automatiske KPI-tal i M19.** Tallene tastes ind. Hentes de senere fra Meta Ads eller andre kilder, er det en egen iteration, og den skal gå gennem OS'ets egen agent (agent-kernen, M7), ikke claude.ai-forbindelser.
- **Alarmer (M6):** ny gul alarm "Projekt udskudt" første gang `deadline` flyttes senere, og rød "Projekt ikke nået" dagen efter en overskredet deadline. Ingen push for KPI'er i M19.

## Trin

1. `dashboard/lib/goals.mjs`: `projectState`, `goalSummary`, `kpiMonth` (mål for en måned: afvigelse eller standard), `kpiYtd`. Tests i `test/goals.test.mts` for hver status-regel, også overlappet "udskudt og i risiko".
2. Datamodel: standardværdi for `maal` i `server/api.mts` og i appens indlæsning, `validData`, og `validate()` i appen (ukendt mål på et projekt, 1-årsmål uden 3-årsmål, KPI-måned i forkert format).
3. Projektdialogen: målfeltet, begrundelsen, start, deadline og `deadline_first`. Banneret på projektsiden for projekter uden mål.
4. Siden "Mål": 3-årsmål, 1-årsmål og dialogerne (uden tidslinje og KPI'er). **Forhåndsvisning til Kasper her**, før resten bygges.
5. Tidslinjen for året med statusfarver, udskudt-markering og filter.
6. KPI-tabellen med indtastning i cellerne.
7. "Tid uden mål" og det valgfrie mål på ad hoc-opgaver.
8. `/ext/goals`, `list_goals` (MCP og Assistenten), udvidet `/ext/projects`, OpenAPI-beskrivelsen (`test/openapi.test.mts`) og de to nye alarmer.
9. Demodata til `npm run preview` med to 3-årsmål, fire 1-årsmål, tre KPI'er og projekter i alle statusser.
10. Tjeklisten i `dashboard/DESIGN.md`: `npm test`, `npm run shots` (lyst og mørkt, 1440 og 390 px), `npm run a11y`.

## Åbne spørgsmål

1. **Kalenderår eller regnskabsår?** Planen bruger kalenderåret. Har Africa Tours eller HeyOtto et andet regnskabsår, skal årsvælgeren starte i en anden måned.
2. **Skal KPI'er kunne summeres eller være et niveau?** "Leads pr. måned" summeres over året; "konverteringsrate" gør ikke. Forslag: et felt `samles: "sum" | "gennemsnit" | "seneste"`, standard sum.
3. **Næste års 1-årsmål:** må man koble et projekt til næste års mål allerede nu (fx et projekt, der starter i december)? Planen siger ja.

## Færdig, når

- Man kan skrive 3-årsmål, 1-årsmål og KPI'er på siden "Mål", rette og slette dem med Fortryd.
- Et nyt projekt kan ikke gemmes uden et 1-årsmål eller en begrundelse.
- Tidslinjen viser årets projekter under deres mål, og Nået, Udskudt, Ikke nået, I risiko og Droppet kan skelnes uden at læse teksten.
- KPI-tabellen viser faktisk mod mål pr. måned og år-til-dato.
- Assistenten og `/ext/goals` kan læse mål og projektstatus.
- `npm test` er grøn, og skærmbilleder og a11y er tjekket.
