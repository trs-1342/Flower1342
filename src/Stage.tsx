import { meadow, Breeze } from "./meadow";
import { finish, finishes } from "./finish";
import { classic } from "./edition";
import { modes } from "./flowers";
import { useEffect, useRef } from "react";
import * as T from "three";
import { grow, type Mesh } from "./botany";
export type View = {
  flower: string;
  wind: number;
  grass: number;
  pixels: number;
  motion: number;
  view: number;
  length: number;
  replay: number;
  focus: boolean;
  style: string;
  detail: number;
  light: number;
  speed: number;
  zoom: number;
};
export const limit = (z: number) => Math.min(2.65, Math.max(0.58, z));
export function Stage({
  v,
  onZoom,
  label,
  save,
  rotate,
}: {
  v: View;
  onZoom: (z: number) => void;
  label: string;
  save: React.MutableRefObject<() => void>;
  rotate: React.MutableRefObject<() => void>;
}) {
  const host = useRef<HTMLDivElement>(null),
    state = useRef(v),
    zoom = useRef(onZoom);
  state.current = v;
  zoom.current = onZoom;
  useEffect(() => {
    const el = host.current!;
    let canvas = document.createElement("canvas"),
      gl: T.WebGLRenderer | undefined;
    try {
      if (canvas.getContext("webgl2", { alpha: true, antialias: true }))
        gl = new T.WebGLRenderer({ canvas, alpha: true, antialias: true });
    } catch {}
    if (!gl) canvas = document.createElement("canvas");
    const ctx = gl ? null : canvas.getContext("2d");
    el.append(canvas);
    canvas.dataset.renderer = gl ? "webgl" : "canvas";
    const scene = new T.Scene(),
      camera = new T.OrthographicCamera(-2, 2, 2, -2, 0.1, 30),
      group = new T.Group();
    camera.position.z = 8;
    scene.add(group, new T.HemisphereLight(0xfff4f8, 0xc6b1d3, 1.7));
    for (const [x, y, z, b] of [
      [3, 4, 3, 1.75],
      [-3, 1, -2, 2.7],
    ]) {
      const l = new T.DirectionalLight(0xfff5ee, b);
      l.position.set(x, y, z);
      scene.add(l);
    }
    let w = 1,
      h = 1,
      dpr = Math.min(devicePixelRatio, 1.8),
      az = 0.18,
      tilt = 0.33,
      key = "",
      m: Mesh,
      dirty = true,
      last = 0,
      frame = 0,
      prev = "",
      oldflower = "",
      lost = false;
    const fingers = new Map<number, number[]>();
    const TAU = Math.PI * 2;
    // Camera presets: [azimuth or null to keep, tilt]. 5 is a slow orbit.
    const views: [number | null, number][] = [
      [null, 0.33],
      [0, 0.06],
      [null, 1.28],
      [Math.PI / 2, 0.12],
      [null, -0.78],
      [null, 0.33],
    ];
    let aim: [number | null, number] | null = null,
      seen = -1,
      orbit = 0;
    function look(i: number) {
      const [a, b] = views[i] ?? views[0];
      // Turn the short way round to the requested side.
      aim = [
        a === null ? null : az + ((((a - az) % TAU) + TAU * 1.5) % TAU) - TAU / 2,
        b,
      ];
      dirty = true;
    }
    const dist = () => {
      const [a, b] = Array.from(fingers.values());
      return b ? Math.hypot(a[0] - b[0], a[1] - b[1]) : 0;
    };
    canvas.onpointerdown = (e) => {
      canvas.setPointerCapture(e.pointerId);
      fingers.set(e.pointerId, [e.clientX, e.clientY]);
      aim = null;
    };
    canvas.onpointermove = (e) => {
      const p = fingers.get(e.pointerId);
      if (!p) return;
      const gap = dist();
      fingers.set(e.pointerId, [e.clientX, e.clientY]);
      if (gap > 2) {
        setZoom((state.current.zoom * dist()) / gap);
      } else {
        az += (e.clientX - p[0]) * 0.012;
        tilt = Math.max(
          -1.45,
          Math.min(1.5, tilt + (e.clientY - p[1]) * 0.009),
        );
      }
      dirty = true;
    };
    function setZoom(z: number) {
      state.current = { ...state.current, zoom: limit(z) };
      zoom.current(limit(z));
    }
    canvas.onlostpointercapture =
      canvas.onpointerup =
      canvas.onpointercancel =
        (e) => {
          fingers.delete(e.pointerId);
        };
    canvas.onwheel = (e) => {
      e.preventDefault();
      setZoom(state.current.zoom * Math.exp(-e.deltaY * 0.0015));
    };
    rotate.current = () => {
      az = 0.18;
      tilt = 0.33;
      aim = null;
      dirty = true;
    };
    // Keyboard: arrows turn and tilt, + and - zoom (desktop, TV, remotes).
    const keys = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement;
      if (/INPUT|SELECT|TEXTAREA/.test(el.tagName) || e.metaKey || e.ctrlKey)
        return;
      const step = e.shiftKey ? 0.35 : 0.12;
      if (e.key === "ArrowLeft") az -= step;
      else if (e.key === "ArrowRight") az += step;
      else if (e.key === "ArrowUp") tilt = Math.min(1.5, tilt + step);
      else if (e.key === "ArrowDown") tilt = Math.max(-1.45, tilt - step);
      else if (e.key === "+" || e.key === "=")
        return setZoom(state.current.zoom * 1.12);
      else if (e.key === "-") return setZoom(state.current.zoom / 1.12);
      else return;
      e.preventDefault();
      aim = null;
      dirty = true;
    };
    window.addEventListener("keydown", keys);
    const breeze = new Breeze();
    let grassStart = Infinity,
      buffer = "";
    function size(s: View) {
      const px = s.style === "pixel",
        scale = px
          ? [48, 80, 128, 240, 480, 2048][s.pixels - 1] / Math.max(w, h)
          : dpr;
      const cw = Math.max(1, Math.round(w * scale)),
        ch = Math.max(1, Math.round(h * scale)),
        id = cw + ":" + ch;
      canvas.style.imageRendering = px ? "pixelated" : "auto";
      if (id !== buffer) {
        if (gl) {
          gl.setPixelRatio(1);
          gl.setSize(cw, ch, false);
        } else {
          canvas.width = cw;
          canvas.height = ch;
        }
        buffer = id;
      }
      ctx?.setTransform(cw / w, 0, 0, ch / h, 0, 0);
    }
    const ro = new ResizeObserver(() => {
      w = Math.max(1, el.clientWidth);
      h = Math.max(1, el.clientHeight);
      dirty = true;
    });
    ro.observe(el);
    function clear() {
      for (const o of [...group.children] as T.Mesh[]) {
        o.geometry.dispose();
        (o.material as T.Material).dispose();
        group.remove(o);
      }
    }
    let start = 0,
      run = "",
      animating = false,
      was = false,
      extension = 0,
      positions = new Float32Array(0);
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    function build(s: View) {
      clear();
      m = grow(
        s.flower,
        (gl ? 1 : 0.58) * s.detail * (s.style === "crystal" ? 0.6 : 1),
        1 + extension / 1.7,
      );
      if (oldflower !== s.flower) {
        rotate.current();
        oldflower = s.flower;
      }
      const old =
        classic &&
        s.style === "thread" &&
        extension === 0 &&
        modes.find((x) => x.id === s.flower);
      if (old) {
        const b = old.plant(Math.round(240 * s.detail)),
          all = [...b.points, ...b.lines];
        m = {
          p: all.map((x) => x.p),
          c: all.map(
            (x) =>
              [1, 3, 5].map((i) => parseInt(x.c.slice(i, i + 2), 16) / 255) as [
                number,
                number,
                number,
              ],
          ),
          bud: all.map(({ p: [x, y, z] }) => [
            x * 0.13,
            y > 0.35 ? 0.35 + 0.45 * Math.hypot(x, z) + 0.32 * (y - 0.35) : y,
            z * 0.13,
          ]),
          f: [],
          w: b.lines.map((_, i) => b.points.length + i),
        };
      }
      grassStart = m.p.length;
      if (s.grass) meadow(m, -1.65 - extension / 2);
      positions = new Float32Array(m.p.flat());
      if (!gl) return;
      const g = new T.BufferGeometry();
      g.setAttribute("position", new T.Float32BufferAttribute(m.p.flat(), 3));
      g.setAttribute(
        "color",
        new T.Float32BufferAttribute(
          m.c.flatMap((rgb) =>
            new T.Color().setRGB(...rgb, T.SRGBColorSpace).toArray(),
          ),
          3,
        ),
      );
      if (s.style === "thread") {
        const p = g.clone();
        g.setIndex(m.w);
        group.add(
          new T.LineSegments(
            g,
            new T.LineBasicMaterial({
              vertexColors: true,
              transparent: true,
              opacity: 0.43,
              depthWrite: false,
            }),
          ),
          new T.Points(
            p,
            new T.PointsMaterial({
              vertexColors: true,
              size: 1.45,
              sizeAttenuation: false,
              transparent: true,
              opacity: 0.91,
            }),
          ),
        );
      } else {
        g.setIndex(m.f);
        g.computeVertexNormals();
        group.add(
          new T.Mesh(
            g,
            s.style === "normal"
              ? new T.MeshNormalMaterial({ side: T.DoubleSide })
              : ["toon", "pixel"].includes(s.style)
                ? new T.MeshToonMaterial({
                    side: T.DoubleSide,
                    vertexColors: true,
                  })
                : finishes.includes(s.style)
                  ? finish(s.style)
                  : new T.MeshPhongMaterial({
                      vertexColors: true,
                      side: T.DoubleSide,
                      flatShading: s.style === "crystal",
                      shininess: s.style === "crystal" ? 75 : 18,
                      specular: s.style === "crystal" ? 0xc4b5dc : 0x382b30,
                    }),
          ),
        );
      }
    }
    function draw() {
      const s = state.current,
        length =
          s.length +
          (s.focus ? Math.min(0.65, Math.max(0, h / w - 1.3) * 0.6) : 0),
        k = [s.flower, s.style, s.detail, length, s.grass].join("/");
      size(s);
      extension = (length - 1) * 1.7;
      const id = s.flower + s.replay;
      if (id !== run) {
        start = performance.now();
        run = id;
      }
      const t = reduced.matches
          ? 1
          : Math.min(1, (performance.now() - start) / 2450),
        ease = (x: number) => {
          x = Math.max(0, Math.min(1, x));
          return x * x * (3 - 2 * x);
        };
      animating = t < 1;
      if (key !== k) {
        build(s);
        key = k;
      }
      const bend = breeze.angle,
        moving = animating || bend !== 0;
      if (moving || was) {
        const stalk = 0.045 + 0.955 * ease(t / 0.6),
          root = -1.65 - extension / 2;
        for (let j = 0; j < m.p.length; j++) {
          const a = m.bud[j],
            b = m.p[j],
            open =
              s.motion === 2
                ? ease((t - 0.16 - 0.31 * Math.hypot(b[0], b[2])) / 0.43)
                : ease((t - 0.25 - 0.09 * Math.max(0, b[1])) / 0.54);
          for (let i = 0; i < 3; i++) {
            const v = a[i] + (b[i] - a[i]) * (t >= 1 ? 1 : open);
            positions[j * 3 + i] =
              i === 1 ? root + (v - root) * stalk : v * stalk;
          }
          const k = j * 3,
            dy = Math.max(0, positions[k + 1] - root),
            grass = j >= grassStart;
          if (s.motion === 1 && animating) {
            const theta = (1 - ease(t)) * dy * 2.4,
              x = positions[k],
              z = positions[k + 2];
            positions[k] = x * Math.cos(theta) - z * Math.sin(theta);
            positions[k + 2] = x * Math.sin(theta) + z * Math.cos(theta);
          }
          if (bend) {
            const deflection =
              bend * dy * (grass ? dy * 3.4 : dy / (5 + extension));
            positions[k] += deflection * Math.cos(az);
            positions[k + 2] += deflection * Math.sin(az);
            positions[k + 1] -= (deflection * deflection) / (2 * dy + 0.001);
          }
        }
        for (const child of group.children as T.Mesh[]) {
          const attr = child.geometry.getAttribute("position");
          attr.array.set(positions);
          attr.needsUpdate = true;
          child.frustumCulled = false;
        }
      }
      was = moving;
      const unit =
        Math.min(w / (s.focus ? 2.72 : 2.91), h / (3.65 + extension)) * s.zoom;
      canvas.style.filter = "brightness(" + s.light + ")";
      group.rotation.set(tilt, az, 0, "XYZ");
      if (gl) {
        camera.left = -w / (2 * unit);
        camera.right = -camera.left;
        camera.top = h / (2 * unit);
        camera.bottom = -camera.top;
        camera.updateProjectionMatrix();
        gl.render(scene, camera);
      } else if (ctx) {
        ctx.clearRect(0, 0, w, h);
        const mat = new T.Matrix4().makeRotationFromEuler(group.rotation),
          v = new T.Vector3(),
          q = m.p.map((p, j) => {
            v.fromArray(positions, j * 3).applyMatrix4(mat);
            return [w / 2 + unit * v.x, h / 2 - unit * v.y, v.z];
          });
        const col = (i: number, b = 1) =>
          "rgb(" +
          (s.style === "normal"
            ? [
                0.5 + 0.33 * Math.sin(m.p[i][0] * 4),
                0.5 + 0.33 * Math.cos(m.p[i][2] * 5),
                0.95,
              ]
            : s.style === "toon" || s.style === "pixel"
              ? m.c[i].map((x) => Math.round(x * 5) / 5)
              : s.style === "opal"
                ? [0.66 + 0.25 * Math.sin(m.p[i][0] * 6), 0.78, 0.87]
                : s.style === "porcelain"
                  ? Math.sin(m.p[i][1] * 13 + m.p[i][0] * 6) > 0.72
                    ? [0.14, 0.28, 0.6]
                    : [0.96, 0.88, 0.73]
                  : s.style === "nebula"
                    ? i % 51 === 0
                      ? [1, 1, 1]
                      : [0.47, 0.26, 0.71]
                    : m.c[i]
          )
            .map((x) => Math.round(x * b * 255))
            .join(",") +
          ")";
        if (s.style === "thread") {
          ctx.lineWidth = 0.65;
          for (let j = 0; j < m.w.length; j += 2) {
            const i = m.w[j],
              a = q[i],
              b = q[m.w[j + 1]];
            ctx.strokeStyle = col(i, 0.8);
            ctx.beginPath();
            ctx.moveTo(a[0], a[1]);
            ctx.lineTo(b[0], b[1]);
            ctx.stroke();
            ctx.fillStyle = col(i);
            ctx.fillRect(a[0], a[1], 1.4, 1.4);
          }
        } else {
          const order = [];
          for (let j = 0; j < m.f.length; j += 3) order.push(j);
          order.sort((a, b) => q[m.f[a]][2] - q[m.f[b]][2]);
          for (const j of order) {
            const i = m.f[j],
              a = q[i],
              b = q[m.f[j + 1]],
              c = q[m.f[j + 2]];
            ctx.fillStyle = ctx.strokeStyle = col(
              i,
              s.style === "crystal" ? 1 + 0.17 * Math.sin(j) : 1,
            );
            ctx.lineWidth = 0.55;
            ctx.beginPath();
            ctx.moveTo(a[0], a[1]);
            ctx.lineTo(b[0], b[1]);
            ctx.lineTo(c[0], c[1]);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
          }
        }
      }
    }
    canvas.addEventListener("webglcontextlost", (e) => {
      e.preventDefault();
      lost = true;
    });
    canvas.addEventListener("webglcontextrestored", () => {
      lost = false;
      dirty = true;
    });
    function tick(t: number) {
      frame = requestAnimationFrame(tick);
      if (lost || document.hidden || t - last < (gl ? 15 : 75)) return;
      const dt = Math.min(0.08, (t - last) / 1000);
      last = t;
      const s = state.current,
        now = JSON.stringify(s);
      if (s.view !== seen) {
        if (seen >= 0 || s.view) look(s.view);
        seen = s.view;
      }
      if (!fingers.size && s.speed) {
        az += s.speed * 0.16 * dt;
        if (aim && aim[0] !== null) aim[0] += s.speed * 0.16 * dt;
        dirty = true;
      }
      if (!aim && s.view === 5 && !fingers.size) look(5);
      if (aim && !fingers.size) {
        const k = reduced.matches ? 1 : Math.min(1, dt * 3.2);
        if (s.view === 5) {
          orbit += dt;
          aim[1] = 0.42 + 0.55 * Math.sin(orbit * 0.35);
          az += (0.18 + 0.12 * Math.sin(orbit * 0.21)) * dt;
        }
        if (aim[0] !== null) az += (aim[0] - az) * k;
        tilt += (aim[1] - tilt) * k;
        if (
          s.view !== 5 &&
          Math.abs(aim[1] - tilt) < 0.002 &&
          (aim[0] === null || Math.abs(aim[0] - az) < 0.002)
        )
          aim = null;
        dirty = true;
      }
      breeze.step(dt, reduced.matches ? 0 : s.wind);
      if (breeze.angle || was) dirty = true;
      if (animating || dirty || now !== prev) {
        draw();
        dirty = false;
        prev = now;
      }
    }
    frame = requestAnimationFrame(tick);
    save.current = () => {
      draw();
      const c = document.createElement("canvas");
      c.width = canvas.width;
      c.height = canvas.height;
      const a = c.getContext("2d")!;
      a.fillStyle = "#101312";
      a.fillRect(0, 0, c.width, c.height);
      a.filter = canvas.style.filter;
      a.drawImage(canvas, 0, 0);
      const link = document.createElement("a");
      link.download = state.current.flower + ".png";
      link.href = c.toDataURL();
      link.click();
    };
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("keydown", keys);
      ro.disconnect();
      clear();
      gl?.dispose();
      canvas.remove();
    };
  }, []);
  return <div ref={host} className="stage" role="img" aria-label={label} />;
}
