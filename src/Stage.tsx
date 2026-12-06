import { useEffect, useRef } from "react";
import * as T from "three";
import { grow, type Mesh } from "./botany";
export type View = {
  flower: string;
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
    const dist = () => {
      const [a, b] = Array.from(fingers.values());
      return b ? Math.hypot(a[0] - b[0], a[1] - b[1]) : 0;
    };
    canvas.onpointerdown = (e) => {
      canvas.setPointerCapture(e.pointerId);
      fingers.set(e.pointerId, [e.clientX, e.clientY]);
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
      dirty = true;
    };
    const ro = new ResizeObserver(() => {
      w = Math.max(1, el.clientWidth);
      h = Math.max(1, el.clientHeight);
      if (gl) {
        gl.setPixelRatio(dpr);
        gl.setSize(w, h, false);
      } else {
        canvas.width = w * dpr;
        canvas.height = h * dpr;
        ctx?.setTransform(dpr, 0, 0, dpr, 0, 0);
      }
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
    function build(s: View) {
      clear();
      m = grow(
        s.flower,
        (gl ? 1 : 0.58) * s.detail * (s.style === "crystal" ? 0.6 : 1),
      );
      if (oldflower !== s.flower) {
        rotate.current();
        oldflower = s.flower;
      }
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
            new T.MeshPhongMaterial({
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
        k = s.flower + s.style + s.detail;
      if (key !== k) {
        build(s);
        key = k;
      }
      const unit = Math.min(w / 2.91, h / 3.65) * s.zoom;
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
          q = m.p.map((p) => {
            v.set(...p).applyMatrix4(mat);
            return [w / 2 + unit * v.x, h / 2 - unit * v.y, v.z];
          });
        const col = (i: number, b = 1) =>
          "rgb(" + m.c[i].map((x) => Math.round(x * b * 255)).join(",") + ")";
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
      if (!fingers.size && s.speed) {
        az += s.speed * 0.16 * dt;
        dirty = true;
      }
      if (dirty || now !== prev) {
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
      ro.disconnect();
      clear();
      gl?.dispose();
      canvas.remove();
    };
  }, []);
  return <div ref={host} className="stage" role="img" aria-label={label} />;
}
