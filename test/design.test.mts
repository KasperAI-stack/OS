// Designreglerne for HeyOtto Tasks som test (se dashboard/DESIGN.md).
// Kører med npm test, også i GitHub Actions før hver deploy: en feature, der bryder
// designsystemet, kommer ikke i luften. Reglen og dens begrundelse står i DESIGN.md.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const CSS_RAW = readFileSync(new URL("../dashboard/app.css", import.meta.url), "utf8");
const HTML = readFileSync(new URL("../dashboard/index.html", import.meta.url), "utf8");
const CSS = CSS_RAW.replace(/\/\*[\s\S]*?\*\//g, (c) => c.replace(/[^\n]/g, " ")); // behold linjenumre

const lineOf = (src: string, idx: number) => src.slice(0, idx).split("\n").length;

// Alle regelblokke: { selector, prop, value, line }
type Decl = { selector: string; prop: string; value: string; line: number };
const DECLS: Decl[] = [];
for (const m of CSS.matchAll(/([^{}]*)\{([^{}]*)\}/g)) {
  const selector = m[1].trim();
  let offset = m.index! + m[1].length + 1;
  for (const part of m[2].split(";")) {
    const i = part.indexOf(":");
    if (i > 0) {
      const prop = part.slice(0, i).trim();
      const lead = part.length - part.trimStart().length;
      DECLS.push({ selector, prop, value: part.slice(i + 1).trim(), line: lineOf(CSS, offset + lead) });
    }
    offset += part.length + 1;
  }
}
const isToken = (d: Decl) => d.prop.startsWith("--");
const report = (bad: Decl[]) => bad.map((d) => `  app.css:${d.line}  ${d.selector.split("\n").pop()} { ${d.prop}: ${d.value} }`).join("\n");

test("design: skriftstørrelser kun fra typeskalaen (--fs-*)", () => {
  const bad = DECLS.filter((d) => d.prop === "font-size" && !/^(var\(--fs-[a-z0-9-]+\)|inherit|1em|100%)$/.test(d.value));
  assert.equal(bad.length, 0, "Brug et --fs-*-token (se DESIGN.md, Typografi):\n" + report(bad));
  assert.doesNotMatch(HTML, /font-size\s*:/, "index.html må ikke sætte font-size inline; lav en klasse i app.css");
});

test("design: farver kun som tokens i app.css (ingen rå hex/rgb/hsl i regler)", () => {
  const bad = DECLS.filter((d) => !isToken(d) && /#[0-9a-f]{3,8}\b|\b(rgba?|hsla?)\(/i.test(d.value));
  assert.equal(bad.length, 0, "Læg farven i et token i afsnit 1 (lyst og mørkt tema) og brug var(--…):\n" + report(bad));
});

test("design: index.html har ingen egne farver", () => {
  const bad: string[] = [];
  for (const m of HTML.matchAll(/#[0-9a-fA-F]{6}\b|#[0-9a-fA-F]{3}\b(?![\w-])|\b(rgba?|hsla?)\(/g)) {
    const line = HTML.split("\n")[lineOf(HTML, m.index!) - 1];
    if (/<meta name="theme-color"/.test(line)) continue;      // browserens ramme: skal være en literal
    if (/href="#|data-[a-z-]+="#|location\.hash|"#"/.test(line)) continue; // ankre, ikke farver
    bad.push(`  index.html:${lineOf(HTML, m.index!)}  ${line.trim().slice(0, 120)}`);
  }
  assert.equal(bad.length, 0, "Farver hører hjemme i app.css som tokens; brug en klasse eller var(--…):\n" + bad.join("\n"));
});

test("design: alle var(--…) findes som token", () => {
  const defined = new Set<string>();
  for (const src of [CSS, HTML]) for (const m of src.matchAll(/(--[a-zA-Z0-9-]+)\s*:/g)) defined.add(m[1]);
  // Tokens sat fra JavaScript (el.style.setProperty("--x", …))
  for (const m of HTML.matchAll(/setProperty\(\s*["'](--[a-zA-Z0-9-]+)/g)) defined.add(m[1]);
  const missing = new Set<string>();
  for (const src of [CSS, HTML]) for (const m of src.matchAll(/var\((--[a-zA-Z0-9-]+)\s*(,)?/g)) {
    if (m[1].endsWith("-")) continue; // sammensat i JavaScript: "var(--pc-" + farve + ")"
    if (!m[2] && !defined.has(m[1])) missing.add(m[1]);
  }
  assert.deepEqual([...missing], [], "Ukendte tokens; tilføj dem i app.css afsnit 1 eller brug et eksisterende");
});

test("design: ingen dekorative gradienter (kun mønstre som skravering og gitterlinjer)", () => {
  const bad = DECLS.filter((d) => /gradient\(/.test(d.value) && !/repeating-/.test(d.value) && !/transparent/.test(d.value));
  assert.equal(bad.length, 0, "Gradienter er AI slop her (DESIGN.md, Det vil vi ikke):\n" + report(bad));
  assert.doesNotMatch(HTML, /(linear|radial|conic)-gradient\(/, "index.html må ikke lave gradienter");
});

test("design: etiketter står med almindelige bogstaver (uppercase kun på ::first-letter)", () => {
  const bad = DECLS.filter((d) => d.prop === "text-transform" && /uppercase/.test(d.value) && !/::first-letter/.test(d.selector));
  assert.equal(bad.length, 0, report(bad));
});

test("design: ingen confirm()/alert()/prompt() og ingen AI-gnist", () => {
  assert.doesNotMatch(HTML, /(?<![\w.])(window\.)?(confirm|alert|prompt)\(/, "Brug askConfirm/flash med Fortryd (DESIGN.md, Mønstre)");
  assert.doesNotMatch(HTML + CSS_RAW, /✦/, "Assistentens tegn er Otto (OTTO_MARK), ikke gnisten ✦");
});

test("design: hver projektfarve og hver status har token og klasse", () => {
  const pcolors = JSON.parse(HTML.match(/var PCOLORS = (\[[^\]]*\])/)![1].replace(/'/g, '"')) as string[];
  for (const c of pcolors) {
    assert.match(CSS, new RegExp(`--pc-${c}\\s*:`), `token --pc-${c} mangler`);
    assert.match(CSS, new RegExp(`\\.pc-${c}\\s*\\{`), `klassen .pc-${c} mangler`);
  }
  for (const k of ["i-gang", "blokeret", "faerdig", "droppet", "ukendt"]) {
    assert.match(CSS, new RegExp(`\\.spill\\.s-${k}\\s*\\{`), `statuspillen .spill.s-${k} mangler`);
  }
});

test("design: hver komponent i DESIGN.md findes i app.css", () => {
  const doc = readFileSync(new URL("../dashboard/DESIGN.md", import.meta.url), "utf8");
  const section = doc.split(/^## /m).find((s) => s.startsWith("Komponenter"));
  assert.ok(section, "DESIGN.md mangler afsnittet ## Komponenter");
  const classes = [...section!.matchAll(/`\.([a-z][a-z0-9-]*)`/g)].map((m) => m[1]);
  assert.ok(classes.length > 10, "kataloget i DESIGN.md ser tomt ud");
  const missing = classes.filter((c) => !new RegExp(`\\.${c}(?![\\w-])`).test(CSS));
  assert.deepEqual(missing, [], "DESIGN.md nævner klasser, som ikke findes i app.css; ret kataloget eller CSS'en");
});
