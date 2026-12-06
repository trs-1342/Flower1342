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
// Versioned, sparse codec. Keep field order and defaults stable for existing gifts.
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
];
const aliases: Record<string, string> = {
  birthday: "C6N1",
  anniversary: "C7N2",
  love: "C8N3",
  thanks: "C5N4",
};
const encode = (s: string) =>
  encodeURIComponent(
    new TextDecoder().decode(new TextEncoder().encode(s)),
  ).replace(/\./g, "%2E");
export function compact(s: Record<string, string | number>, gift = true) {
  const tokens = keys
    .map((k, i) => {
      const v = s[k];
      if (v === defaults[i]) return "";
      const n = enums[k]
        ? enums[k].indexOf(String(v))
        : Math.round(Number(v) * (i >= 5 && i <= 10 ? 100 : 1));
      return String.fromCharCode(65 + i) + n.toString(36);
    })
    .join("");
  const note =
    s.note === greeting(+s.occasion, String(s.lang))
      ? ""
      : s.note === "" && s.occasion
        ? "!"
        : encode(String(s.note)).replace(/!/g, "%21");
  const alias = Object.keys(aliases).find((k) => aliases[k] === tokens);
  if (alias && gift && !note)
    return "#" + alias + (s.name ? "." + encode(String(s.name)) : "");
  const data = [tokens, encode(String(s.name)), note]
    .join(".")
    .replace(/\.+$/, "");
  return data ? "#" + (!gift && (s.name || s.note) ? "_" : "~") + data : "";
}
export function params(hash: string) {
  let raw = hash.slice(1, 4001);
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
      enums[k]
        ? (enums[k][n] ?? "")
        : String(n / (i >= 5 && i <= 10 ? 100 : 1)),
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
