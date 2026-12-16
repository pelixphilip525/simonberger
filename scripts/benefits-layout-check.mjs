import { writeFileSync, mkdirSync } from "node:fs";

const port = 9223;
const outDir = "C:/Users/Administrator/AppData/Local/Temp/cursor/screenshots";
mkdirSync(outDir, { recursive: true });

const targets = await fetch(`http://127.0.0.1:${port}/json/list`).then((r) => r.json());
const page = targets.find((t) => t.type === "page") || targets[0];
if (!page?.webSocketDebuggerUrl) {
  console.error("NO_PAGE", targets);
  process.exit(1);
}

const ws = new WebSocket(page.webSocketDebuggerUrl);
await new Promise((resolve, reject) => {
  ws.addEventListener("open", resolve);
  ws.addEventListener("error", reject);
});

let id = 0;
const pending = new Map();
ws.addEventListener("message", (event) => {
  const msg = JSON.parse(event.data);
  if (msg.id && pending.has(msg.id)) {
    const { resolve, reject } = pending.get(msg.id);
    pending.delete(msg.id);
    if (msg.error) reject(new Error(JSON.stringify(msg.error)));
    else resolve(msg.result);
  }
});

function send(method, params = {}) {
  const current = ++id;
  ws.send(JSON.stringify({ id: current, method, params }));
  return new Promise((resolve, reject) => pending.set(current, { resolve, reject }));
}

await send("Page.enable");
await send("Runtime.enable");

const widths = [
  [1920, 1100],
  [1440, 1000],
  [1328, 1000],
  [1280, 1000],
  [1024, 1000],
  [768, 1000],
  [390, 900],
  [320, 800],
];

const measureExpr = `(() => {
  const rect = (el) => {
    if (!el) return null;
    const b = el.getBoundingClientRect();
    return { w: Math.round(b.width), h: Math.round(b.height), left: Math.round(b.left), right: Math.round(b.right), top: Math.round(b.top) };
  };
  const shell = document.querySelector(".acq-benefit-shell");
  const hero = document.querySelector(".acq-hero");
  const heroImg = document.querySelector(".acq-hero > img");
  const h1 = document.querySelector(".acq-hero h1");
  const features = [...document.querySelectorAll(".acq-feature")];
  const secondaries = [...document.querySelectorAll(".acq-secondary")];
  const header = document.querySelector("header");
  return {
    innerWidth: window.innerWidth,
    scrollWidth: document.documentElement.scrollWidth,
    overflow: document.documentElement.scrollWidth > window.innerWidth + 1,
    shell: rect(shell),
    hero: rect(hero),
    heroImg: heroImg ? { ...rect(heroImg), objectPosition: getComputedStyle(heroImg).objectPosition, natural: [heroImg.naturalWidth, heroImg.naturalHeight] } : null,
    h1: h1 ? { ...rect(h1), fontSize: getComputedStyle(h1).fontSize, lines: h1.getClientRects().length } : null,
    featureGrid: getComputedStyle(document.querySelector(".acq-feature-grid")).gridTemplateColumns,
    secondaryGrid: getComputedStyle(document.querySelector(".acq-secondary-grid")).gridTemplateColumns,
    features: features.map((f) => ({ ...rect(f), titleLines: f.querySelector("h2")?.getClientRects().length || 0 })),
    secondaries: secondaries.slice(0, 4).map((s) => rect(s)),
    header: header ? { ...rect(header), position: getComputedStyle(header).position, top: getComputedStyle(header).top } : null,
    personal: rect(document.querySelector(".acq-personal")),
  };
})()`;

for (const [width, height] of widths) {
  await send("Emulation.setDeviceMetricsOverride", {
    width,
    height,
    deviceScaleFactor: 1,
    mobile: width < 768,
  });
  await send("Page.navigate", { url: "http://127.0.0.1:3000/acquisition-benefits" });
  await new Promise((r) => setTimeout(r, 2500));
  const measured = await send("Runtime.evaluate", { expression: measureExpr, returnByValue: true });
  console.log("MEASURE", width, JSON.stringify(measured.result.value));
  const shot = await send("Page.captureScreenshot", { format: "png", fromSurface: true });
  const file = `${outDir}/benefits-cdp-${width}.png`;
  writeFileSync(file, Buffer.from(shot.data, "base64"));
  console.log("SHOT", width, file);

  await send("Runtime.evaluate", { expression: "window.scrollTo(0, document.querySelector('.acq-feature-grid')?.offsetTop || 700)" });
  await new Promise((r) => setTimeout(r, 400));
  const cards = await send("Page.captureScreenshot", { format: "png", fromSurface: true });
  writeFileSync(`${outDir}/benefits-cdp-${width}-cards.png`, Buffer.from(cards.data, "base64"));

  await send("Runtime.evaluate", { expression: "window.scrollTo(0, document.querySelector('.acq-more')?.offsetTop || 1400)" });
  await new Promise((r) => setTimeout(r, 400));
  const more = await send("Page.captureScreenshot", { format: "png", fromSurface: true });
  writeFileSync(`${outDir}/benefits-cdp-${width}-more.png`, Buffer.from(more.data, "base64"));
}

ws.close();
