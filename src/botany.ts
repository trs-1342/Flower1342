export const list = [
  ["lotus", "Lotus Çiçeği", "Lotus", "Nelumbo nucifera", "#ed91ab"],
  ["rose", "Gül", "Rose", "Rosa", "#d94c74"],
  ["iris", "Süsen", "Iris", "Iris germanica", "#9c83ed"],
  ["tulip", "Lale", "Tulip", "Tulipa", "#ff8465"],
  [
    "fritillary",
    "Ters Lale",
    "Crown Imperial",
    "Fritillaria imperialis",
    "#ff9a45",
  ],
  ["hydrangea", "Ortanca", "Hydrangea", "Hydrangea macrophylla", "#91adff"],
  ["lavender", "Lavanta", "Lavender", "Lavandula angustifolia", "#b390eb"],
  ["sunflower", "Ayçiçeği", "Sunflower", "Helianthus annuus", "#ffbc39"],
  [
    "spider",
    "Kırmızı Örümcek Zambağı",
    "Red Spider Lily",
    "Lycoris radiata",
    "#fb5261",
  ],
  ["lily", "Zambak (Lilyum)", "Lily", "Lilium", "#ffd5b7"],
  ["black-rose", "Siyah Gül", "Black Rose", "Rosa · Nocturne", "#51334e"],
  ["dahlia", "Yıldız Çiçeği", "Dahlia", "Dahlia pinnata", "#ff9862"],
  ["violet", "Menekşe", "Violet", "Viola odorata", "#9873e6"],
  ["daisy", "Papatya", "Daisy", "Leucanthemum vulgare", "#fff1d8"],
  ["orchid", "Orkide", "Orchid", "Phalaenopsis", "#d98acb"],
  ["mixed", "Kır Buketi", "Mixed Bouquet", "Florilegium", "#ebafbc"],
];
export type V = [number, number, number];
export type Mesh = { p: V[]; bud: V[]; c: V[]; f: number[]; w: number[] };
const { sin, cos, pow, PI } = Math,
  tau = 2 * PI;
export function grow(id: string, quality: number, length = 1): Mesh {
  const m: Mesh = { bud: [], p: [], c: [], f: [], w: [] };
  function plant(key: string, ox = 0, oy = 0, oz = 0, scale = 1) {
    const hex = list.find((x) => x[0] === key)![4],
      green = "#79a582",
      gold = "#ffce68";
    const tiny = scale < 1 || ["lavender", "hydrangea"].includes(key);
    const N = Math.round((tiny ? 6 : 14) * quality),
      W = Math.max(4, 2 * Math.round((tiny ? 2 : 6) * quality));
    const begin = m.p.length,
      foliage = new Map<number, V>();
    let serial = 0;
    function patch(
      color: string,
      fn: (t: number, u: number) => V,
      n = N,
      w = W,
    ) {
      const base = m.p.length,
        rgb = [1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16) / 255),
        seed = serial++;
      for (let i = 0; i <= n; i++)
        for (let j = 0; j <= w; j++) {
          const t = i / n,
            u = (j * 2) / w - 1,
            q = fn(t, u);
          m.p.push([q[0] * scale + ox, q[1] * scale + oy, q[2] * scale + oz]);
          const h = 0.26 * t * t + 0.14 * pow(Math.abs(u), 6),
            b =
              0.61 +
              0.46 * t +
              0.068 * cos(u * 19 + t * 2) +
              0.075 * sin(seed * 3.6);
          m.c.push(rgb.map((v) => Math.min(1, v * b + h * (1 - v))) as V);
          const k = base + i * (w + 1) + j;
          if (i) m.w.push(k - w - 1, k);
          if (i && j) m.f.push(k - w - 2, k - 1, k, k - w - 2, k, k - w - 1);
        }
    }
    function blade(
      o: V,
      a: number,
      r: number,
      y: number,
      width: number,
      arch: number,
      col = hex,
      bulge = 0,
      round = 0.72,
      twist = 0.13,
    ) {
      patch(col, (t, u) => {
        const s = sin(PI * t),
          v = width * pow(Math.max(0.0001, s), round) * u,
          rad = r * t + bulge * s - 0.22 * v * u,
          aa = a + twist * t;
        return [
          o[0] + rad * cos(aa) - v * sin(aa),
          o[1] + y * t + arch * s + v * u * 0.32 + 0.05 * v * sin(t * 15 + a),
          o[2] + rad * sin(aa) + v * cos(aa),
        ];
      });
    }
    const top: V = [0, 0.36, 0];
    function stalk(end: V) {
      const at = (t: number): V => [
        (end[0] + ox / scale) * t - ox / scale + 0.15 * sin(t * PI),
        ((-1.65 - oy) / scale) * (1 - t) + end[1] * t,
        (end[2] + oz / scale) * t - oz / scale,
      ];
      patch(
        green,
        (t, u) => {
          const p = at(t);
          return [p[0] + 0.018 * cos(u * PI), p[1], p[2] + 0.018 * sin(u * PI)];
        },
        18,
        6,
      );
      for (const [t, a, b] of [
        [0.22, 3.4, 1],
        [0.47, 0.16, 1],
        [0.34, 1.2, (length - 1) * 3],
        [0.6, 3.75, (length - 1.23) * 3],
        [0.13, -0.42, (length - 1.48) * 3],
      ]) {
        if (b <= 0) continue;
        const k = Math.min(1, b),
          o = at(t),
          start = m.p.length;
        blade(o, a, 0.67 * k, 0.44 * k, 0.15 * k, 0.12 * k, green);
        for (let j = start; j < m.p.length; j++)
          foliage.set(j, [
            o[0] * scale + ox,
            o[1] * scale + oy,
            o[2] * scale + oz,
          ]);
      }
    }
    function ring(
      o: V,
      num: number,
      r: number,
      y: number,
      w: number,
      arch: number,
      col = hex,
      phase = 0,
      bulge = 0,
      round = 0.72,
      twist = 0.13,
    ) {
      for (let j = 0; j < num; j++) {
        const a = (tau * j) / num + phase;
        blade(
          o,
          a,
          r * (1 + 0.055 * sin(j * 4.3)),
          y + 0.034 * sin(j * 7),
          w,
          arch,
          col,
          bulge,
          round,
          twist,
        );
      }
    }
    function bead(o: V, r: number, col: string) {
      patch(
        col,
        (t, u) => [
          o[0] + r * sin(PI * t) * cos(u * PI),
          o[1] - r * cos(t * PI),
          o[2] + r * sin(PI * t) * sin(u * PI),
        ],
        3,
        5,
      );
    }
    if (key !== "lavender") stalk(top);
    const head = m.p.length;
    switch (key) {
      case "lotus":
        for (let l = 0; l < 4; l++)
          ring(
            top,
            9 - l,
            1.23 - l * 0.29,
            0.25 + l * 0.29,
            0.31 - l * 0.029,
            -0.12,
            l % 2 ? "#ffa5c0" : "#e8769b",
            l * 0.52,
            0.12,
          );
        bead([0, 0.58, 0], 0.15, gold);
        break;
      case "dahlia":
        for (let l = 0; l < 7; l++)
          ring(
            [0, 0.39 + l * 0.05, 0],
            19 - l * 2,
            1.09 - l * 0.159,
            -0.14 + l * 0.096,
            0.139 - l * 0.009,
            0.15,
            l < 3 ? "#ec795e" : l < 5 ? "#ffa855" : "#ffd98e",
            l * 0.42,
            0.08,
            0.77,
            0.25,
          );
        break;
      case "black-rose":
        for (let l = 0; l < 6; l++)
          ring(
            [0, 0.34 + l * 0.028, 0],
            8 - l,
            0.97 - l * 0.18,
            0.36 + l * 0.095,
            0.46 - l * 0.071,
            0.26,
            l % 2 ? "#130e17" : "#261927",
            l * 0.77,
            0.15,
            0.34,
            0.9,
          );
        break;
      case "rose":
        for (let l = 0; l < 5; l++)
          ring(
            top,
            8 - l,
            0.99 - l * 0.206,
            0.39 + l * 0.12,
            0.45 - l * 0.075,
            0.24,
            hex,
            l * 0.62,
            0.12,
            0.38,
            0.72,
          );
        break;
      case "iris":
        ring(top, 3, 1, -0.37, 0.37, 0.44);
        ring(top, 3, 0.26, 1.15, 0.28, 0.05, "#c1b1fc", 1, 0.33, 0.44);
        ring(top, 3, 0.65, 0.12, 0.053, 0.28, gold);
        break;
      case "tulip":
        ring(top, 3, 0.48, 1.15, 0.44, 0, hex, 0, 0.27, 0.38);
        ring(top, 3, 0.32, 1.24, 0.39, 0, "#ffb097", 1, 0.24, 0.4);
        break;
      case "fritillary":
        ring(top, 11, 0.54, 0.85, 0.082, 0.13, green);
        for (let j = 0; j < 6; j++) {
          const a = (j * tau) / 6,
            o: V = [0.48 * cos(a), 0.32, 0.48 * sin(a)];
          blade(top, a, 0.48, -0.04, 0.03, 0.17, green, 0, 0.72, 0);
          ring(o, 6, 0.26, -0.62, 0.14, 0.05, hex, a, 0.07, 0.45);
        }
        break;
      case "hydrangea":
        for (let j = 0; j < 43; j++) {
          const a = j * 2.4,
            v = 1 - j / 31,
            r = 0.78 * Math.sqrt(1 - v * v),
            o: V = [r * cos(a), 0.63 + 0.67 * v, r * sin(a)];
          ring(o, 4, 0.23, 0.12, 0.12, 0, j % 3 ? hex : "#c7a2ed", a);
          bead(o, 0.04, "#fff2ca");
        }
        break;
      case "lavender":
        for (let j = -1; j <= 1; j++) {
          const x = j * 0.43,
            y = 1.48 - 0.42 * Math.abs(j);
          stalk([x, y, 0]);
          for (let k = 0; k < 9; k++)
            ring(
              [x, y - k * 0.14, 0],
              5,
              0.1 + 0.01 * k,
              0.16,
              0.07,
              0,
              hex,
              k,
            );
        }
        break;
      case "sunflower": {
        const start = m.p.length;
        ring(top, 23, 1.14, 0.04, 0.12, -0.09);
        ring(top, 18, 0.95, 0.1, 0.13, -0.04, "#ffdc62", 0.2);
        for (let j = 0; j < 114; j++) {
          const r = 0.39 * Math.sqrt(j / 114);
          bead(
            [r * cos(j * 2.4), 0.46 - r * r * 0.45, r * sin(j * 2.4)],
            0.042,
            j % 4 ? "#854a28" : "#d28a39",
          );
        }
        for (let j = start; j < m.p.length; j++) {
          const p = m.p[j],
            y = p[1] - oy - 0.36 * scale,
            z = p[2] - oz;
          p[1] += y * (cos(0.98) - 1) - z * sin(0.98);
          p[2] += y * sin(0.98) + z * (cos(0.98) - 1);
        }
        break;
      }
      case "violet": {
        // Two upright petals, two wings and a veined landing petal.
        for (const [a, r, w, col] of [
          [-2.07, 0.94, 0.31, "#8354d5"],
          [-1.03, 0.91, 0.32, "#9565eb"],
          [-0.04, 0.79, 0.31, "#ac87fa"],
          [3.18, 0.81, 0.31, "#9c78ec"],
          [1.57, 0.82, 0.42, "#b491fc"],
        ] as const) {
          const first = m.p.length;
          blade(top, a, r, 0.19, w, -0.08, col, 0.03, 0.42, 0.025);
          for (let j = first; j < m.p.length; j++) {
            const t = Math.floor((j - first) / (W + 1)) / N,
              u = ((j - first) % (W + 1)) / W;
            const throat = Math.max(0, 1 - t * 2.45),
              vein =
                (a > 0 || a === -0.04) &&
                t < 0.58 &&
                Math.cos((u - 0.5) * 25) > 0.8
                  ? 0.57
                  : 1;
            m.c[j] = m.c[j].map(
              (v) => (v * (1 - throat) + 0.98 * throat) * vein,
            ) as V;
          }
        }
        bead([0, 0.42, 0], 0.072, gold);
        break;
      }
      case "orchid": {
        // Three sepals, two broad lateral petals and a distinct labellum.
        for (const a of [-PI / 2, PI / 6, 5 * PI / 6])
          blade(top, a, 0.91, 0.08, 0.23, 0.08, "#e7a5db", 0.04, 0.48, 0);
        for (const a of [-0.28, PI + 0.28])
          blade(top, a, 0.98, 0.14, 0.43, 0.12, "#d98acb", 0.08, 0.36, 0);
        blade(top, PI / 2, 0.53, 0.32, 0.22, 0.12, "#a72c83", 0.04, 0.48, 0);
        for (const a of [0.85, 2.29])
          blade([0, 0.46, 0.13], a, 0.27, 0.24, 0.09, 0.06, "#f4c4e9");
        bead([0, 0.57, 0.13], 0.09, "#fff1b8");
        break;
      }
      case "daisy":
        ring(top, 21, 1.02, -0.08, 0.087, 0.1, "#fff9ec", 0, 0.03, 0.39, 0.04);
        for (let j = 0; j < 90; j++) {
          const r = 0.235 * Math.sqrt(j / 90);
          bead(
            [
              r * cos(j * 2.4),
              0.44 + 0.1 * (1 - (r / 0.24) ** 2),
              r * sin(j * 2.4),
            ],
            0.032,
            j % 3 ? "#ffd343" : "#f5a629",
          );
        }
        break;
      case "spider":
        ring(top, 16, 0.78, 0.09, 0.061, 0.48, hex, 0, 0.25);
        ring(top, 27, 1.22, 0.75, 0.012, -0.31, "#ff697c");
        break;
      case "lily":
        ring(top, 6, 1.18, 0.24, 0.28, 0.52);
        for (let j = 0; j < 6; j++) {
          blade(top, j, 0.29, 0.88, 0.018, 0, gold, 0, 0.72, 0);
          bead([0.29 * cos(j), 1.24, 0.29 * sin(j)], 0.053, "#cf7a38");
        }
        break;
    }
    if (key === "violet" || key === "daisy" || key === "orchid") {
      const a = key === "orchid" ? 1.35 : key === "violet" ? 1.18 : 0.79;
      for (let j = head; j < m.p.length; j++) {
        const p = m.p[j],
          y = p[1] - 0.36,
          z = p[2];
        p[1] = 0.36 + y * cos(a) - z * sin(a);
        p[2] = y * sin(a) + z * cos(a);
      }
    }
    const pivot = 0.36 * scale + oy,
      ext = (length - 1) * 1.7;
    for (let j = begin; j < m.p.length; j++) {
      const p = m.p[j],
        leaf = foliage.get(j),
        isHead = j >= head && (key !== "lavender" || p[1] > pivot);
      const o = leaf ?? [ox, pivot, oz],
        r = Math.hypot(p[0] - o[0], p[2] - o[2]);
      const shift =
        ext *
        ((isHead
          ? 1
          : Math.max(
              0,
              Math.min(1, ((leaf?.[1] ?? p[1]) + 1.65) / (pivot + 1.65)),
            )) -
          0.5);
      m.bud.push(
        leaf || isHead
          ? [
              o[0] + (p[0] - o[0]) * 0.12,
              o[1] + 0.47 * r + 0.32 * (p[1] - o[1]) + shift,
              o[2] + (p[2] - o[2]) * 0.12,
            ]
          : [p[0], p[1] + shift, p[2]],
      );
      p[1] += shift;
    }
  }
  if (id === "mixed")
    ["rose", "hydrangea", "lavender", "sunflower", "spider", "lily"].forEach(
      (k, i) =>
        plant(
          k,
          0.75 * cos(i * 2.4),
          0.23 + 0.55 * sin(i * 1.5),
          0.68 * sin(i * 2.4),
          0.5,
        ),
    );
  else plant(id);
  return m;
}
