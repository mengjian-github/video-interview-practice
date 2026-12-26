import { chromium } from 'playwright';
const base = 'http://127.0.0.1:4173';
const proc = process.argv[2] || 'deny';
const browser = await chromium.launch();
const ctx = await browser.newContext({ permissions: proc==='camera' ? ['camera','microphone'] : [] });
const page = await ctx.newPage();
await page.goto(base + '/mock-video-interview/', { waitUntil: 'networkidle' });
// select mode
await page.selectOption('[data-tool-input="camera-enabled"]', proc === 'camera' ? 'camera' : 'text');
// click start (may need not-ready handling)
await page.click('.tool-start');
await page.waitForTimeout(800);
let out1 = await page.locator('[data-tool-output]').allInnerTexts();
console.log('=== live output ===');
console.log(JSON.stringify(out1[0] || ''));
// stop early
const stopBtn = page.locator('.capability-actions button.tool-start');
if (await stopBtn.count()) { await stopBtn.click(); await page.waitForTimeout(1200); }
let out2 = await page.locator('[data-tool-output]').allInnerTexts();
console.log('=== after stop ===');
console.log(JSON.stringify(out2[out2.length-1] || ''));
// export if present
const exp = page.locator('#vipexport');
if (await exp.count()) { await exp.click(); await page.waitForTimeout(800); }
let out3 = await page.locator('[data-tool-output]').allInnerTexts();
console.log('=== after export ===');
console.log(JSON.stringify(out3[out3.length-1] || ''));
console.log('=== joined contains check ===');
const all = (await page.locator('[data-tool-output]').allInnerTexts()).join('\n');
for (const tok of ['text practice','Text practice','take','report','report','PRACTICE MODE','Export the report']) console.log(tok, '=>', all.toLowerCase().includes(tok.toLowerCase()));
await browser.close();
