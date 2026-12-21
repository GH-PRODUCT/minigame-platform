// 甜心消消樂：音效（用瀏覽器 Web Audio 即時合成，不需要音效檔）
// 想換成正式音效檔：把檔案放進 assets/candy/sfx/，再把檔名填進下面 FILES（例如 pop: 'pop.mp3'），有填的就改播檔案
// 背景音樂：依畫面換曲子（見下面 TRACKS）；只在甜心消消樂頁面播放，換畫面時淡出淡入
// 音樂和音效各有開關，設定記在瀏覽器
const Match3Sfx = (() => {
  const BASE = 'assets/candy/sfx/';
  const FILES = {
    // hammer: 'hammer.mp3', swap: 'swap.mp3', bad: 'bad.mp3', pop: 'pop.mp3', special: 'special.mp3', stripe: 'stripe.mp3', wrap: 'wrap.mp3',
    // bomb: 'bomb.mp3', ice: 'ice.mp3', lock: 'lock.mp3', jelly: 'jelly.mp3', collect: 'collect.mp3', cheer: 'cheer.mp3',
    // shuffle: 'shuffle.mp3', rush: 'rush.mp3', win: 'win.mp3', lose: 'lose.mp3', star: 'star.mp3', click: 'click.mp3'
  };
  // 背景音樂曲目：file 音檔、title 歌名、credit 作曲資訊、cover 封面（有 title 的會在畫面角落顯示歌曲資訊）
  // 換曲子：用匯入工具放新檔案，再改這裡；哪個畫面播哪首在 match3.js 的 trackFor()
  const TRACKS = {
    menu: { file: 'bgm_menu.mp3', title: 'Sugar Crystal Garden Loop', credit: 'Music generated with ACE-Step AI', cover: 'bgm_menu.jpg' },  // 開始畫面、關卡地圖
    ch1:  { file: 'bgm_ch1.mp3', title: 'Berry Sweet Village Loop', credit: 'Music generated with ACE-Step AI', cover: 'bgm_ch1.jpg' },    // 第 1 章（1–20 關）遊戲中
    main: { file: 'bgm.mp3' }                                                                                                              // 其他關卡（原本的曲子，32 秒循環）
  };
  const BGM_VOL = .5;
  const KEY = 'mgp_m3_sound', KEY_MUSIC = 'mgp_m3_music';

  let ctx = null, master = null, on = true, music = true, active = false;
  let track = 'menu', bgm = null;                     // bgm = 正在播的 { src, gain, track }
  const songs = {}, loading = {};                     // 已解碼的曲子 { buf, loopStart, loopEnd }
  try { on = localStorage.getItem(KEY) !== 'off'; music = localStorage.getItem(KEY_MUSIC) !== 'off'; } catch {}
  const buffers = {};

  function ensure() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null;
      ctx = new AC(); master = ctx.createGain(); master.gain.value = .55;
      const comp = ctx.createDynamicsCompressor(); master.connect(comp); comp.connect(ctx.destination);
      for (const [k, f] of Object.entries(FILES)) fetch(BASE + f).then(r => r.ok ? r.arrayBuffer() : Promise.reject()).then(b => ctx.decodeAudioData(b)).then(buf => { buffers[k] = buf; }).catch(() => {});
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }
  // 瀏覽器規定要使用者先點過畫面才能出聲
  ['pointerdown', 'keydown'].forEach(e => window.addEventListener(e, () => { if (on || (music && active)) { ensure(); startBgm(); } }, { capture: true }));
  // 切到別的分頁時暫停，回來再繼續
  document.addEventListener('visibilitychange', () => { if (!ctx) return; if (document.hidden) ctx.suspend(); else if (on || (music && active)) ctx.resume(); });

  /* ---------- 合成用的小工具 ---------- */
  function tone(freq, t0, dur, { type = 'sine', vol = .3, to = null, attack = .005, curve = 'exp' } = {}) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t0);
    if (to) (curve === 'lin' ? o.frequency.linearRampToValueAtTime(to, t0 + dur) : o.frequency.exponentialRampToValueAtTime(to, t0 + dur));
    g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(vol, t0 + attack); g.gain.exponentialRampToValueAtTime(.0001, t0 + dur);
    o.connect(g); g.connect(master); o.start(t0); o.stop(t0 + dur + .02);
  }
  let noiseBuf = null;
  function noise(t0, dur, { vol = .3, freq = 1200, to = null, q = 1, type = 'bandpass' } = {}) {
    if (!noiseBuf) { noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = noiseBuf; f.type = type; f.Q.value = q; f.frequency.setValueAtTime(freq, t0);
    if (to) f.frequency.exponentialRampToValueAtTime(to, t0 + dur);
    g.gain.setValueAtTime(vol, t0); g.gain.exponentialRampToValueAtTime(.0001, t0 + dur);
    s.connect(f); f.connect(g); g.connect(master); s.start(t0); s.stop(t0 + dur + .02);
  }
  const NOTE = n => 440 * Math.pow(2, (n - 69) / 12);       // MIDI 音高 → 頻率
  const SCALE = [72, 74, 76, 79, 81, 84, 86, 88, 91, 93];   // C 大調五聲音階，連鎖越多越高

  const SYNTH = {
    hammer(t) { tone(420, t, .12, { type: 'square', vol: .12, to: 160 }); noise(t, .12, { vol: .4, freq: 700, to: 250, type: 'lowpass' }); tone(110, t, .25, { type: 'sine', vol: .45, to: 55 }); },
        click(t) { tone(880, t, .06, { type: 'triangle', vol: .18 }); },
    swap(t) { tone(520, t, .09, { type: 'sine', vol: .2, to: 700 }); },
    bad(t) { tone(300, t, .09, { type: 'square', vol: .08, to: 220 }); tone(240, t + .09, .12, { type: 'square', vol: .08, to: 180 }); },
    pop(t, lv = 0) {                                          // lv：第幾次連鎖
      const f = NOTE(SCALE[Math.min(SCALE.length - 1, lv)]);
      tone(f, t, .16, { type: 'triangle', vol: .32 }); tone(f * 2, t, .08, { type: 'sine', vol: .12 });
      noise(t, .05, { vol: .12, freq: 3000, q: .8 });
    },
    special(t) { [0, 4, 7, 12].forEach((s, k) => tone(NOTE(79 + s), t + k * .05, .18, { type: 'triangle', vol: .2 })); },
    stripe(t) { noise(t, .32, { vol: .35, freq: 600, to: 6000, q: 2 }); tone(300, t, .3, { type: 'sawtooth', vol: .08, to: 1800 }); },
    wrap(t) { tone(160, t, .35, { type: 'sine', vol: .55, to: 50 }); noise(t, .3, { vol: .4, freq: 900, to: 200, type: 'lowpass' }); },
    bomb(t) { for (let k = 0; k < 10; k++) tone(NOTE(76 + (k * 5) % 24), t + k * .035, .22, { type: 'triangle', vol: .15 }); noise(t, .5, { vol: .2, freq: 5000, to: 9000, q: 3 }); },
    ice(t) { for (let k = 0; k < 4; k++) tone(2400 + Math.random() * 1600, t + k * .025, .07, { type: 'square', vol: .05 }); noise(t, .09, { vol: .2, freq: 4500, q: 4 }); },
    lock(t) { tone(1300, t, .05, { type: 'square', vol: .08 }); tone(900, t + .05, .1, { type: 'square', vol: .07 }); },
    jelly(t) { tone(240, t, .14, { type: 'sine', vol: .25, to: 420 }); },
    collect(t) { [72, 76, 79, 84].forEach((n, k) => tone(NOTE(n), t + k * .07, .2, { type: 'square', vol: .1 })); },
    cheer(t) { [79, 84, 88].forEach((n, k) => tone(NOTE(n), t + k * .06, .25, { type: 'triangle', vol: .2 })); },
    shuffle(t) { for (let k = 0; k < 8; k++) noise(t + k * .04, .05, { vol: .15, freq: 1500 + k * 300, q: 3 }); },
    rush(t) { [72, 76, 79, 84, 88, 91].forEach((n, k) => tone(NOTE(n), t + k * .06, .3, { type: 'triangle', vol: .2 })); },
    win(t) { [[72, 0], [76, .12], [79, .24], [84, .36]].forEach(([n, d]) => tone(NOTE(n), t + d, .3, { type: 'triangle', vol: .25 })); [84, 88, 91].forEach(n => tone(NOTE(n), t + .5, .7, { type: 'sine', vol: .14 })); },
    lose(t) { [[67, 0], [63, .2], [60, .4]].forEach(([n, d]) => tone(NOTE(n), t + d, .35, { type: 'triangle', vol: .2 })); },
    star(t, k = 0) { tone(NOTE(84 + k * 4), t, .25, { type: 'triangle', vol: .25 }); tone(NOTE(96 + k * 4), t, .12, { type: 'sine', vol: .1 }); }
  };

  const last = {};
  function play(name, arg) {
    if (!on || !ensure()) return;
    const now = ctx.currentTime;
    if (last[name] && now - last[name] < .03) return;       // 同一個音效太密集時合併
    last[name] = now;
    if (buffers[name]) { const s = ctx.createBufferSource(); s.buffer = buffers[name]; s.connect(master); s.start(now); return; }
    SYNTH[name]?.(now + .005, arg);
  }

  /* ---------- 背景音樂（用 Web Audio 播放，循環接縫不會有空白） ---------- */
  function loadSong(t) {
    if (songs[t] || loading[t] || !TRACKS[t]) return loading[t];
    loading[t] = fetch(BASE + TRACKS[t].file).then(r => r.ok ? r.arrayBuffer() : Promise.reject(r.status)).then(b => ctx.decodeAudioData(b)).then(buf => {
      // MP3 解碼後頭尾可能多出一小段靜音，找出真正的開頭和結尾當循環點
      const d = buf.getChannelData(0), sr = buf.sampleRate, lim = Math.min(d.length, sr * .2);
      let a = 0; while (a < lim && Math.abs(d[a]) < 1e-4) a++;
      let z = d.length - 1; while (z > d.length - lim && Math.abs(d[z]) < 1e-4) z--;
      songs[t] = { buf, loopStart: a / sr, loopEnd: (z + 1) / sr };
    }).catch(() => { loading[t] = null; });
    return loading[t];
  }
  function startBgm() {
    if (!TRACKS[track] || !music || !active || !ensure() || bgm) return;
    const want = track;
    loadSong(want)?.then(() => {
      const s = songs[want];
      if (!s || !music || !active || bgm || track !== want) return;
      const src = ctx.createBufferSource(), gain = ctx.createGain();
      src.buffer = s.buf; src.loop = true; src.loopStart = s.loopStart; src.loopEnd = s.loopEnd;
      src.connect(gain); gain.connect(ctx.destination);
      const t = ctx.currentTime; gain.gain.setValueAtTime(0, t); gain.gain.linearRampToValueAtTime(BGM_VOL, t + 1.2);
      src.start(t, s.loopStart);
      bgm = { src, gain, track: want };
    });
  }
  function stopBgm() {
    if (!bgm) return;
    const { src, gain } = bgm, t = ctx.currentTime; bgm = null;
    gain.gain.cancelScheduledValues(t); gain.gain.setValueAtTime(gain.gain.value, t); gain.gain.linearRampToValueAtTime(0, t + .4);
    src.stop(t + .45);
  }
  // 換畫面時呼叫：曲子不同才淡出舊的、淡入新的；同一首就繼續播
  function setTrack(t) {
    if (!TRACKS[t] || t === track) return;
    track = t;
    if (bgm && bgm.track !== t) stopBgm();
    if (ctx && ctx.state === 'running') startBgm();
  }
  // 進出甜心消消樂頁面時呼叫：只有在遊戲頁面才放音樂
  function enter(t) { if (t) setTrack(t); active = true; if (ctx && ctx.state === 'running') startBgm(); }
  function leave() { active = false; stopBgm(); }
  const trackInfo = t => { const i = TRACKS[t]; return i && i.title ? { title: i.title, credit: i.credit || '', cover: i.cover ? BASE + i.cover : '' } : null; };

  function setOn(v) { on = v; try { localStorage.setItem(KEY, v ? 'on' : 'off'); } catch {} if (v) ensure(); }
  function setMusic(v) { music = v; try { localStorage.setItem(KEY_MUSIC, v ? 'on' : 'off'); } catch {} if (v) startBgm(); else stopBgm(); }
  return {
    play, isOn: () => on, setOn, toggle: () => setOn(!on),
    musicOn: () => music, setMusic, toggleMusic: () => setMusic(!music), hasMusic: () => Object.keys(TRACKS).length > 0,
    enter, leave, startBgm, stopBgm, setTrack, trackInfo, musicPlaying: () => !!bgm,
    current: () => ({ track, playing: bgm ? bgm.track : null, active })   // 自動測試用
  };
})();
