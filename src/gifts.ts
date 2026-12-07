export const occasions = [
  ["Serbest", "Personal", "", "", "✧"],
  [
    "Doğum günü",
    "Birthday",
    "Doğum günün kutlu olsun. İyi ki doğdun!",
    "Happy birthday. So glad you’re here!",
    "✺",
  ],
  [
    "Yıl dönümü",
    "Anniversary",
    "Birlikte geçirdiğimiz her güne, nice yıllara.",
    "To every day together, and all the years ahead.",
    "∞",
  ],
  [
    "Sevgililer Günü",
    "Valentine’s Day",
    "Sevgililer Günümüz kutlu olsun. İyi ki biz.",
    "Happy Valentine’s Day. I love us.",
    "♡",
  ],
  [
    "Teşekkür",
    "Thank you",
    "Hayatıma kattığın güzellikler için teşekkür ederim.",
    "Thank you for the beauty you bring into my life.",
    "❀",
  ],
];
export const greeting = (o: number, l: string) =>
  occasions[o]?.[l === "en" ? 3 : 2] ?? "";
// Versioned, sparse codec. Keep field order, enum indexes and defaults stable:
// they are part of every link already sent. Append new fields at the end only.
const keys = [
  "style",
  "lang",
  "paper",
  "shape",
  "font",
  "length",
  "zoom",
  "light",
  "speed",
  "detail",
  "wind",
  "grass",
  "pixels",
  "occasion",
  "motion",
  "view",
  "seal",
] as const;
export const styles = [
  "thread",
  "natural",
  "crystal",
  "opal",
  "porcelain",
  "nebula",
  "pixel",
  "toon",
  "normal",
];
export const papers = [
  "ink",
  "cream",
  "blush",
  "letter",
  "atlas",
  "arch",
  "confetti",
  "rings",
  "heart",
];
const enums: Record<string, string[]> = {
  style: styles,
  lang: ["tr", "en"],
  paper: papers,
  shape: ["ticket", "soft", "square"],
  font: ["serif", "sans"],
};
const defaults = [
  "natural",
  "tr",
  "ink",
  "ticket",
  "serif",
  1,
  1,
  1,
  0.65,
  1,
  0,
  0,
  2,
  0,
  0,
  0,
  1,
];
const aliases: Record<string, string> = {
  birthday: "C6N1",
  anniversary: "C7N2",
  love: "C8N3",
  thanks: "C5N4",
};
const scaled = (i: number) => i >= 5 && i <= 10;
const clean = (s: string) =>
  new TextDecoder().decode(new TextEncoder().encode(s));

// --- v1 "mühürlü" link format -------------------------------------------
// #1<base64url>. Fields, name and note are packed into a bit stream, text is
// written with a 6-bit Turkish-first alphabet (one URL character per common
// letter) and the stream is whitened, so the card can't be read from the link.
// This hides spoilers; it is not encryption.
const glyphs = [
  " ",
  ..."abcdefghijklmnopqrstuvwxyz",
  ..."çğıöşü",
  ..."0123456789",
  ...".,!?'-:’\n\"()âîû&/…",
];
const SHIFT = 61,
  ESC = 63,
  B64 = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";
const lower = (c: string) =>
  c === "I" ? "ı" : c === "İ" ? "i" : c.toLowerCase();
const upper = (c: string) =>
  c === "ı" ? "I" : c === "i" ? "İ" : c.toUpperCase();
function stream(n: number) {
  // mulberry32 keystream, fixed seed: deterministic links, no visible text.
  let a = 0x1342f10e;
  return Array.from({ length: n }, () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) & 63;
  });
}
class Bits {
  b: number[] = [];
  i = 0;
  put(v: number, n: number) {
    for (let k = n - 1; k >= 0; k--) this.b.push((v >>> k) & 1);
  }
  get(n: number) {
    let v = 0;
    for (let k = 0; k < n; k++) {
      if (this.i >= this.b.length) throw Error("short");
      v = v * 2 + this.b[this.i++];
    }
    return v;
  }
  // 4-bit groups with a continuation bit.
  num(v: number) {
    do {
      const c = v & 15;
      v = Math.floor(v / 16);
      this.put(v ? 16 | c : c, 5);
    } while (v);
  }
  read() {
    let v = 0,
      m = 1,
      c;
    do {
      c = this.get(5);
      v += (c & 15) * m;
      m *= 16;
      if (m > 2 ** 28) throw Error("big");
    } while (c & 16);
    return v;
  }
  text(s: string) {
    const out: [number, number?][] = [];
    for (const ch of clean(s)) {
      let g = glyphs.indexOf(ch);
      if (g < 0) {
        const l = lower(ch);
        if (l !== ch && upper(l) === ch && glyphs.includes(l)) {
          out.push([SHIFT]);
          g = glyphs.indexOf(l);
        }
      }
      out.push(g >= 0 ? [g] : [ESC, ch.codePointAt(0) ?? 63]);
    }
    this.num(out.length);
    for (const [g, cp] of out) {
      this.put(g, 6);
      if (cp !== undefined) this.num(cp);
    }
  }
  str() {
    let s = "",
      up = false;
    for (let n = this.read(); n > 0; n--) {
      const g = this.get(6);
      if (g === SHIFT) {
        up = true;
        continue;
      }
      if (g === ESC) {
        s += String.fromCodePoint(Math.min(this.read(), 0x10ffff));
        continue;
      }
      const c = glyphs[g] ?? "";
      s += up ? upper(c) : c;
      up = false;
    }
    return s;
  }
  pack() {
    while (this.b.length % 6) this.b.push(0);
    const key = stream(this.b.length / 6);
    let out = "";
    for (let k = 0; k < this.b.length; k += 6) {
      let v = 0;
      for (let j = 0; j < 6; j++) v = v * 2 + this.b[k + j];
      out += B64[v ^ key[k / 6]];
    }
    return out;
  }
  static unpack(s: string) {
    const r = new Bits(),
      key = stream(s.length);
    [...s].forEach((c, k) => {
      const v = B64.indexOf(c);
      if (v < 0) throw Error("char");
      r.put(v ^ key[k], 6);
    });
    return r;
  }
}
const value = (k: (typeof keys)[number], v: unknown, i: number) =>
  enums[k]
    ? enums[k].indexOf(String(v))
    : Math.round(Number(v) * (scaled(i) ? 100 : 1));
export function compact(s: Record<string, string | number>, gift = true) {
  const w = new Bits(),
    set = keys
      .map((k, i) => [k, i, s[k]] as const)
      .filter(([k, i, v]) => v !== undefined && v !== defaults[i] && value(k, v, i) >= 0);
  const note =
    s.note === greeting(+s.occasion, String(s.lang))
      ? 0
      : s.note === ""
        ? 1
        : 2;
  const draft = !gift && !!(s.name || s.note);
  if (!set.length && !s.name && !note && !draft) return "";
  w.put(+draft, 1);
  w.num(set.length);
  for (const [k, i, v] of set) {
    w.put(i, 5);
    w.num(value(k, v, i));
  }
  w.text(String(s.name || ""));
  w.put(note, 2);
  if (note === 2) w.text(String(s.note));
  return "#1" + w.pack();
}
function unpack(raw: string) {
  const r = Bits.unpack(raw.slice(0, 600)),
    p = new URLSearchParams();
  if (r.get(1)) p.set("draft", "1");
  p.set("seal", "1");
  for (let n = r.read(); n > 0; n--) {
    const i = r.get(5),
      v = r.read(),
      k = keys[i];
    if (!k) continue;
    p.set(k, enums[k] ? (enums[k][v] ?? "") : String(v / (scaled(i) ? 100 : 1)));
  }
  p.set("name", r.str());
  const mode = r.get(2);
  p.set(
    "note",
    mode === 2
      ? r.str()
      : mode === 1
        ? ""
        : greeting(Number(p.get("occasion")), p.get("lang") || "tr"),
  );
  return p;
}
export function params(hash: string) {
  let raw = hash.slice(1, 4001);
  if (/^1[A-Za-z0-9_-]*$/.test(raw)) {
    try {
      return unpack(raw.slice(1));
    } catch {
      return new URLSearchParams();
    }
  }
  // Legacy formats, still decoded for links that were already sent.
  const first = raw.split(".")[0];
  if (Object.hasOwn(aliases, first))
    raw = "~" + aliases[first] + raw.slice(first.length);
  if (!/^[~_]/.test(raw)) return new URLSearchParams(raw);
  const p = new URLSearchParams();
  if (raw[0] === "_") p.set("draft", "1");
  const [tokens, name, note] = raw.slice(1).split(".");
  for (const [, a, b] of tokens.matchAll(/([A-O])([0-9a-z]{1,3})/g)) {
    const i = a.charCodeAt(0) - 65,
      k = keys[i],
      n = parseInt(b, 36);
    p.set(
      k,
      enums[k] ? (enums[k][n] ?? "") : String(n / (scaled(i) ? 100 : 1)),
    );
  }
  try {
    p.set("name", decodeURIComponent(name || ""));
    p.set(
      "note",
      note === "!"
        ? ""
        : note
          ? decodeURIComponent(note)
          : greeting(Number(p.get("occasion")), p.get("lang") || "tr"),
    );
  } catch {}
  return p;
}
