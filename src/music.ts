// Render a seamless original music-box loop as PCM for native media playback.
export function melody() {
  const rate = 16000,
    len = rate * 24,
    out = new Float32Array(len);
  function note(at: number, midi: number, vol: number) {
    const f = 440 * 2 ** ((midi - 69) / 12),
      start = Math.round(at * rate);
    for (let i = 0; i < rate * 3; i++) {
      const t = i / rate,
        a = 2 * Math.PI * f * t;
      out[(start + i) % len] +=
        vol *
        Math.min(1, t * 65) *
        Math.exp(-2 * t) *
        (Math.sin(a) + 0.26 * Math.sin(2.003 * a) + 0.09 * Math.sin(3.99 * a));
    }
  }
  [
    [53, 60, 69, 72, 76, 72],
    [48, 55, 64, 71, 74, 67],
    [50, 57, 65, 69, 72, 76],
    [46, 53, 62, 69, 65, 60],
    [53, 60, 67, 72, 79, 76],
    [52, 59, 67, 71, 74, 72],
    [46, 53, 62, 65, 72, 69],
    [48, 55, 64, 69, 67, 60],
  ].forEach((bar, k) =>
    bar.forEach((n, j) =>
      note(
        3 * k + [0, 0.35, 0.79, 1.22, 1.91, 2.44][j],
        n,
        j < 2 ? 0.18 : 0.34,
      ),
    ),
  );
  const buf = new ArrayBuffer(44 + len * 2),
    v = new DataView(buf),
    word = (p: number, s: string) =>
      [...s].forEach((ch, i) => v.setUint8(p + i, ch.charCodeAt(0))),
    l = (p: number, n: number) => v.setUint32(p, n, true),
    h = (p: number, n: number) => v.setUint16(p, n, true);
  word(0, "RIFF");
  l(4, 36 + len * 2);
  word(8, "WAVEfmt ");
  l(16, 16);
  h(20, 1);
  h(22, 1);
  l(24, rate);
  l(28, 2 * rate);
  h(32, 2);
  h(34, 16);
  word(36, "data");
  l(40, len * 2);
  out.forEach((x, i) => v.setInt16(44 + 2 * i, x * 30000, true));
  return URL.createObjectURL(new Blob([buf], { type: "audio/wav" }));
}
