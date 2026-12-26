import { chromium, webkit } from "playwright";

const BASE = process.env.SHIPSITE_URL || "http://localhost:4173";
const BROWSER = process.env.SHIPSITE_BROWSER || "chromium";
const routes = ["/", "/mock-video-interview/", "/one-way-video-interview/", "/hirevue-practice/", "/pricing/", "/about/", "/contact/", "/privacy/", "/terms/", "/cookies/", "/refund/"];
const controls = [];
const downloads = [];
const overflow = [];
let consoleErrors = [];
let failedRequests = [];

function record(name, ok, detail) { controls.push({ name, ok, detail: String(detail).slice(0, 120) }); }

async function watchPage(page) {
  page.on("console", (m) => {
    const t = m.text();
    if (m.type() === "error" && !t.includes("[Report Only]") && !t.includes("report-only")) consoleErrors.push(t.slice(0, 200));
  });
  page.on("requestfailed", (r) => {
    const err = (r.failure() && r.failure().errorText) || "";
    if (r.url().startsWith(BASE) && !err.includes("ERR_ABORTED") && !err.includes("Load request cancelled")) failedRequests.push(`${err} ${r.url().slice(0, 150)}`);
  });
  page.on("response", (r) => { if (r.url().startsWith(BASE) && r.status() >= 400) failedRequests.push(`${r.status()} ${r.url().slice(0, 150)}`); });
}

async function writtenFlow(page, tag) {
  await page.goto(BASE + "/", { waitUntil: "domcontentloaded" });
  await page.selectOption("#vip-round", { index: 1 }).catch(() => {});
  await page.fill("#vip-answer", "20");
  await page.click('[data-action="start-text"]');
  const prep = await page.locator('[data-practice-phase="prep"]').count();
  record(`prep phase (${tag})`, prep > 0, "prep phase shown");
  await page.click('[data-action="skip-prep"]');
  const answering = await page.locator('[data-practice-phase="answering"]').count();
  record(`skip prep (${tag})`, answering > 0, "answering after skip");
  await page.fill('[data-tool-input="text-answer"]', "I led the migration by splitting the work into weekly slices and measuring error rates each release.");
  await page.click('[data-action="stop-early"]');
  const review = await page.locator('[data-practice-phase="review"]').count();
  record(`review phase (${tag})`, review > 0, "review shown");
  const parts = await page.locator('[data-star] [data-rating]').all();
  const picked = new Set();
  for (const el of parts) {
    const val = await el.getAttribute("data-rating");
    if (!picked.has(val)) { await el.click(); picked.add(val); }
  }
  const summary = await page.locator(".tool-rate-summary").textContent();
  record(`ratings set (${tag})`, picked.size >= 4 && !/^\s*$/.test(summary || ""), `summary: ${(summary || "").trim().slice(0, 60)}`);
  const notYet = page.locator('[data-star="situation"] [data-rating="not-yet"]');
  await notYet.click();
  const p1 = await notYet.getAttribute("aria-pressed");
  await notYet.click();
  const p2 = await notYet.getAttribute("aria-pressed");
  record(`rating chip toggles (${tag})`, (p1 === "true" || p1 === "false") && p1 !== p2, `${p1}->${p2}`);
  const [dl] = await Promise.all([
    page.waitForEvent("download", { timeout: 15000 }),
    page.click('[data-action="download-report"]'),
  ]);
  const path = await dl.path();
  const { readFileSync } = await import("fs");
  const buf = readFileSync(path);
  const text = buf.toString("utf8");
  const okTxt = buf.length > 50 && /Video Interview Practice/.test(text) && /Question/.test(text);
  downloads.push({ name: `txt-report (${tag})`, ok: okTxt, type: "text/plain", bytes: buf.length });
  record(`report download (${tag})`, okTxt, `${buf.length} bytes`);
  await page.click('[data-action="next-question"]').catch(() => {});
}

async function cameraFlow(page, isWebkit) {
  await page.goto(BASE + "/", { waitUntil: "domcontentloaded" });
  await page.click('[data-action="start-camera"]');
  if (isWebkit) {
    // No fake camera on WebKit: the denial path must fall back to text practice.
    await page.waitForSelector('[data-practice-phase="prep"], [data-practice-phase="answering"], .tool-fallback', { timeout: 8000 }).catch(() => {});
    const fb = await page.locator(".tool-fallback, [data-practice-phase]").count();
    record("camera fallback (webkit)", fb > 0, "denial or phase reached");
    return;
  }
  await page.waitForSelector('[data-practice-phase="prep"], [data-practice-phase="answering"]', { timeout: 8000 }).catch(() => {});
  await page.click('[data-action="skip-prep"]').catch(() => {});
  await page.waitForSelector('[data-practice-phase="answering"]', { timeout: 8000 }).catch(() => {});
  await page.waitForTimeout(1500);
  await page.click('[data-action="stop-early"]');
  await page.waitForSelector('[data-practice-phase="review"] video#vipvid', { timeout: 10000 }).catch(() => {});
  const video = page.locator("video#vipvid");
  if (await video.count() === 0) { record("camera replay", false, "no replay video rendered"); return; }
  const playBtn = page.locator(".tool-replay button").first();
  const label1 = await playBtn.textContent();
  await playBtn.click();
  await page.waitForTimeout(600);
  const playing = await video.evaluate((v) => !v.paused && v.currentTime > 0);
  const label2 = await playBtn.textContent();
  await playBtn.click();
  await page.waitForTimeout(300);
  const paused = await video.evaluate((v) => v.paused);
  record("play/pause toggle", playing && paused && label1 !== label2, `labels: ${label1} -> ${label2}, playing=${playing} pausedAfter=${paused}`);
  await video.evaluate((v) => { v.currentTime = Math.max(0.2, v.duration / 2); });
  const seeked = await video.evaluate((v) => v.currentTime > 0.1);
  record("seek", seeked, "currentTime moved");
  const [dl] = await Promise.all([
    page.waitForEvent("download", { timeout: 15000 }),
    page.click('a[download^="mock-take"]'),
  ]);
  const path = await dl.path();
  const { readFileSync } = await import("fs");
  const buf = readFileSync(path);
  const sig = buf.subarray(0, 4).toString("latin1");
  const ok = buf.length > 1000 && (sig.includes("RIFF") || buf[0] === 0x1a);
  downloads.push({ name: "camera take", ok, type: sig.includes("RIFF") ? "webm/RIFF" : "ebml", bytes: buf.length });
  record("camera take download", ok, `${buf.length} bytes sig=${sig}`);
}

async function run() {
  const fakeArgs = ["--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream"];
  const browser = BROWSER === "webkit" ? await webkit.launch() : await chromium.launch({ args: fakeArgs });
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();
  page.setDefaultTimeout(20000);
  watchPage(page);

  for (const r of routes) {
    const resp = await page.goto(BASE + r, { waitUntil: "domcontentloaded" });
    record(`route ${r}`, resp.ok(), `status ${resp.status()}`);
  }

  await cameraFlow(page, BROWSER === "webkit");
  await writtenFlow(page, "desktop");

  await page.goto(BASE + "/pricing/", { waitUntil: "domcontentloaded" });
  const checkouts = await page.locator("a[data-shipsite-checkout]").evaluateAll((as) => as.map((a) => a.getAttribute("data-product")));
  record("pricing checkout links", checkouts.length >= 3 && new Set(checkouts).size >= 3, checkouts.join(","));

  await page.goto(BASE + "/contact/", { waitUntil: "domcontentloaded" });
  await page.fill('input[name="email"]', "verify@example.com");
  await page.fill('textarea[name="message"]', "Automated verification message — please ignore.");
  await page.click('form[data-shipsite-contact] button[type="submit"]');
  const status = page.locator('[data-shipsite-status]');
  await status.waitFor({ timeout: 15000 });
  await page.waitForFunction(
    () => {
      const el = document.querySelector('[data-shipsite-status]');
      const t = (el && el.textContent) || "";
      return t.trim().length > 0 && !/sending|…/i.test(t);
    },
    { timeout: 15000 }
  ).catch(() => {});
  const st = (await status.textContent()) || "";
  record("contact form", /stored|received|thank|sent your message/i.test(st) && !/could not/i.test(st), st.trim().slice(0, 100));

  const pBrowser = BROWSER === "webkit" ? await webkit.launch() : await chromium.launch({ args: fakeArgs });
  const pctx = await pBrowser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  const ppage = await pctx.newPage();
  watchPage(ppage);
  await writtenFlow(ppage, "phone");
  for (const r of routes) {
    await ppage.goto(BASE + r, { waitUntil: "domcontentloaded" });
    const sw = await ppage.evaluate(() => document.documentElement.scrollWidth);
    if (sw > 392) overflow.push(`${r} scrollWidth=${sw}`);
  }
  await ppage.goto(BASE + "/", { waitUntil: "domcontentloaded" });
  const toolTop = await ppage.evaluate(() => {
    const el = document.querySelector('[data-capability], [id*="tool"], form.tool-form');
    if (!el) return null;
    const r = el.getBoundingClientRect();
    return { bottom: Math.round(r.bottom), top: Math.round(r.top), vh: window.innerHeight };
  });
  record("phone tool on first screen", !!toolTop && toolTop.top < toolTop.vh, JSON.stringify(toolTop));

  consoleErrors = [...new Set(consoleErrors)];
  failedRequests = [...new Set(failedRequests)];
  const allOk = controls.every((c) => c.ok) && downloads.every((d) => d.ok) && overflow.length === 0 && consoleErrors.length === 0 && failedRequests.length === 0;
  console.log("VERIFY_LIVE " + JSON.stringify({ controls, downloads, overflow, consoleErrors, failedRequests }));
  await ctx.close(); await pctx.close();
  await browser.close(); await pBrowser.close();
  process.exit(allOk ? 0 : 1);
}

run().catch((e) => { console.error("FATAL", e); process.exit(1); });
