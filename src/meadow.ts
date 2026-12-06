import type { Mesh, V } from "./botany";
// Rooted ribbons arranged in a shallow elliptical patch, with tapered tips.
export function meadow(m: Mesh, root: number) {
  for (let j = 0; j < 165; j++) {
    const a = j * 2.39996,
      r = Math.sqrt((j + 0.5) / 165),
      x = 1.14 * r * Math.cos(a),
      z = 0.36 * r * Math.sin(a),
      h = 0.14 + 0.29 * (0.5 + 0.5 * Math.cos(j * 9.7)),
      lean = 0.14 * Math.sin(j * 31) + 0.09 * x;
    for (let i = 0; i <= 4; i++)
      for (const side of [-1, 1]) {
        const t = i / 4,
          p: V = [
            x + lean * t * t + side * 0.014 * (1 - t),
            root + h * t,
            z + 0.04 * t * t * Math.sin(j),
          ];
        m.p.push(p);
        m.bud.push([x, root, z]);
        m.c.push([0.15 + 0.37 * t, 0.27 + 0.42 * t, 0.18 + 0.18 * t]);
        const k = m.p.length - 1;
        if (i) m.w.push(k - 2, k);
        if (i && side === 1) m.f.push(k - 3, k - 2, k, k - 3, k, k - 1);
      }
  }
}
export class Breeze {
  angle = 0;
  velocity = 0;
  time = 0;
  step(dt: number, strength: number) {
    this.time += dt;
    const t = this.time,
      load =
        strength *
        (0.16 + 0.14 * Math.sin(1.55 * t) + 0.085 * Math.sin(2.8 * t + 0.7));
    // Damped spring with fixed maximum substep for slow devices.
    while (dt > 0) {
      const h = Math.min(dt, 0.016);
      this.velocity += (20 * (load - this.angle) - 5 * this.velocity) * h;
      this.angle += this.velocity * h;
      dt -= h;
    }
    if (!strength && Math.abs(this.angle) + Math.abs(this.velocity) < 0.001)
      this.angle = this.velocity = 0;
  }
}
