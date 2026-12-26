import { chromium } from 'playwright';

const base = process.env.BASE || 'http://127.0.0.1:4173';
const route = process.argv[2] || '/';
const mode = process.argv[3] || 'deny';
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
page.on('pageerror', (e) => console.log('[pageerror]', e.message));

if (mode === 'deny') {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'mediaDevices', {
      configurable: true,
      get() {
        return {
          getUserMedia: () => Promise.reject(new DOMException('denied', 'NotAllowedError')),
          enumerateDevices: () => Promise.resolve([]),
        };
      },
    });
    if (!('MediaRecorder' in window)) window.MediaRecorder = class { start(){} stop(){} };
  });
}

await page.goto(base + route, { waitUntil: 'networkidle' });
const snap = async (tag) => {
  const t = (await page.locator('[data-tool-output]').allInnerTexts()).join('\n---\n');
  console.log(`=== ${tag} (${t.length} chars) ===\n${t.slice(0, 900)}\n`);
};
await snap('idle');
await page.selectOption('#vip-mode', mode === 'deny' ? 'camera' : 'text').catch((e) => console.log('sel', e.message));
await page.click('button.tool-start');
await page.waitForTimeout(1200);
await snap('after-start');
if (mode === 'deny') {
  await page.click('button.tool-start'); // skip prep
  await page.waitForTimeout(800);
  await snap('after-skip-prep');
  const ta = page.locator('textarea[data-tool-input="text-answer"]');
  if (await ta.count()) await ta.fill('Sample answer text for the take.');
  await page.click('button.tool-start'); // stop the take
} else {
  await page.waitForTimeout(1500);
  await page.click('button.tool-start'); // stop the take
}
await page.waitForTimeout(800);
await snap('after-stop');
for (const part of ['situation', 'task', 'action', 'result']) {
  await page.selectOption(`[data-tool-input="rate-${part}"]`, '2').catch(() => {});
}
const dl = page.waitForEvent('download', { timeout: 5000 }).catch(() => null);
await page.click('#vipexport');
const d = await dl;
if (d) { console.log('[download]', d.suggestedFilename()); } else { console.log('[no download]'); }
await page.waitForTimeout(400);
await snap('after-export');
await browser.close();
