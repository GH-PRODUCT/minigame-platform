#!/usr/bin/env node
// 查看素材資訊：圖片的尺寸、是否透明；音檔的長度、音量。
// 用來取代 ffprobe／identify 這類指令（那些不在機器人白名單裡，會一直跳審批）。
//
// 用法（在專案根目錄）：
//   node tools/asset-info.mjs .inbox/123/song.mp3
//   node tools/asset-info.mjs assets/candy/candy/candy_blue.png .inbox/123/new.png   （可以一次給多個）

import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

const files = process.argv.slice(2);
if (files.length === 0) {
  console.error('用法：node tools/asset-info.mjs <檔案> [更多檔案…]');
  process.exit(1);
}

const IMG = ['.png', '.jpg', '.jpeg', '.webp', '.gif'];
const AUD = ['.mp3', '.wav', '.ogg', '.m4a', '.flac', '.aac'];
const kb = (n) => `${Math.max(1, Math.round(n / 1024))} KB`;
let sharp, ffmpeg;

for (const f of files) {
  const p = path.resolve(process.cwd(), f);
  if (!fs.existsSync(p)) { console.log(`✗ ${f}：找不到檔案`); continue; }
  const ext = path.extname(p).toLowerCase();
  const size = kb(fs.statSync(p).size);

  if (IMG.includes(ext)) {
    if (!sharp) {
      try { sharp = (await import('sharp')).default; } catch { console.log('✗ 找不到 sharp，請先 npm install'); process.exit(2); }
    }
    const m = await sharp(p).metadata();
    let opaque = '';
    if (m.hasAlpha) {
      const { channels } = await sharp(p).stats();
      opaque = channels[3]?.min === 255 ? '（有透明通道，但其實沒有透明的地方）' : '（有透明背景）';
    }
    console.log(`${f}：圖片 ${m.width}x${m.height}，${m.format}，${size}${m.hasAlpha ? opaque : '（沒有透明背景）'}`);
  } else if (AUD.includes(ext)) {
    if (!ffmpeg) {
      try { ffmpeg = (await import('ffmpeg-static')).default; } catch { /* 下面檢查 */ }
      if (!ffmpeg || !fs.existsSync(ffmpeg)) { console.log('✗ 找不到 ffmpeg，請先 npm install'); process.exit(2); }
    }
    const r = spawnSync(ffmpeg, ['-hide_banner', '-i', p, '-af', 'volumedetect', '-f', 'null', '-'], { encoding: 'utf8' });
    const err = r.stderr || '';
    const dur = /Duration: (\d+):(\d+):([\d.]+)/.exec(err);
    const secs = dur ? (+dur[1] * 3600 + +dur[2] * 60 + +dur[3]).toFixed(1) : '?';
    const br = /bitrate: (\d+) kb\/s/.exec(err)?.[1];
    const hz = /(\d+) Hz/.exec(err)?.[1];
    const mean = /mean_volume: (-?[\d.]+) dB/.exec(err)?.[1];
    const peak = /max_volume: (-?[\d.]+) dB/.exec(err)?.[1];
    console.log(`${f}：音檔 ${secs} 秒，${br ? br + ' kbps，' : ''}${hz ? hz + ' Hz，' : ''}平均音量 ${mean ?? '?'} dB、最大 ${peak ?? '?'} dB，${size}`);
  } else {
    console.log(`${f}：${ext || '沒有副檔名'}，${size}（不是圖片或音檔）`);
  }
}
