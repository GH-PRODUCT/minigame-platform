// 讓前面幾關「基本操作就能三星」：node tools/star-levels.js [起始關] [結束關] [--measure] [--rate=0.9]
// 新手模擬：每一步有 60% 機率隨便挑一步可以消的（只有 40% 會想一下），比 ease-levels.js 的一般玩家更弱
// 做法：先確保新手幾乎都能過關（不夠就加步數／降過關分），再把二、三星門檻降到新手 rate（預設 90%）以上能拿到
// 會直接改 js/games/match3/levels.js 裡那幾關的 moves / stars（只降門檻、只加步數，盤面和目標不動）
const fs = require('fs'), path = require('path');
const Match3 = require('../js/games/match3/engine.js');
const levels = require('../js/games/match3/levels.js');
const { goalValue } = require('./gen-levels.js');

const NOVICE = .6;
const RUNS = 60;
const quant = (arr, q) => { const a = [...arr].sort((x, y) => x - y); if (!a.length) return 0; return a[Math.min(a.length - 1, Math.max(0, Math.floor(q * (a.length - 1))))]; };
const floor500 = n => Math.max(500, Math.floor(n / 500) * 500);

function noviceGame(level, seed) {
  const e = new Match3(level, seed);
  const r = Match3.rng(seed * 131 + 17);
  while (!e.over) {
    const moves = e.allMoves(); if (!moves.length) break;
    let pick;
    if (r() < NOVICE) pick = moves[Math.floor(r() * moves.length)];
    else {
      let bestV = -Infinity;
      for (const [a, b] of moves) { const s = e.clone((r() * 2 ** 32) >>> 0); s.playMove(a, b); const v = goalValue(s) + r() * 2; if (v > bestV) { bestV = v; pick = [a, b]; } }
    }
    e.playMove(pick[0], pick[1]);
  }
  return { won: e.won, score: e.score };
}
const play = (L, base) => { const g = []; for (let s = 0; s < RUNS; s++) g.push(noviceGame(L, base + s)); return g; };
const stats = (L, games) => {
  const win = games.filter(g => g.won).length / games.length;
  const three = games.filter(g => g.won && g.score >= L.stars[2]).length / games.length;
  return { win, three };
};

const args = process.argv.slice(2), measure = args.includes('--measure');
const rateArg = args.find(a => a.startsWith('--rate=')), RATE = rateArg ? +rateArg.slice(7) : .9;
const nums = args.filter(a => !a.startsWith('--')).map(Number);
const from = nums[0] || 1, to = nums[1] || 20;
const file = path.join(__dirname, '..', 'js/games/match3/levels.js');
let src = fs.readFileSync(file, 'utf8');

for (let n = from; n <= to; n++) {
  const L = { ...levels[n - 1], stars: levels[n - 1].stars.slice() }, before = { moves: L.moves, stars: L.stars.slice() };
  if (measure) {
    const st = stats(L, play(L, n * 50000 + 777));
    console.log(`L${n} ${L.goal.type.padEnd(11)} moves ${L.moves} stars ${L.stars.join('/')}  新手過關 ${Math.round(st.win * 100)}%  三星 ${Math.round(st.three * 100)}%`);
    continue;
  }
  // 1) 新手過關率拉到 95% 以上（步數最多加到原本的 1.6 倍、不超過 60 步，免得一關拖太久）
  const maxMoves = Math.min(60, Math.round(L.moves * 1.6));
  for (let k = 0; k < 20; k++) {
    const st = stats(L, play(L, n * 40000));
    if (st.win >= .95) break;
    if (L.goal.type === 'score') { if (L.stars[0] <= 1000) break; L.stars[0] = floor500(L.stars[0] - 500); }
    else { if (L.moves >= maxMoves) break; L.moves = Math.min(maxMoves, L.moves + 2); }
  }
  // 2) 三星門檻 = 新手分數的 (1-RATE) 分位數再保守一點；二星放在一星和三星中間
  const games = play(L, n * 40000 + 1000);
  // 用過關那幾局的分數算：要讓全部的 RATE 拿三星，過關局裡要有 RATE/過關率 拿到；過關率不夠就等於「過關就三星」
  const won = games.filter(g => g.won).map(g => g.score), wr = won.length / games.length;
  let s3 = Math.min(L.stars[2], floor500(wr > RATE ? quant(won, (1 - RATE / wr) * .6) : Math.min(...won)));
  if (L.goal.type === 'score') {
    s3 = Math.max(s3, L.stars[0] + 1000);
    L.stars[1] = Math.min(L.stars[1], floor500((L.stars[0] + s3) / 2));
    if (L.stars[1] <= L.stars[0]) L.stars[1] = L.stars[0] + 500;
    L.stars[2] = Math.max(s3, L.stars[1] + 500);
  } else {
    L.stars[2] = s3;
    L.stars[1] = Math.min(L.stars[1], floor500(s3 * .6));
    L.stars[0] = Math.min(L.stars[0], floor500(s3 * .25));
    if (L.stars[1] <= L.stars[0]) L.stars[1] = L.stars[0] + 500;
    if (L.stars[2] <= L.stars[1]) L.stars[2] = L.stars[1] + 500;
  }
  // 3) 用另一批種子驗證
  const st = stats(L, play(L, n * 50000 + 777));
  console.log(`L${n} ${L.goal.type.padEnd(11)} moves ${before.moves}→${L.moves} stars ${before.stars.join('/')}→${L.stars.join('/')}  新手過關 ${Math.round(st.win * 100)}%  三星 ${Math.round(st.three * 100)}%`);
  // 只換這一關那一行的 moves / stars，其他字元（含換行）不動
  const re = new RegExp(`(\\{"id":${n},"colors":\\d+,"moves":)\\d+(,"goal":.*?,"stars":)\\[[\\d,]+\\]`);
  if (!re.test(src)) throw new Error('levels.js 找不到第 ' + n + ' 關');
  src = src.replace(re, `$1${L.moves}$2[${L.stars.join(',')}]`);
}
if (!measure) { fs.writeFileSync(file, src); console.log('已更新', path.relative(process.cwd(), file)); }
