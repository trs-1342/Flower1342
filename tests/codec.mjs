// Round-trip tests for the gift link codec: node tests/codec.mjs
import { buildSync } from "esbuild";
import assert from "node:assert/strict";
const { outputFiles } = buildSync({
  entryPoints: [new URL("../src/gifts.ts", import.meta.url).pathname],
  bundle: true, format: "esm", write: false,
});
const g = await import("data:text/javascript," + encodeURIComponent(outputFiles[0].text));
const base = { style: "natural", lang: "tr", paper: "ink", shape: "ticket", font: "serif",
  length: 1, zoom: 1, light: 1, speed: 0.65, detail: 1, wind: 0, grass: 0, pixels: 2,
  occasion: 0, motion: 0, view: 0, seal: 1, name: "", note: "" };
const back = (h) => Object.fromEntries(g.params(h));
const cases = [
  { name: "Deniz", occasion: 1, paper: "confetti", note: g.greeting(1, "tr") },
  { name: "Çağrı. 🌸", note: "İyi ki varsın, IŞIL! Iğdır'dan sevgiler ♡ & #1 ünlem!" },
  { name: "Ayşe", note: "", occasion: 2 },
  { name: "x", note: "a.b&c#d!e?f %20 \n satır" },
  { name: "", note: "So glad you’re here — I love us… (really)" },
  { name: "Ölçü", style: "opal", wind: 0.35, grass: 1, speed: 0, zoom: 1.37, view: 3, seal: 0, lang: "en" },
  { name: "日本語 مرحبا 😀👍🏽", note: "\u0000" },
];
for (const c of cases) {
  const s = { ...base, ...c };
  for (const gift of [true, false]) {
    const h = g.compact(s, gift);
    assert.match(h, /^#1[A-Za-z0-9_-]+$/, h);
    const p = back(h);
    assert.equal(p.name, s.name.normalize === undefined ? s.name : s.name);
    assert.equal(p.note, s.note);
    for (const k of ["style", "lang", "paper", "occasion", "wind", "grass", "speed", "zoom", "view", "seal"])
      if (p[k] !== undefined) assert.equal(String(p[k]), String(s[k]), k);
    assert.equal(!!p.draft, !gift && !!(s.name || s.note));
    for (const word of [s.name, s.note].flatMap((x) => x.split(/\W+/)).filter((w) => w.length > 2))
      assert(!h.toLowerCase().includes(word.toLowerCase()), "visible: " + word + " in " + h);
    console.log(h.length.toString().padStart(3), h);
  }
}
// Legacy links keep working.
assert.equal(back("#birthday.Deniz").name, "Deniz");
assert.equal(back("#style=opal&name=Deniz").style, "opal");
assert.equal(back("#~C6N1.%C3%87a%C4%9Fr%C4%B1%2E.%21").name, "Çağrı.");
assert.equal(back("#1***").name, undefined);
assert.equal(back("#1A").name, undefined);
assert.equal(g.compact(base), "");
console.log("codec passed");
