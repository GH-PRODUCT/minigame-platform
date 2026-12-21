#!/usr/bin/env node
// 網頁自測：開一個本機伺服器，用 Playwright 在電腦寬度與手機寬度開啟指定頁面，
// 截圖並檢查主控台錯誤。
//
// 用法（在專案根目錄）：
//   node tools/check-page.mjs                       → 測首頁
//   node tools/check-page.mjs "#/games" "#/shop"    → 測指定頁面（hash 路由）
//   node tools/check-page.mjs play/snake --wait=3000     （不加 # 也可以；Windows 上建議這樣寫）
//   選項：--no-login 不登入（預設用 admin / admin123 登入）
//         --wait=毫秒  每頁載入後等多久再截圖（預設 1500）
//         --only=desktop 或 --only=mobile
//
// 截圖存到 .shots/（不會進 git）。有紅字錯誤時結束代碼為 1。
// 第一次使用前要安裝：npm install && npx playwright install chromium

import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SHOTS = path.join(ROOT, '.shots');

const args = process.argv.slice(2);
const flag = (name, def) => {
  const hit = args.find((a) => a === `--${name}` || a.startsWith(`--${name}=`));
  if (!hit) return def;
  return hit.includes('=') ? hit.split('=').slice(1).join('=') : true;
};
// 路由可寫成 "#/play/drift" 或 "play/drift"。Windows 的 Git Bash 會把 "/play/drift" 誤轉成
// "C:/Program Files/Git/play/drift"，這裡把那段前綴去掉。
const routes = args.filter((a) => !a.startsWith('--')).map((a) => a.replace(/^[A-Za-z]:[\\/].*?[\\/]Git[\\/]/i, '/'));
if (routes.length === 0) routes.push('#/');
const login = !flag('no-login', false);
const waitMs = Number(flag('wait', 1500));
const only = flag('only', '');
const SIZES = [
  { name: 'desktop', width: 1280, height: 800 },
  { name: 'mobile', width: 390, height: 844, isMobile: true, hasTouch: true },
].filter((s) => !only || s.name === only);

let chromium;
try {
  ({ chromium } = await import('playwright'));
} catch {
  console.error('找不到 Playwright。請在專案根目錄先執行：npm install && npx playwright install chromium');
  process.exit(2);
}

// ─── 靜態伺服器 ─────────────────────────────────────
const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.csv': 'text/csv; charset=utf-8',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.gif': 'image/gif',
  '.svg': 'image/svg+xml', '.ico': 'image/x-icon', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.wav': 'audio/wav',
  '.m4a': 'audio/mp4', '.woff2': 'font/woff2', '.glb': 'model/gltf-binary', '.txt': 'text/plain; charset=utf-8',
};
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (p.endsWith('/')) p += 'index.html';
  const file = path.join(ROOT, p);
  if (!file.startsWith(ROOT)) { res.writeHead(403); return res.end(); }
  fs.readFile(file, (err, buf) => {
    if (err) { res.writeHead(404); return res.end('not found'); }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(file).toLowerCase()] || 'application/octet-stream' });
    res.end(buf);
  });
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const BASE = `http://127.0.0.1:${server.address().port}/`;

// ─── 開瀏覽器檢查 ───────────────────────────────────
fs.mkdirSync(SHOTS, { recursive: true });
let browser;
try {
  const executablePath = process.env.PLAYWRIGHT_CHROMIUM_PATH || undefined;
  browser = await chromium.launch(executablePath ? { executablePath } : {});
} catch (e) {
  console.error('無法開啟瀏覽器。第一次使用請先執行：npx playwright install chromium');
  console.error(e.message.split('\n')[0]);
  server.close();
  process.exit(2);
}
const problems = [];
const missing = new Set();
const shots = [];

const slug = (r) => (r.replace(/^#\/?/, '') || 'home').replace(/[^a-zA-Z0-9_-]+/g, '_');

for (const size of SIZES) {
  const ctx = await browser.newContext({
    viewport: { width: size.width, height: size.height },
    isMobile: !!size.isMobile, hasTouch: !!size.hasTouch,
  });
  const page = await ctx.newPage();
  let current = '(載入中)';
  page.on('console', (m) => {
    if (m.type() !== 'error') return;
    // 404 之類的「讀不到檔案」另外列在下面，不算程式錯誤
    if (m.text().startsWith('Failed to load resource')) { missing.add(m.location()?.url?.replace(BASE, '') || m.text()); return; }
    problems.push(`[${size.name} ${current}] 主控台錯誤：${m.text()}`);
  });
  page.on('pageerror', (e) => problems.push(`[${size.name} ${current}] 程式錯誤：${e.message}`));
  page.on('response', (r) => { if (r.status() >= 400) missing.add(r.url().replace(BASE, '')); });

  await page.goto(BASE + '#/', { waitUntil: 'load' });
  await page.waitForTimeout(500);

  if (login) {
    try {
      const btn = page.locator('#login-open');
      if (await btn.count()) {
        await btn.click();
        await page.fill('#acct', 'admin');
        await page.fill('#pwd', 'admin123');
        await page.locator('#login-form').evaluate((f) => f.requestSubmit());
        await page.waitForTimeout(500);
      }
    } catch (e) {
      problems.push(`[${size.name}] 登入失敗：${e.message.split('\n')[0]}`);
    }
  }

  for (const route of routes) {
    current = route;
    const hash = route.startsWith('#') ? route : `#/${route.replace(/^\//, '')}`;
    await page.evaluate((h) => { location.hash = h; }, hash);
    await page.waitForTimeout(waitMs);
    const file = path.join(SHOTS, `${size.name}-${slug(hash)}.png`);
    await page.screenshot({ path: file, fullPage: false });
    shots.push(path.relative(ROOT, file));
  }
  await ctx.close();
}

await browser.close();
server.close();

// ─── 報告 ───────────────────────────────────────────
console.log(`測試頁面：${routes.join('、')}（${SIZES.map((s) => `${s.name} ${s.width}px`).join('、')}）`);
console.log('截圖：');
for (const s of shots) console.log(`  ${s}`);
if (missing.size) {
  console.log('讀不到的檔案（美術圖缺少時遊戲會自動改用程式畫的版本，不一定是錯）：');
  for (const m of missing) console.log(`  ${m}`);
}
if (problems.length) {
  console.log(`\n✗ 發現 ${problems.length} 個錯誤：`);
  for (const p of problems) console.log(`  ${p}`);
  process.exit(1);
}
console.log('\n✓ 沒有主控台錯誤');
