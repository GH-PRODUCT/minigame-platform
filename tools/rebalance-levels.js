// 依「業界常見的平衡規律」重新調整 100 關：node tools/rebalance-levels.js [起始關] [結束關] [--measure]
// 只參考整體規律，關卡內容還是我們自己的：
//   1) 步數多半落在 15～30（最常見 15、20 步），不靠一直加步數拉長，而是把目標量（果凍格數、訂單數量、食材數）調到放得進去
//   2) 難度波浪：每章（20 關）開頭難、中段放鬆、章末再拉高；第 55 關以後的難關加上「困難／超難」標籤（hard: 1／2）
//   3) 星級分數：二星 ≈ 一星 × 1.75、三星 ≈ 一星 × 2.5
// 過關率用「一般玩家」模擬（同 ease-levels.js：每步 45% 機率隨便挑）量；會直接改 js/games/match3/levels.js（只換那幾關那一行）
const fs = require('fs'), path = require('path');
const Match3 = require('../js/games/match3/engine.js');
const levels = require('../js/games/match3/levels.js');
const { goalValue } = require('./gen-levels.js');

const CASUAL = .45, RUNS = 24, MAX_MOVES = 30, MIN_MOVES = 15;
const quant = (arr, q) => { const a = [...arr].sort((x, y) => x - y); if (!a.length) return 0; return a[Math.min(a.length - 1, Math.max(0, Math.floor(q * (a.length - 1))))]; };
const r500 = n => Math.max(500, Math.round(n / 500) * 500);

function casualGame(level, seed, moveCap) {
  const e = new Match3({ ...level, moves: moveCap }, seed);
  const r = Match3.rng(seed * 131 + 17);
  let needed = null;
  while (!e.over) {
    const moves = e.allMoves(); if (!moves.length) break;
    let pick;
    if (r() < CASUAL) pick = moves[Math.floor(r() * moves.length)];
    else {
      let bestV = -Infinity;
      for (const [a, b] of moves) { const s = e.clone((r() * 2 ** 32) >>> 0); s.playMove(a, b); const v = goalValue(s) + r() * 2; if (v > bestV) { bestV = v; pick = [a, b]; } }
    }
    e.playMove(pick[0], pick[1]);
    if (e.won && needed == null) needed = e.movesUsed;
  }
  return { won: e.won, needed, score: e.score };
}

/* ---------- 難度設計 ---------- */
// 章內位置 1～20：開頭 1～4 難、5～7 中、8～14 鬆、15～17 中、18～20 難
const posOf = n => (n - 1) % 20 + 1;
function tier(n) { const k = posOf(n); return k <= 4 || k >= 18 ? 2 : k <= 7 || k >= 15 ? 1 : 0; }
// 標籤：第 55 關以後的「難」位置標困難，章首第 1 關與章末第 20 關標超難
function label(n) { if (n < 55 || tier(n) < 2) return 0; const k = posOf(n); return k === 1 || k === 20 ? 2 : 1; }
// 一般玩家目標過關率
function target(n) {
  if (n <= 10) return .95;
  let t = .92 - .15 * (n - 10) / 90;
  t += [.03, -.03, -.07][tier(n)];
  t -= [0, .05, .12][label(n)];
  return Math.max(n <= 20 ? .88 : .55, Math.min(.95, t));
}
// 步數上限：第 1 章寬鬆（到 30 步）；之後中位數約 20，15 步的關最常見
const MOVE_PATTERN = [15, 20, 18, 22, 15, 25, 20, 24, 15, 28, 20, 30, 15, 18, 22, 25, 20, 15, 24, 26];
function moveCap(n) { return n <= 20 ? MAX_MOVES : MOVE_PATTERN[(n * 7) % MOVE_PATTERN.length]; }

/* ---------- 縮小目標量 ---------- */
function shrink(L, ratio, n, step) {
  const g = L.goal;
  if (g.type === 'order') {
    let changed = false;
    g.orders = g.orders.map(o => {
      const m = o.kind === 'color' ? Math.max(10, Math.round(o.n * ratio / 5) * 5) : Math.max(1, Math.round(o.n * ratio));
      if (m < o.n) changed = true;
      return { ...o, n: Math.min(o.n, m) };
    });
    if (changed) return true;
    if (softenBlockers(L, n, step)) return true;
    // 數量已經最少：彩虹糖訂單改成包裝糖、包裝糖改成條紋糖（一般玩家很難在 30 步內湊出來）
    const i = g.orders.findIndex(o => o.kind === 'bomb'), j = g.orders.findIndex(o => o.kind === 'wrapped');
    if (i >= 0 && j < 0) { g.orders[i] = { kind: 'wrapped', n: 1 }; return true; }
    if (j >= 0 && !g.orders.some(o => o.kind === 'striped')) { g.orders[j] = { kind: 'striped', n: 3 }; return true; }
    return false;
  }
  if (g.type === 'ingredients') {
    if (g.count > 1) { g.count--; if (g.maxOnBoard > g.count) g.maxOnBoard = g.count; return true; }
    return softenBlockers(L, n, step);
  }
  if (g.type === 'jelly') {
    const rows = L.layout.map(s => s.split('')), R = rows.length, C = rows[0].length;
    // 先把雙層果凍變單層
    let dbl = 0; rows.forEach(row => row.forEach(ch => { if (ch === 'J') dbl++; }));
    if (dbl) {
      rows.forEach(row => row.forEach((ch, x) => { if (ch === 'J') row[x] = 'j'; }));
      L.layout = rows.map(r => r.join('')); return true;
    }
    // 再拿掉一部分果凍格（左右對稱，從離中心最遠的開始拿）
    const cells = [];
    for (let y = 0; y < R; y++) for (let x = 0; x <= (C - 1) / 2; x++) if ('jk'.includes(rows[y][x])) cells.push([y, x, Math.abs(y - (R - 1) / 2) + Math.abs(x - (C - 1) / 2) + ((y * 7 + x * 3 + n) % 5) * .1]);
    const total = cells.reduce((a, [, x]) => a + (x === C - 1 - x ? 1 : 2), 0);
    const keep = Math.max(4, Math.round(total * ratio));
    if (total <= 4) return softenBlockers(L, n, step);
    cells.sort((a, b) => b[2] - a[2]);
    let left = total;
    for (const [y, x] of cells) {
      if (left <= keep) break;
      const m = C - 1 - x;
      for (const xx of x === m ? [x] : [x, m]) if ('jk'.includes(rows[y][xx])) { rows[y][xx] = rows[y][xx] === 'k' ? 'l' : '.'; left--; }
    }
    L.layout = rows.map(r => r.join(''));
    return true;
  }
  return false;
}
// 目標已經最小還放不進步數：把糖霜降一層、拿掉一半鎖鏈
function softenBlockers(L, n, step) {
  let changed = false;
  L.layout = L.layout.map(row => row.replace(/[GFfl]/g, ch => { changed = true; return { G: 'F', F: 'f', f: '.', l: '.' }[ch]; }));
  return changed;
}

/* ---------- 單關調整 ---------- */
function measureNeed(L, n, q) {
  const need = [];
  for (let s = 0; s < RUNS; s++) { const g = casualGame(L, n * 3000 + s, 150); need.push(g.won ? g.needed : 150); }
  return Math.ceil(quant(need, q));
}
function winRate(L, n) { let w = 0; for (let s = 0; s < RUNS; s++) if (casualGame(L, n * 7000 + s, L.moves).won) w++; return w / RUNS; }

function rebalance(n) {
  const L = JSON.parse(JSON.stringify(levels[n - 1])), q = target(n), cap = moveCap(n);
  delete L.hard;
  if (L.goal.type === 'score') {
    L.moves = Math.max(MIN_MOVES, Math.min(20, cap));
    const sc = []; for (let s = 0; s < RUNS; s++) sc.push(casualGame({ ...L, stars: [1e12, 1e12, 1e12] }, n * 3000 + s, L.moves).score);
    const s1 = r500(quant(sc, 1 - q));
    L.stars = [s1, r500(s1 * 1.75), r500(s1 * 2.5)];
    for (let k = 0; k < 8 && winRate(L, n) < q - .06 && L.stars[0] > 1000; k++) { L.stars[0] -= 500; L.stars = [L.stars[0], r500(L.stars[0] * 1.75), r500(L.stars[0] * 2.5)]; }
  } else {
    L.stars = [1, 1e12, 1e12];
    let need = measureNeed(L, n, q);
    for (let k = 0; k < 12 && need > cap; k++) {
      if (!shrink(L, Math.max(.5, cap / need * .95), n, k)) break;
      need = measureNeed(L, n, q);
    }
    L.moves = Math.max(MIN_MOVES, Math.min(MAX_MOVES, need));
    // 用另一批種子驗證，離目標太遠就微調：太難先加步數（最多 30）、再縮目標；太簡單就減步數（最少 15）
    for (let k = 0; k < 16; k++) {
      const wr = winRate(L, n);
      if (wr < q - .06) {
        if (L.moves < MAX_MOVES) L.moves = Math.min(MAX_MOVES, L.moves + 2);
        else if (!shrink(L, .85, n, 99)) { if (L.moves >= MAX_MOVES + 5) break; L.moves++; }   // 目標已經縮到最小：少數關例外放到 35 步
      }
      else if (wr > q + .1 && L.moves > MIN_MOVES) L.moves--;
      else break;
    }
    // 星級：二星 = 一般玩家過關分數的中位數，一星、三星照 1 : 1.75 : 2.5
    const sc = []; for (let s = 0; s < RUNS; s++) { const g = casualGame(L, n * 9000 + s, L.moves); if (g.won) sc.push(g.score); }
    const s2 = r500(quant(sc.length ? sc : [3500], .5)), s1 = r500(s2 / 1.75);
    L.stars = [s1, r500(s1 * 1.75), r500(s1 * 2.5)];
  }
  if (L.stars[1] <= L.stars[0]) L.stars[1] = L.stars[0] + 500;
  if (L.stars[2] <= L.stars[1]) L.stars[2] = L.stars[1] + 500;
  const lb = label(n); if (lb) L.hard = lb;
  return { L, q, cap };
}

/* ---------- 主程式 ---------- */
const args = process.argv.slice(2), measure = args.includes('--measure');
const nums = args.filter(a => !a.startsWith('--')).map(Number);
const from = nums[0] || 1, to = nums[1] || 100;
const file = path.join(__dirname, '..', 'js/games/match3/levels.js');
let lines = fs.readFileSync(file, 'utf8').split('\r\n');
const TAG = ['', '困難', '超難'];
for (let n = from; n <= to; n++) {
  const t0 = Date.now(), old = levels[n - 1];
  if (measure) { console.log(`L${n} ${old.goal.type.padEnd(11)} moves ${old.moves} stars ${old.stars.join('/')} ${TAG[old.hard || 0]} 一般玩家過關 ${Math.round(winRate(old, n) * 100)}%`); continue; }
  const { L, q } = rebalance(n);
  let w = 0, three = 0;
  for (let s = 0; s < RUNS; s++) { const g = casualGame(L, n * 7000 + s, L.moves); if (g.won) { w++; if (g.score >= L.stars[2]) three++; } }
  console.log(`L${n} ${L.goal.type.padEnd(11)} moves ${old.moves}→${L.moves} stars ${old.stars.join('/')}→${L.stars.join('/')} ${TAG[L.hard || 0]} 過關 ${Math.round(w / RUNS * 100)}%（目標 ${Math.round(q * 100)}%） 三星 ${Math.round(three / RUNS * 100)}% ${Date.now() - t0}ms`);
  const i = lines.findIndex(s => s.startsWith(`  {"id":${n},`));
  if (i < 0) throw new Error('levels.js 找不到第 ' + n + ' 關');
  lines[i] = '  ' + JSON.stringify(L) + (lines[i].endsWith(',') ? ',' : '');
}
if (!measure) { fs.writeFileSync(file, lines.join('\r\n')); console.log('已更新', path.relative(process.cwd(), file)); }
