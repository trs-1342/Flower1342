import fs from "node:fs";
const html = fs.readFileSync("dist/index.html", "utf8"),
  rows = JSON.parse(fs.readFileSync("plates.json", "utf8"));
const origin =
  "https://" +
  (process.env.VERCEL_PROJECT_PRODUCTION_URL || "flower1342.vercel.app");
for (const [id, tr, en] of rows) {
  const title = tr + " · " + en + " | Flower1342",
    img = origin + "/plates/" + id + ".jpg";
  const head =
    '<meta property="og:type" content="website"><meta property="og:title" content="' +
    title +
    '"><meta property="og:image" content="' +
    img +
    '"><meta property="og:image:alt" content="' +
    title +
    '"><meta property="og:description" content="Sana bir çiçek var · A flower for you"><meta name="twitter:card" content="summary"><meta name="twitter:image" content="' +
    img +
    '">';
  fs.mkdirSync("dist/f/" + id, { recursive: true });
  fs.writeFileSync(
    "dist/f/" + id + "/index.html",
    html
      .replace(/<title>.*?<\/title>/, "<title>" + title + "</title>")
      .replace("</head>", head + "</head>"),
  );
}
