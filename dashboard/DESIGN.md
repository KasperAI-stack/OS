# HeyOtto Tasks: designsystemet

Gælder for **alt nyt i appen**: en ny side, en ny visning, en dialog, en knap, en besked. En ny feature skal se ud, som om den altid har været der. Det betyder, at den bygges af de byggeklodser, der står her, og ikke får sit eget udseende.

Designet blev lavet i M16, M16b og M17 (`projects/heyotto-os-iterationer/`) med skillen `ui-design`, og Kasper har godkendt det. Retningen hedder **"Ottos arbejdsbord"**: en tonet side med hvide kort, farve der altid betyder noget (status, projekt eller tidstype), og Otto som assistentens ansigt.

**Hvor tingene bor**

| Hvad | Hvor |
|---|---|
| Tokens (farver, skrift, afstand, skygger, hjørner) | `dashboard/app.css`, afsnit 1. Lyst tema i `:root`, mørkt i de to mørke blokke lige under |
| Komponenter (CSS) | `dashboard/app.css`, afsnit 2–15 |
| Render-hjælpere (JS) | `dashboard/index.html`: `icon()`, `projBadge()`, `projTag()`, `statusPill()`, `ring()`, `pageHead()`, `field()`, `flash()`, `askConfirm()` |
| Kaspers smag og afviste retninger | `.claude/skills/ui-design/references/smag-og-laeringer.md` (vinder over alt herunder) |
| Reglerne som test | `test/design.test.mts`, kører med `npm test` og før hver deploy |

## Principper

1. **Genbrug før nyt.** Findes der en komponent, bruges den. Mangler der en, laves den én gang i `app.css` (og evt. en hjælper i `index.html`), bruges mindst to steder og skrives ind i kataloget herunder.
2. **Dybde: tre flader.** Siden er Tåge (`--page`), indholdet ligger på hvide kort (`.card`, `--surface`, `--sh-card`), og sænkede felter i kort (bjælkens spor, tavlens kolonner) bruger `--sunken`. Dialoger har `--shadow-pop`. Ikke alt hvidt med linjer.
3. **Farve med én betydning, samme overalt.** Status, projekt og tidstype har hver deres farvefamilie (se Farver). En ny farve uden betydning er forbudt; en ny betydning får sit eget token.
4. **Data som grafik.** Tal står ved det, de tæller: ring for andel, bjælke for timer, antal i gruppehovedet.
5. **Rød er signalet.** Kun blokeret, overskredet og overbooket.
6. **Otto er assistenten.** Hans hoved (`OTTO_MARK`, `dashboard/otto/`) står ved alt, Assistenten siger og gør. Aldrig gnisten ✦.
7. **Det usynlige arbejde følger med:** tastatur, fokus, `lang="da"`, 44 px trykflader, mobil, tomme tilstande og Fortryd. Se Mønstre.

## Tokens

Alle værdier står i `app.css` afsnit 1. Brug altid `var(--…)`; testen afviser rå hex/rgb/hsl uden for et token og ukendte tokens.

**Typografi:** Geist (`--font`), tal med `.num` (tabulære cifre). Skriftstørrelser kun fra skalaen:

| Token | px | Bruges til |
|---|---|---|
| `--fs-display` | 48 | kun forsidens svar ("Du er 1,8 timer over …") |
| `--fs-h1` | 32 | sidetitel (`pageHead`) |
| `--fs-h2` | 20 | sektionstitel |
| `--fs-h3` | 16 | korttitel (`.card-hd h2`, `.grp-hd h2`) |
| `--fs-body` | 15 | rækker, felter, brødtekst |
| `--fs-nav` | 14 | sidebarens punkter |
| `--fs-small` | 13 | meta, hjælpetekst, kolonnehoveder, etiketter, piller |
| `--fs-count` | 12 | antal ved sidebarens punkter |
| `--fs-micro` | 11 | kun inde i grafik (Gantt, kalenderens timer, bogstavmærket) |
| `--fs-stat` | 28 | tallet i et kort med tal |
| `--fs-field` | 16 | felter på berøringsskærme (iOS zoomer under 16) |

Etiketter står med almindelige store og små bogstaver; `text-transform: uppercase` kun på `::first-letter`.

**Afstand:** `--s-1` 4 · `--s-2` 8 · `--s-3` 12 · `--s-4` 16 · `--s-5` 24 · `--s-6` 40, og `--gutter` 28 mellem sidebar og indhold. Kort står med `--s-4` imellem.

**Former:** `--r-box` 18 (kort), `--r-card` 22, `--r-inner` 14 (felter i kort, bannere), `--r-field` 10 (input). Knapper, piller og chips er helt runde (999px). `--tap` 44 er mindste trykflade.

**Farver** (lyst / mørkt står begge i `app.css`):

| Familie | Tokens | Betydning |
|---|---|---|
| Neutrale | `--page`, `--surface`, `--surface-2`, `--sunken`, `--ink`, `--ink-2`, `--muted`, `--border`, `--border-strong`, `--control-border` | flader, tekst, linjer |
| Primær | `--accent` (= blæk), `--on-accent` | primær handling er blæk, ikke lilla |
| Status (pille) | `--s-ikke-*`, `--s-gang-*`, `--s-blok-*`, `--s-faer-*`, `--s-ukendt-*` (`-fg` tekst, `-bg` flade) | Ikke startet grå, I gang violet, Blokeret rød, Færdig grøn, ukendt gul |
| Status (prik, bjælke) | `--st-ikke-startet`, `--st-i-gang`, `--st-blokeret`, `--st-faerdig`, `--st-droppet`, `--st-ukendt` | samme betydning, stærk farve |
| Projekter | `--pc-violet`, `--pc-rose`, `--pc-blue`, `--pc-teal`, `--pc-amber`, `--pc-green`, `--pc-slate`, `--pc-berry` (+ `--pc-ink` for drift), tekst `--on-pc` | et projekts farve; vælges i projektdialogen (`p.color`), ellers fast efter rækkefølge (`projColor()`) |
| Tidstype | `--c-drift`, `--c-projekt`, `--c-adhoc` | kapacitetens bjælke: drift blæk, projekter violet, ad hoc rosé |
| Sidebar | `--sidebar-*` | dæmpet lilla-grå `#1D1A26` i begge temaer |
| Fokus | `--focus` | kun fokusringen |

Kontrasten på piller og tekst er målt ≥ 4,5:1 i begge temaer (`npm run a11y`). En ny farve skal måles på samme måde.

## Komponenter

Byg med disse. Klassenavnene i backticks testes: de skal findes i `app.css`.

**Sider og flader**

| Komponent | Klasse / hjælper | Brug |
|---|---|---|
| Sidehoved | `.phead`, `pageHead(title, tagline)` | titel til venstre, handlinger til højre i `.pacts`. Ét pr. side |
| Kort | `.card`, `.card-hd` (titel + `.hint` + handlinger) | alt indhold ligger i kort på den tonede side |
| Sidens hovedpanel | `.panel` | højst ét pr. side: det vigtigste |
| Kort med tal | `.stats` > `.stat` med `.stat-k` (etiket), `.stat-v` (tal), `.stat-s` (forklaring) og evt. `ring()` | nøgletal; tallet er rigtige data, aldrig pynt |
| Gruppe med farve og antal | `.grp`, `.grp-hd` med `.grp-mk` (farvemærke), `h2` og `.grp-n` (antal) | "Over deadline 1", "I dag 2" |
| Tabel i kort | `.ttable`, `.trh` (kolonnehoved), `.trow2` (række) | Opgave · Projekt · Status · Timer · Deadline |
| Månedstabel | `.mtable-scroll` > `.mtable` (rigtig `<table>`), felter `.mt-in`, mål `.mt-goal`, celleflade `.mt-good` / `.mt-warn` / `.mt-crit` / `.mt-miss` | tal pr. måned, der tastes i cellen (KPI'er på Mål). Første kolonne står fast ved vandret rul |
| Tal over hele bredden | `.stats.wide` (+ `.kpis` for KPI-bokse: to pr. række på mobil) | tre `.stat` side om side øverst på en side (Mål); `.stats` alene står i en kolonne (Kapacitet) |
| Målet som tidslinje | `.road-goal` med `.road-hd`, `.tl` (`--n` måneder) > `.tl-cols` (gitter, `.tl-nowcol` = denne måned) med `.tcard.tl-card` (starter i sin måned, op til to måneder bred), `.tl-track` (`.road-line`, `.road-done`, `.tl-now`), `.tl-ticks`, `.tl-ends` (`.road-node`) | et 1-årsmål er én tidslinje over sin periode med flaget til sidst; projekterne står som kort i den måned, de skal være færdige (Mål). Projekter har ikke hver deres bjælke her |
| Bred dialog med rækker | `#editor.wide`, `.ga-sec`, `.ga-row` (`.ga-3`, `.ga-1`, `.ga-k`) | mange ting rettet på én gang ("Rediger mål"); ellers én ting pr. dialog |
| Tidslinje | `.gantt-scroll` > `.gantt` med `.g-bar` + statusklasse, `.g-diamond` (deadline), `.g-diamond.first` (første deadline, når den er flyttet) og `.legend` | opgaver på et projekt og projekter under et mål |
| Kort på tavlen | `.tcard` (+ `.st-blokeret` skravering, `.st-droppet` stiplet) | kanban og små kort i kort |
| Projektkort | `.pboxes` > `.pbox` | grid af projekter med ring og tal |
| Banner | `.banner` + `.banner-info` / `.banner-warn`, knapper i `.banner-acts` | noget, man skal vide om hele siden |
| Tom tilstand | `.empty`: første `p` siger hvad der mangler, en knap gør det | aldrig en tom flade |

**Mærker og piller**

| Komponent | Klasse / hjælper | Brug |
|---|---|---|
| Statuspille | `.spill` + `.s-i-gang` osv., `statusPill(task)` | status står altid som pille med tekst, ikke kun en prik |
| Projektmærke | `.pbadge` + `.pc-<farve>` (`.sm`, `.lg`), `projBadge(p)` | farvet firkant med forbogstav |
| Projekt med navn | `.ptag`, `projTag(p)` | i tabeller og kort |
| Sundhedspille | `.pill` + `.good` / `.warn` / `.crit` | prognose og risiko |
| Mærke | `.tag` (`.now` for i dag) | korte etiketter |
| Ring | `.ring`, `ring(andel, kritisk, label)` | andel 0–1; `label` er obligatorisk (skærmlæser) |

**Kontroller**

| Komponent | Klasse / hjælper | Brug |
|---|---|---|
| Knap | `.btn`, `.btn.primary` (én pr. område), `.btn.danger` | tekst siger hvad der sker: "Opret sprint", ikke "OK" |
| Ikonknap | `.icon-btn` + `icon(navn)` | altid `aria-label` |
| Ikoner | `icon(navn)` fra `ICON` i `index.html` | streg 1,8 i et 24-felt, runde ender. Nyt ikon tilføjes i `ICON` i samme stil, ingen emoji. `flag` = mål (sidebaren, målet på et projekt) |
| Værktøjslinje | `.toolbar` med `.tviews` > `.tvchip` (visninger med antal) og `.tsearch` | over lister: visninger, filtre, søg, "+ Ny" |
| Segmenteret kontrol | `.seg-ctl` med `button[aria-pressed]` | to til fire gensidigt udelukkende valg |
| Filterchips | `.chips` > `.chip` | filtre med antal |
| Felt | `field(label, html, hint)` → `.frow`, `.flab`, `.fhint` | alle felter i dialoger har synlig etiket |

**Beskeder og dialoger**

| Komponent | Klasse / hjælper | Brug |
|---|---|---|
| Statusbesked | `flash(tekst, fejl, { label, fn })` → `.flash` | succes forsvinder selv, fejl bliver stående; "Fortryd" som handling |
| Bekræftelse | `askConfirm({ title, text, yes, danger }, fn)` | kun ved det, der ikke kan fortrydes |
| Dialog | `openDialog(title, body, onSave, onDelete)` | redigering af én ting |

## Mønstre for en ny feature

- **Ny side:** `pageHead()` → evt. `.toolbar` → kort. Tilføj den i sidebaren med `navBtn()` og et ikon, og i mobilens fanebjælke/skuffe. Fokus flyttes til `h1` ved sideskift (sker i `route()`).
- **Tilstande:** hver visning har tom (`.empty` med en handling), henter, fejl (`flash(…, true)` eller `.banner`) og succes.
- **Gem:** ingen Gem-knap. Ændringer kalder `markDirty()` og gemmes af sig selv.
- **Slet og andre handlinger:** udfør straks og tilbyd "Fortryd" i `flash()`. `askConfirm()` kun når det ikke kan fortrydes. Aldrig `confirm()`, `alert()` eller `prompt()`.
- **Assistenten:** viser forslag som kort med Ottos hoved; den handler ikke uden et tryk.
- **Mobil:** alt virker på 390 px, trykflader ≥ 44 px, felter med `--fs-field`.
- **Tekst:** dansk, kort, i appens egne ord (opgave, projekt, sprint, rutine, Assistenten). Ingen hype, ingen teknik ("Claude Code", "API") i brugerfladen.

## Det vil vi ikke

Fra Kaspers feedback og `ingen-ai-slop.md`:

- Alt hvidt med kun linjer; sort-hvid minimalisme; at fjerne noget uden at erstatte det med noget bedre.
- Farvede kanter eller indre skygger som markering af det valgte. Brug en rolig flade.
- Mættet lilla på store flader.
- Dekorative gradienter, glas, pulserende mærker, emoji som pynt, gnisten ✦.
- En komponent, der ligner en eksisterende, men er lidt anderledes.
- At bygge en hel ny retning, før Kasper har set den.

## Tjekliste: færdig med en feature

1. Byggede jeg kun af komponenterne herover? Hvis jeg lavede en ny: står den i kataloget?
2. `npm test` er grøn (inkl. `test/design.test.mts`).
3. `npm run preview` og `npm run shots`: set i lyst og mørkt tema på 1440 og 390 px.
4. `npm run a11y` uden fund.
5. Ved en ny visuel retning eller en ny type side: vist for Kasper, før resten bygges (skillen `ui-design`).
6. Fik jeg ny feedback fra Kasper om udseendet? Så står den i `smag-og-laeringer.md`, og reglen her er rettet.
