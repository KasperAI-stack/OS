---
name: heyotto-tasks-design
description: Holder hver ny feature i HeyOtto Tasks på det godkendte design ("Ottos arbejdsbord"). Brug den, før du bygger eller ændrer noget, Kasper kan se i appen (dashboard/index.html, dashboard/app.css): en ny side, visning, dialog, knap, liste, besked eller indstilling, også når opgaven mest handler om logik eller server og kun har en lille brugerflade.
---

# HeyOtto Tasks: ny feature i samme design

Designsystemet står i `dashboard/DESIGN.md`. Denne skill er arbejdsgangen, der sikrer, at det bliver brugt.

## Før du bygger

1. Læs `dashboard/DESIGN.md` og `.claude/skills/ui-design/references/smag-og-laeringer.md`. Kaspers ord vinder.
2. Skriv kort, hvilke komponenter fra kataloget featuren bygges af, fx "sidehoved + toolbar + grupper med `.grp-hd` + `.ttable` + `statusPill()`".
3. Find den side i appen, der ligner mest, og byg på samme måde (læs dens render-funktion i `dashboard/index.html`).
4. Mangler der en komponent? Så er det designarbejde:
   - Lille (en ny variant, et nyt ikon): lav den af tokens, brug den mindst to steder, og skriv den ind i kataloget i `DESIGN.md`.
   - Stor (ny type side, nyt mønster, ny farve eller betydning): brug skillen `ui-design`, og vis Kasper en mockup eller skærmbilleder, før resten bygges.

## Mens du bygger

- Kun tokens: `var(--fs-*)`, `var(--s-*)`, farvetokens. En ny farve får et token i både lyst og mørkt tema i `app.css` afsnit 1.
- Ingen inline-farver eller -skriftstørrelser i `index.html`; lav en klasse.
- Ny CSS i det afsnit af `app.css`, komponenten hører til, ikke et nyt "M19"-afsnit nederst.
- Tom tilstand, fejl, Fortryd, 44 px trykflader, mobil og fokus som beskrevet under Mønstre i `DESIGN.md`.

## Før du siger, at det er færdigt

1. `npm test`. `test/design.test.mts` tester designreglerne; den kører også i GitHub Actions før hver deploy, så en rød test stopper udrulningen. Ret koden, ikke testen. Er en regel forkert, så ret den i både `DESIGN.md` og testen og sig det til Kasper.
2. `npm run preview`, `npm run shots`: se skærmbillederne med Read, lyst og mørkt, 1440 og 390 px. Ligner den nye del resten af appen?
3. `npm run a11y` uden fund.
4. Opdatér `DESIGN.md`, hvis du har tilføjet en komponent, et token eller et mønster.
5. Rapportér ærligt, hvad der er set og testet, og hvad der ikke er.

## Når Kasper giver feedback på udseendet

Skriv den i `smag-og-laeringer.md` med dato og hans ord, ret reglen i `DESIGN.md`, og gør den til en test i `test/design.test.mts`, hvis den kan måles.
