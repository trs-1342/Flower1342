import React, { useState, useRef, useEffect } from "react";
import { createRoot } from "react-dom/client";
import { Stage, limit } from "./Stage";
import { list } from "./botany";
import { melody } from "./music";
import { classic } from "./edition";
import "./style.css";
import { styles, papers, compact, params, occasions, greeting } from "./gifts";
import qrcode from "qrcode-generator";
const shapes = ["ticket", "soft", "square"];
const base = {
  wind: 0,
  grass: 0,
  pixels: 2,
  occasion: 0,
  motion: 0,
  view: 0,
  seal: 1,
  flower: classic ? "rose" : "lotus",
  lang: "tr",
  style: classic ? "thread" : "natural",
  paper: "ink",
  shape: "ticket",
  font: "serif",
  name: "",
  note: "",
  detail: 1,
  light: 1,
  speed: matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 0.65,
  length: 1,
  zoom: 1,
};
type S = typeof base;
const ranges = {
  wind: [0, 1],
  grass: [0, 1],
  pixels: [1, 6],
  occasion: [0, 4],
  motion: [0, 2],
  view: [0, 5],
  seal: [0, 1],
  length: [0.65, 2.1],
  detail: [0.7, 1.4],
  light: [0.5, 1.6],
  speed: [0, 2],
  zoom: [0.58, 2.65],
};
function read(): S {
  const p = params(location.hash),
    s = { ...base };
  const id = location.pathname.split("/")[2];
  if (list.some((f) => f[0] === id)) s.flower = id;
  for (const [key, valid] of Object.entries({
    style: styles,
    lang: ["tr", "en"],
    paper: papers,
    shape: shapes,
    font: ["serif", "sans"],
  })) {
    const x = p.get(key);
    if (x && valid.includes(x)) Object.assign(s, { [key]: x });
  }
  for (const [key, [a, b]] of Object.entries(ranges)) {
    const n = Number(p.get(key));
    if (p.has(key) && Number.isFinite(n))
      Object.assign(s, { [key]: Math.max(a, Math.min(b, n)) });
  }
  s.name = (p.get("name") || "").slice(0, 36);
  s.note = (p.get("note") || "").slice(0, 80);
  // Links made before sealed cards existed open as they always did.
  if (location.hash.length > 1 && !p.has("seal")) s.seal = 0;
  for (const k of [
    "grass",
    "pixels",
    "occasion",
    "motion",
    "view",
    "seal",
  ] as const)
    s[k] = Math.round(s[k]);
  return s;
}
function qr(url: string) {
  try {
    const q = qrcode(0, "M");
    q.addData(url);
    q.make();
    return q.createSvgTag({ cellSize: 4, margin: 2, scalable: true });
  } catch {
    return "";
  }
}
function href(s: S, gift = true) {
  return location.origin + "/f/" + s.flower + "/" + compact(s, gift);
}
const paths = {
  music: "M9 16V6l10-2v10 M9 16c0 4-6 5-6 2s6-4 6-2 M19 14c0 4-6 5-6 2s6-4 6-2",
  share: "M12 15V2m-4 4 4-4 4 4M6 10H4v11h16V10h-2",
  tune: "M3 8h7m4 0h7M3 16h12m4 0h2M10 5v6m6 2v6",
  card: "M2 5h20v14H2z M3 6l9 7 9-7",
  layers: "m2 9 10-6 10 6-10 6z M3 15l9 5 9-5",
  left: "m14 6-6 6 6 6",
  right: "m10 6 6 6-6 6",
  pause: "M9 5v14m6-14v14",
};
function I({ k }: { k: keyof typeof paths }) {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.4"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={paths[k]} />
    </svg>
  );
}
function Mark() {
  return (
    <svg
      width="31"
      height="31"
      viewBox="-18 -18 36 36"
      fill="none"
      stroke="currentColor"
      strokeWidth=".8"
      aria-hidden="true"
    >
      {Array.from({ length: 12 }, (_, i) => (
        <ellipse
          key={i}
          cy="-7"
          rx="4.1"
          ry="9"
          transform={"rotate(" + i * 30 + ")"}
        />
      ))}
    </svg>
  );
}
function App() {
  const [s, S] = useState(read),
    [focus, F] = useState(false),
    [replay, R] = useState(0),
    [received, L] = useState(
      () =>
        !params(location.hash).has("draft") &&
        !!(s.name.trim() || s.note.trim()),
    ),
    [panel, P] = useState(""),
    [opened, O] = useState(false),
    [playing, A] = useState(false),
    [msg, M] = useState(""),
    [json, J] = useState("");
  const audio = useRef<HTMLAudioElement>(null),
    save = useRef(() => {}),
    rotate = useRef(() => {}),
    t = (a: string, b: string) => (s.lang === "tr" ? a : b),
    idx = list.findIndex((f) => f[0] === s.flower),
    f = list[idx],
    title = t(f[1], f[2]),
    num = String(idx + 1).padStart(2, "0"),
    change = (x: Partial<S>) => S((v) => ({ ...v, ...x })),
    choose = (n: number) =>
      change({ flower: list[(n + list.length) % list.length][0], zoom: 1 }),
    toggle = (x: string) => P(panel === x ? "" : x),
    styleNames = [
      t("Işık İpliği", "Filament"),
      t("Botanik", "Botanical"),
      t("Kristal", "Crystal"),
      t("Opal", "Opal"),
      t("Çini", "Porcelain"),
      t("Bulutsu", "Nebula"),
      t("Piksel", "Pixel"),
      t("Çizgi Film", "Toon"),
      t("Prizma", "Prism"),
    ];
  useEffect(() => {
    const esc = (e: KeyboardEvent) => {
      if (e.key === "Escape") F(false);
    };
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, []);
  useEffect(() => {
    document.documentElement.lang = s.lang;
    document.title = title + " · Flower1342";
    const timer = setTimeout(() => {
      if (
        location.pathname !== "/" ||
        JSON.stringify(s) !== JSON.stringify(base)
      )
        history.replaceState(null, "", href(s, received));
    }, 250);
    return () => clearTimeout(timer);
  }, [s]);
  useEffect(() => {
    const back = () => {
        const r = read();
        S(r);
        L(
          !params(location.hash).has("draft") &&
            !!(r.name.trim() || r.note.trim()),
        );
        O(false);
        P("");
      },
      resize = () =>
        document.documentElement.style.setProperty(
          "--height",
          (window.visualViewport?.height ?? innerHeight) + "px",
        );
    window.addEventListener("hashchange", back);
    window.addEventListener("popstate", back);
    window.visualViewport?.addEventListener("resize", resize);
    resize();
    return () => {
      window.removeEventListener("popstate", back);
      window.removeEventListener("hashchange", back);
      window.visualViewport?.removeEventListener("resize", resize);
    };
  }, []);
  useEffect(() => {
    const h = setTimeout(() => M(""), 3500);
    return () => clearTimeout(h);
  }, [msg]);
  const error = () =>
    M(t("Ses başlatılamadı. Tekrar dokun.", "Playback failed. Tap again."));
  function play() {
    const a = audio.current!;
    if (!a.paused) {
      a.pause();
      return;
    }
    try {
      if (!a.src || a.error) a.src = melody();
      a.play().catch(error);
    } catch {
      error();
    }
  }
  async function copy() {
    try {
      await navigator.clipboard.writeText(href(s));
      M(t("Bağlantı kopyalandı", "Link copied"));
    } catch {
      P("share");
      M(t("Bağlantıyı seçip kopyala", "Select and copy the link"));
    }
  }
  async function share() {
    if (!navigator.share) {
      P("share");
      return;
    }
    try {
      await navigator.share({
        title,
        text: s.name || s.note
          ? t("Sana bir çiçek ve bir not var.", "A flower and a note for you.")
          : t("Sana bir çiçek var.", "A flower for you."),
        url: href(s),
      });
    } catch (e) {
      if ((e as Error).name !== "AbortError") P("share");
    }
  }
  const fields = (
    k: "paper" | "shape" | "font",
    label: string,
    values: string[],
    names: string[],
  ) => (
    <label>
      {label}
      <select value={s[k]} onChange={(e) => change({ [k]: e.target.value })}>
        {values.map((v, i) => (
          <option key={v} value={v}>
            {names[i]}
          </option>
        ))}
      </select>
    </label>
  );
  const labels: Record<string, string> = {
    layers: t("Görünüm", "Material"),
    card: t("Kart", "Card"),
    tune: t("Ayarlar", "Settings"),
    flowers: t("Koleksiyon", "Collection"),
    share: t("Bağlantı", "Link"),
  };
  return (
    <main
      className={
        (focus ? "focus " : "") +
        (panel ? "open " : "") +
        (classic ? "classic" : "")
      }
      style={
        {
          "--accent": s.flower === "black-rose" ? "#c49bb6" : f[4],
        } as React.CSSProperties
      }
    >
      <audio
        ref={audio}
        loop
        onPlaying={() => A(true)}
        onPause={() => A(false)}
        onError={() => {
          A(false);
          error();
        }}
      />
      <header>
        <div className="brand">
          <Mark />
          Flower<i>1342</i>
        </div>
        <div className="tools">
          <button
            onClick={() => change({ lang: t("en", "tr") })}
            aria-label={t("Switch to English", "Türkçeye geç")}
          >
            {s.lang.toUpperCase()}
          </button>
          <button
            aria-pressed={playing}
            aria-label={
              playing
                ? t("Müziği durdur", "Pause music")
                : t("Müziği aç", "Play music")
            }
            onClick={play}
          >
            <I k={playing ? "pause" : "music"} />
          </button>
          <button
            className="share"
            aria-label={t("Paylaş", "Share")}
            onClick={() => P("share")}
          >
            <I k="share" />
          </button>
        </div>
      </header>
      <div className="folio">
        <span>
          <b /> {t("CANLI HERBARYUM", "LIVING HERBARIUM")}
        </span>
        <span>
          FIG. {num} / {list.length}
        </span>
      </div>
      <section className="plate">
        <Stage
          v={{ ...s, focus, replay }}
          onZoom={(z) => change({ zoom: z })}
          label={title}
          save={save}
          rotate={rotate}
        />
        <button
          className="isolate"
          aria-label={
            focus ? t("Odaktan çık", "Exit focus") : t("Odaklan", "Focus")
          }
          aria-pressed={focus}
          onClick={() => {
            F(!focus);
            if (!focus) R((r) => r + 1);
          }}
        >
          <svg
            width="20"
            height="20"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.4"
            viewBox="0 0 24 24"
          >
            <path
              d={
                focus
                  ? "M3 9h6V3m6 0v6h6M3 15h6v6m6 0v-6h6"
                  : "M3 9V3h6m6 0h6v6M3 15v6h6m6 0h6v-6"
              }
            />
          </svg>
        </button>
        <div className="marks" />
        <span className="signature">{styleNames[styles.indexOf(s.style)]}</span>
        <span className="scale">{s.zoom.toFixed(1)}×</span>
      </section>
      <div className="desk">
        <div className="navigator">
          <button
            aria-label={t("Önceki çiçek", "Previous flower")}
            onClick={() => choose(idx - 1)}
          >
            <I k="left" />
          </button>
          <button
            className="name"
            onClick={() => toggle("flowers")}
            aria-expanded={panel === "flowers"}
          >
            <strong>{title}</strong>
            <em>{f[3]}</em>
          </button>
          <button
            aria-label={t("Sonraki çiçek", "Next flower")}
            onClick={() => choose(idx + 1)}
          >
            <I k="right" />
          </button>
        </div>
        {received && !!s.seal && !opened && (s.name.trim() || s.note.trim()) && (
          <button
            className={"envelope " + s.paper}
            onClick={() => {
              O(true);
              R((r) => r + 1);
              navigator.vibrate?.(24);
            }}
          >
            <span className="flap" aria-hidden="true" />
            <span className="wax" aria-hidden="true">
              {s.occasion ? occasions[s.occasion][4] : <Mark />}
            </span>
            <strong>{t("Sana bir not var", "A note for you")}</strong>
            <small>{t("Açmak için dokun", "Tap to open")}</small>
          </button>
        )}
        {(s.name.trim() || s.note.trim()) && !(received && s.seal && !opened) && (
          <button
            className={
              "dedication " +
              s.paper +
              " " +
              s.shape +
              " " +
              s.font +
              (opened ? " unsealed" : "")
            }
            disabled={received}
            onClick={() => toggle("card")}
          >
            <div>
              <small>
                {s.occasion
                  ? t(occasions[s.occasion][0], occasions[s.occasion][1])
                  : t("İTHAF KARTI", "DEDICATION")}
              </small>
              <strong dir="auto">
                {s.name ||
                  (!s.note
                    ? t("Bu çiçek kimin için?", "Who is this flower for?")
                    : "")}
              </strong>
              {s.note && <span dir="auto">{s.note}</span>}
            </div>
            <aside>
              {s.occasion ? <b>{occasions[s.occasion][4]}</b> : <Mark />}
              <small>F · {num}</small>
            </aside>
          </button>
        )}
        {!panel && (
          <section className="shelf">
            <small>{labels.flowers}</small>
            <div>
              {list.map((x, i) => (
                <button
                  key={x[0]}
                  aria-pressed={i === idx}
                  onClick={() => choose(i)}
                >
                  <img src={"/plates/" + x[0] + ".jpg"} alt="" />
                  {t(x[1], x[2])}
                </button>
              ))}
            </div>
          </section>
        )}
        {panel && (
          <section key={panel} className="panel">
            <div className="pt">
              <small>{labels[panel]}</small>
              <button aria-label={t("Kapat", "Close")} onClick={() => P("")}>
                ×
              </button>
            </div>
            {panel === "flowers" && (
              <div className="options">
                {list.map((x, i) => (
                  <button
                    key={x[0]}
                    aria-pressed={idx === i}
                    onClick={() => {
                      choose(i);
                      P("");
                    }}
                  >
                    {t(x[1], x[2])}
                  </button>
                ))}
              </div>
            )}
            {panel === "layers" && (
              <div className="options">
                {styles.map((x, i) => (
                  <button
                    key={x}
                    aria-pressed={s.style === x}
                    onClick={() => change({ style: x })}
                  >
                    {styleNames[i]}
                  </button>
                ))}
              </div>
            )}
            {panel === "layers" && (
              <>
                {s.style === "pixel" && (
                  <label>
                    {t("Piksel çözünürlüğü", "Pixel resolution")} ·{" "}
                    {[48, 80, 128, 240, 480, 2048][s.pixels - 1]} px
                    <input
                      type="range"
                      min="1"
                      max="6"
                      value={s.pixels}
                      onChange={(e) => change({ pixels: +e.target.value })}
                    />
                    <small>
                      {t(
                        "6. seviye telefonu yavaşlatabilir.",
                        "Level 6 may slow down your phone.",
                      )}
                    </small>
                  </label>
                )}
                <label className="range">
                  {t("Rüzgâr", "Wind")}
                  <input
                    type="range"
                    min="0"
                    max="1"
                    step=".05"
                    value={s.wind}
                    onChange={(e) => change({ wind: +e.target.value })}
                  />
                  {Math.round(100 * s.wind)}%
                </label>
                <button
                  aria-pressed={!!s.grass}
                  onClick={() => change({ grass: 1 - s.grass })}
                >
                  {t("Çim", "Grass")} {s.grass ? "✓" : "+"}
                </button>
                <label>
                  {t("Açılış", "Opening")}
                  <select
                    value={s.motion}
                    onChange={(e) => {
                      change({ motion: +e.target.value });
                      R((r) => r + 1);
                    }}
                  >
                    {[
                      t("Tomurcuk", "Bud"),
                      t("Sarmal", "Spiral"),
                      t("Dalga", "Ripple"),
                    ].map((x, i) => (
                      <option key={i} value={i}>
                        {x}
                      </option>
                    ))}
                  </select>
                </label>
              </>
            )}
            {panel === "card" && (
              <>
                <label>
                  {t("Kutlama", "Occasion")}
                  <select
                    value={s.occasion}
                    onChange={(e) => {
                      const o = +e.target.value;
                      change({
                        occasion: o,
                        paper: ["ink", "confetti", "rings", "heart", "arch"][o],
                        note:
                          !s.note ||
                          occasions.some((x) => x.slice(2, 4).includes(s.note))
                            ? greeting(o, s.lang)
                            : s.note,
                      });
                    }}
                  >
                    {occasions.map(([a, b], i) => (
                      <option key={i} value={i}>
                        {t(a, b)}
                      </option>
                    ))}
                  </select>
                </label>
                <input
                  aria-label={t("İsim", "Name")}
                  placeholder={t("İsim", "Name")}
                  maxLength={36}
                  value={s.name}
                  onChange={(e) => change({ name: e.target.value })}
                />
                <input
                  aria-label={t("Not", "Note")}
                  placeholder={t("Kısa bir not…", "A little note…")}
                  maxLength={80}
                  value={s.note}
                  onChange={(e) => change({ note: e.target.value })}
                />
                <div className="fields">
                  {fields("paper", t("Kâğıt", "Paper"), papers, [
                    t("Gece", "Night"),
                    t("Krem", "Ivory"),
                    t("Gül", "Blush"),
                    t("Mektup", "Letter"),
                    t("Yıldız Haritası", "Star Atlas"),
                    t("Herbaryum", "Herbarium"),
                    t("Konfeti", "Confetti"),
                    t("Halkalar", "Rings"),
                    t("Kalp", "Heart"),
                  ])}
                  {fields("shape", t("Biçim", "Shape"), shapes, [
                    t("Bilet", "Ticket"),
                    t("Oval", "Oval"),
                    t("Köşeli", "Square"),
                  ])}
                  {fields(
                    "font",
                    t("Yazı", "Type"),
                    ["serif", "sans"],
                    ["Serif", "Sans"],
                  )}
                </div>
                <button
                  aria-pressed={!!s.seal}
                  onClick={() => change({ seal: 1 - s.seal })}
                >
                  {t("Zarfla gönder", "Seal in an envelope")}{" "}
                  {s.seal ? "✓" : "+"}
                </button>
                <button
                  onClick={() => {
                    change({ name: "", note: "", occasion: 0 });
                    P("");
                  }}
                >
                  {t("Kartı kaldır", "Remove card")}
                </button>
                <p>
                  {t(
                    "İsim ve not bağlantıda şifreli görünür, önizlemede okunmaz. Bağlantıyı açan kişi kartı görür.",
                    "Name and note are scrambled in the link and never show in previews. Whoever opens the link sees the card.",
                  )}
                </p>
              </>
            )}
            {panel === "tune" && (
              <>
                {!received && (
                  <div className="options">
                    <button onClick={() => P("card")}>
                      {s.name || s.note
                        ? t("Kartı düzenle", "Edit card")
                        : t("Kart ekle", "Add card")}
                    </button>
                  </div>
                )}
                <label>
                  {t("Bakış açısı", "View")}
                  <select
                    value={s.view}
                    onChange={(e) => change({ view: +e.target.value })}
                  >
                    {[
                      t("Serbest", "Free"),
                      t("Önden", "Front"),
                      t("Yukarıdan", "Top"),
                      t("Yandan", "Side"),
                      t("Alttan", "Below"),
                      t("Gezinti", "Orbit"),
                    ].map((x, i) => (
                      <option key={i} value={i}>
                        {x}
                      </option>
                    ))}
                  </select>
                </label>
                {(["length", "zoom", "light", "speed", "detail"] as const).map(
                  (k, i) => (
                    <label className="range" key={k}>
                      {
                        [
                          t("Sap boyu", "Stem"),
                          t("Ölçek", "Zoom"),
                          t("Işık", "Light"),
                          t("Dönüş", "Spin"),
                          t("Detay", "Detail"),
                        ][i]
                      }
                      <input
                        type="range"
                        min={ranges[k][0]}
                        max={ranges[k][1]}
                        step={k === "zoom" ? 0.01 : 0.05}
                        value={s[k]}
                        onChange={(e) => change({ [k]: +e.target.value })}
                      />
                      {s[k].toFixed(2)}
                    </label>
                  ),
                )}
                <div className="options">
                  <button
                    onClick={() => {
                      rotate.current();
                      change({ zoom: 1, view: 0 });
                    }}
                  >
                    {t("Ortala", "Center")}
                  </button>
                  <button onClick={() => save.current()}>PNG ↓</button>
                  <button onClick={copy}>
                    {t("Linki kopyala", "Copy link")}
                  </button>
                </div>
                <details
                  onToggle={() =>
                    J(
                      JSON.stringify({
                        length: s.length,
                        detail: s.detail,
                        speed: s.speed,
                        light: s.light,
                        zoom: s.zoom,
                      }),
                    )
                  }
                >
                  <summary>JSON</summary>
                  <textarea
                    aria-label="JSON"
                    value={json}
                    onChange={(e) => J(e.target.value)}
                  />
                  <button
                    onClick={() => {
                      try {
                        const x = JSON.parse(json),
                          patch: Partial<S> = {};
                        for (const [k, [a, b]] of Object.entries(ranges)) {
                          if (
                            ![
                              "length",
                              "detail",
                              "speed",
                              "light",
                              "zoom",
                            ].includes(k)
                          )
                            continue;
                          if (!Number.isFinite(x[k]) || x[k] < a || x[k] > b)
                            throw Error();
                          Object.assign(patch, { [k]: x[k] });
                        }
                        change(patch);
                      } catch {
                        M(t("Değerleri kontrol et", "Check the values"));
                      }
                    }}
                  >
                    {t("Uygula", "Apply")}
                  </button>
                </details>
              </>
            )}
            {panel === "share" && (
              <>
                <input
                  readOnly
                  aria-label={labels.share}
                  value={href(s)}
                  onFocus={(e) => e.target.select()}
                />
                <button onClick={copy}>{t("Kopyala", "Copy")}</button>
                <figure
                  className="qr"
                  aria-label={t("Bağlantının QR kodu", "QR code of the link")}
                  dangerouslySetInnerHTML={{ __html: qr(href(s)) }}
                />
                {typeof navigator.share === "function" && (
                  <button aria-label={t("Gönder", "Send")} onClick={share}>
                    <I k="share" />
                  </button>
                )}
                <p>
                  <a
                    href={href({
                      ...base,
                      lang: s.lang,
                      flower: "daisy",
                      speed: 0.65,
                      occasion: 1,
                      paper: "confetti",
                      name: "Deniz",
                      note: greeting(1, s.lang),
                    })}
                    target="_blank"
                    rel="noreferrer"
                  >
                    {t(
                      "Örnek doğum günü kartını aç",
                      "Open a sample birthday card",
                    )}{" "}
                    ↗
                  </a>
                </p>
              </>
            )}
          </section>
        )}
        <nav>
          {(["layers", "tune"] as const).map((k) => (
            <button
              key={k}
              aria-expanded={panel === k}
              onClick={() => toggle(k)}
            >
              <I k={k} />
              {labels[k]}
            </button>
          ))}
          <button onClick={() => R((r) => r + 1)}>
            <span aria-hidden="true">↻</span>
            {t("Büyüt", "Bloom")}
          </button>
        </nav>
      </div>
      {msg && <output role="status">{msg}</output>}
    </main>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
