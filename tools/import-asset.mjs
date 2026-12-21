#!/usr/bin/env node
// 素材匯入：把使用者丟來的圖片／音檔整理好放進 assets/。
// 通常用來處理 Discord 附件（機器人會先存到 .inbox/）。
//
// 用法（在專案根目錄）：
//   node tools/import-asset.mjs <來源檔> <目的地> [選項]
//
// 圖片（png / jpg / webp / gif → png 或 jpg）
//   node tools/import-asset.mjs .inbox/123/new.png assets/candy/candy/candy_blue.png
//     → 目的地已經有圖時，自動裁掉透明邊、縮成跟舊圖一樣大（保持比例，不足處留透明）
//   --size=寬x高     指定尺寸，例如 --size=192x192
//   --width=寬       只指定寬度，高度照比例
//   --cover          填滿尺寸、多的裁掉（背景圖用；預設是完整放進去）
//   --no-trim        不要裁透明邊
//
// 音檔（mp3 / wav / ogg / m4a / flac → mp3 或 ogg）
//   node tools/import-asset.mjs .inbox/123/bgm.wav assets/candy/sfx/bgm.mp3
//     → 轉成 44.1kHz、128kbps，並把音量調成一致（約 -16 LUFS）
//   --volume=-3      在一致化之後再加減音量（dB）
//   --trim-silence   去掉開頭的靜音
//   --max=30         最多保留幾秒
//   --sfx            短音效模式：音量標準稍大聲（-14 LUFS），並去掉開頭靜音
//
// 目的地必須在 assets/ 底下，檔名要英文。原檔不會被改動。

import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

const ROOT = process.cwd();
const args = process.argv.slice(2);
const flag = (name) => {
  const hit = args.find((a) => a === `--${name}` || a.startsWith(`--${name}=`));
  if (!hit) return undefined;
  return hit.includes('=') ? hit.split('=').slice(1).join('=') : true;
};
const [src, dest] = args.filter((a) => !a.startsWith('--'));

function fail(msg) { console.error(`✗ ${msg}`); process.exit(1); }

if (!src || !dest) fail('用法：node tools/import-asset.mjs <來源檔> <目的地> [選項]（說明見檔案開頭）');
const srcPath = path.resolve(ROOT, src);
const destPath = path.resolve(ROOT, dest);
if (!fs.existsSync(srcPath)) fail(`找不到來源檔：${src}`);
const rel = path.relative(ROOT, destPath).split(path.sep).join('/');
if (!rel.startsWith('assets/')) fail(`目的地必須在 assets/ 底下：${dest}`);
if (!/^[A-Za-z0-9._\/-]+$/.test(rel)) fail(`目的地檔名只能用英文、數字、底線、連字號：${rel}`);

const IMG_IN = ['.png', '.jpg', '.jpeg', '.webp', '.gif'];
const IMG_OUT = ['.png', '.jpg', '.jpeg', '.webp'];
const AUD_IN = ['.mp3', '.wav', '.ogg', '.m4a', '.flac', '.aac'];
const AUD_OUT = ['.mp3', '.ogg'];
const inExt = path.extname(srcPath).toLowerCase();
const outExt = path.extname(destPath).toLowerCase();
const kb = (n) => `${Math.max(1, Math.round(n / 1024))} KB`;
const existed = fs.existsSync(destPath);

fs.mkdirSync(path.dirname(destPath), { recursive: true });

if (IMG_IN.includes(inExt)) {
  if (!IMG_OUT.includes(outExt)) fail(`圖片的目的地要是 ${IMG_OUT.join(' / ')}`);
  let sharp;
  try { sharp = (await import('sharp')).default; } catch { fail('找不到 sharp。請在專案根目錄先執行：npm install'); }

  const input = await fs.promises.readFile(srcPath);
  const meta = await sharp(input).metadata();
  let img = sharp(input, { animated: false });

  // 有透明度就裁掉透明邊
  if (meta.hasAlpha && !flag('no-trim')) img = sharp(await img.trim({ background: { r: 0, g: 0, b: 0, alpha: 0 }, threshold: 1 }).toBuffer());

  // 決定尺寸：--size > --width > 目的地舊圖
  let width, height;
  if (flag('size')) {
    const m = /^(\d+)x(\d+)$/i.exec(String(flag('size')));
    if (!m) fail('--size 格式要像 192x192');
    width = +m[1]; height = +m[2];
  } else if (flag('width')) {
    width = Number(flag('width'));
  } else if (existed) {
    const old = await sharp(await fs.promises.readFile(destPath)).metadata();
    width = old.width; height = old.height;
  }
  if (width) {
    const keepAlpha = outExt === '.png' || outExt === '.webp';
    img = img.resize({
      width, height,
      fit: flag('cover') ? 'cover' : 'contain',
      background: keepAlpha ? { r: 0, g: 0, b: 0, alpha: 0 } : { r: 255, g: 255, b: 255, alpha: 1 },
      withoutEnlargement: false,
    });
  }
  if (outExt === '.png') img = img.png({ compressionLevel: 9, palette: false });
  else if (outExt === '.webp') img = img.webp({ quality: 85 });
  else img = img.flatten({ background: '#ffffff' }).jpeg({ quality: 85, mozjpeg: true });

  const out = await img.toBuffer({ resolveWithObject: true });
  await fs.promises.writeFile(destPath, out.data);
  console.log(`✓ 圖片 ${src}（${meta.width}x${meta.height}${meta.hasAlpha ? '，有透明' : '，沒有透明'}）`);
  console.log(`  → ${rel}（${out.info.width}x${out.info.height}，${kb(out.data.length)}）${existed ? '，已覆蓋舊檔' : '，新檔'}`);
  if (!meta.hasAlpha && outExt === '.png') console.log('  提醒：來源圖沒有透明背景。如果這是角色或道具圖，請使用者提供去背版本。');
} else if (AUD_IN.includes(inExt)) {
  if (!AUD_OUT.includes(outExt)) fail(`音檔的目的地要是 ${AUD_OUT.join(' / ')}`);
  let ffmpeg;
  try { ffmpeg = (await import('ffmpeg-static')).default; } catch { /* 下面檢查 */ }
  if (!ffmpeg || !fs.existsSync(ffmpeg)) fail('找不到 ffmpeg。請在專案根目錄先執行：npm install');

  const sfx = !!flag('sfx');
  const filters = [];
  if (flag('trim-silence') || sfx) filters.push('silenceremove=start_periods=1:start_threshold=-50dB');
  filters.push(`loudnorm=I=${sfx ? -14 : -16}:TP=-1.5:LRA=11`);
  if (flag('volume') !== undefined) filters.push(`volume=${Number(flag('volume'))}dB`);
  const cmd = ['-hide_banner', '-y', '-i', srcPath, '-vn', '-af', filters.join(','), '-ar', '44100', '-ac', '2'];
  if (flag('max')) cmd.push('-t', String(Number(flag('max'))));
  if (outExt === '.mp3') cmd.push('-c:a', 'libmp3lame', '-b:a', '128k');
  else cmd.push('-c:a', 'libvorbis', '-q:a', '5');
  const tmp = destPath + '.tmp' + outExt;
  cmd.push(tmp);
  const r = spawnSync(ffmpeg, cmd, { encoding: 'utf8' });
  if (r.status !== 0) { try { fs.unlinkSync(tmp); } catch {} fail(`轉檔失敗：\n${(r.stderr || '').split('\n').slice(-6).join('\n')}`); }
  fs.renameSync(tmp, destPath);
  const probe = spawnSync(ffmpeg, ['-hide_banner', '-i', destPath], { encoding: 'utf8' });
  const dur = /Duration: (\d+):(\d+):([\d.]+)/.exec(probe.stderr || '');
  const secs = dur ? (+dur[1] * 3600 + +dur[2] * 60 + +dur[3]).toFixed(1) : '?';
  console.log(`✓ 音檔 ${src}（${kb(fs.statSync(srcPath).size)}）`);
  console.log(`  → ${rel}（${secs} 秒，${kb(fs.statSync(destPath).size)}，音量已一致化${sfx ? '，短音效模式' : ''}）${existed ? '，已覆蓋舊檔' : '，新檔'}`);
} else {
  fail(`不支援的檔案類型：${inExt || '（沒有副檔名）'}。圖片支援 ${IMG_IN.join(' ')}；音檔支援 ${AUD_IN.join(' ')}`);
}
