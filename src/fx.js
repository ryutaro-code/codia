// 演出・効果音・BGM。ゲームの決まり（HP・レベル）には触れない。
// 音は Web Audio（ブラウザで音を作る仕組み）で鳴らすので、音のファイルは要らない。
// 音の設定は進み具合とは別に、この端末の localStorage に置く（最初はどちらもオフ）。

const AUDIO_KEY = 'learning-rpg-audio';
const OLD_KEY = 'learning-rpg-sound'; // 12/1 版の「音あり／なし」
const settings = { se: false, bgm: false, seVol: 0.8, bgmVol: 0.5 };
try {
  const saved = JSON.parse(window.localStorage.getItem(AUDIO_KEY) ?? 'null');
  if (saved && typeof saved === 'object') Object.assign(settings, saved);
  else if (window.localStorage.getItem(OLD_KEY) === 'on') settings.se = true;
} catch { /* 使えなければ既定のまま */ }

let ac = null;
const buses = { se: null, bgm: null };

export const audioSettings = () => ({ ...settings });
export const isSoundOn = () => settings.se;

/**
 * 設定を変える。ボタンを押したとき（ユーザー操作の中）に呼ぶ。
 * ブラウザは、利用者が操作した後でないと音を出さない
 */
export function setAudio(patch) {
  Object.assign(settings, patch);
  try { window.localStorage.setItem(AUDIO_KEY, JSON.stringify(settings)); } catch { /* 保存できなくても今回は効く */ }
  const a = ctx();
  if (!a) return;
  buses.se.gain.setTargetAtTime(settings.seVol, a.currentTime, 0.05);
  buses.bgm.gain.setTargetAtTime(settings.bgm ? settings.bgmVol : 0, a.currentTime, 0.2);
  if (settings.bgm) startBgm(); else stopBgm();
}
/** 12/1 版との互換：効果音だけのオン・オフ */
export function setSound(on) { setAudio({ se: on }); if (on) play('select'); }

function ctx() {
  if (!ac) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ac = new AC();
    buses.se = ac.createGain();
    buses.se.gain.value = settings.seVol;
    buses.bgm = ac.createGain();
    buses.bgm.gain.value = settings.bgm ? settings.bgmVol : 0;
    buses.se.connect(ac.destination);
    buses.bgm.connect(ac.destination);
  }
  if (ac.state === 'suspended') ac.resume();
  return ac;
}

// BGM がオンのまま開き直したときは、最初のタップで鳴らし始める
window.addEventListener('pointerdown', () => { if (settings.bgm) { ctx(); startBgm(); } }, { once: true });
// 画面を離れたら止め、戻ったら続きから
document.addEventListener('visibilitychange', () => {
  if (!ac) return;
  if (document.hidden) ac.suspend(); else if (settings.se || settings.bgm) ac.resume();
});

// 1音：周波数・始まり（秒）・長さ・波の形・音量
function tone(a, freq, at, dur, type = 'square', vol = 0.08, slideTo = null, out = buses.se, abs = false) {
  const o = a.createOscillator();
  const g = a.createGain();
  const t = abs ? at : a.currentTime + at;
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(out);
  o.start(t);
  o.stop(t + dur + 0.02);
}

// 雑音（ノイズ）を、決まった高さの帯だけ通して鳴らす。金属がぶつかる音や、カチッという音になる
function noise(a, at, dur, freq, q = 1, vol = 0.2, type = 'bandpass', out = buses.se, abs = false) {
  const len = Math.max(1, Math.floor(a.sampleRate * dur));
  const buf = a.createBuffer(1, len, a.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
  const src = a.createBufferSource();
  src.buffer = buf;
  const f = a.createBiquadFilter();
  f.type = type;
  f.frequency.value = freq;
  f.Q.value = q;
  const g = a.createGain();
  const t = abs ? at : a.currentTime + at;
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(f).connect(g).connect(out);
  src.start(t);
  src.stop(t + dur + 0.02);
}

// 歯車が回るカチカチ音。間隔をだんだん短くすると「回りだす」感じになる
function ratchet(a, at, count, gap, shrink = 0.85) {
  let t = at;
  for (let i = 0; i < count; i++) {
    noise(a, t, 0.025, 3200, 4, 0.25);
    tone(a, 1600, t, 0.02, 'square', 0.03);
    t += gap;
    gap *= shrink;
  }
  return t;
}

/** 効果音を鳴らす（古代機械の音） */
export function play(name) {
  if (!settings.se) return;
  const a = ctx();
  if (!a) return;
  switch (name) {
    case 'select': // 継電器（リレー）のカチッ
      noise(a, 0, 0.03, 2500, 3, 0.3);
      break;
    case 'hit': // 金属を打つ音：ガン＋キーン
      noise(a, 0, 0.09, 1800, 6, 0.35);
      tone(a, 900, 0, 0.06, 'square', 0.05, 450);
      tone(a, 2640, 0.01, 0.25, 'triangle', 0.04);
      tone(a, 3960, 0.01, 0.18, 'sine', 0.02);
      break;
    case 'miss': // 出力が落ちる音：ウゥーン…
      tone(a, 320, 0, 0.45, 'sawtooth', 0.05, 55);
      noise(a, 0, 0.2, 400, 1, 0.12, 'lowpass');
      break;
    case 'win': { // 機械が鎮まる：歯車が止まり、蒸気が抜け、低い音で落ち着く
      const t = ratchet(a, 0, 6, 0.05, 1.2);
      noise(a, t, 0.5, 5000, 0.7, 0.12, 'highpass');
      tone(a, 220, t, 0.6, 'sawtooth', 0.04, 70);
      tone(a, 1320, t + 0.35, 0.5, 'triangle', 0.05);
      break;
    }
    case 'clear': // 施設の修復（章のクリア）：パオーンと伸びる、奥行きのある電子音
      clearSound(a);
      break;
    case 'levelup': { // 施設の再起動：歯車が回りだし、うなりが上がり、ベルが鳴る
      const t = ratchet(a, 0, 8, 0.09, 0.82);
      tone(a, 70, 0, t + 0.2, 'sawtooth', 0.035, 200);
      tone(a, 1046, t, 0.5, 'triangle', 0.07);
      tone(a, 1568, t + 0.12, 0.6, 'triangle', 0.06);
      break;
    }
    default:
  }
}

const reduced = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

/**
 * 画面いっぱいのカットイン（演出）。タップで飛ばせる。ms 後に自動で消える。
 * kind: 'win' | 'levelup'
 */
export function cutin(text, kind, ms = 1100, sub = '') {
  document.querySelector('.cutin')?.remove();
  const el = document.createElement('div');
  el.className = `cutin ${kind}${reduced() ? ' still' : ''}`;
  el.setAttribute('role', 'status');
  const t = document.createElement('p');
  t.className = 'cutin-text';
  t.textContent = text;
  el.append(t);
  if (sub) {
    const s = document.createElement('p');
    s.className = 'cutin-sub';
    s.textContent = sub;
    el.append(s);
  }
  const done = () => el.remove();
  el.addEventListener('click', done);
  document.body.append(el);
  setTimeout(done, ms);
}

/* ───────── BGM（オリジナル曲。音のファイルは使わず、その場で鳴らす） ───────── */
const hz = (n) => 440 * 2 ** ((n - 69) / 12);

// 街の曲：Dマイナーの4小節（Dm → B♭ → F → C）をくり返す。8分音符で1小節8歩
const CITY = {
  bpm: 76, stepsPerBeat: 2, length: 32,
  chords: [[50, 53, 57], [46, 50, 53], [53, 57, 60], [48, 52, 55]],
  play(a, step, t, dur) {
    const bar = Math.floor(step / 8);
    const s = step % 8;
    const ch = this.chords[bar];
    const out = buses.bgm;
    if (s === 0) {
      ch.forEach((n) => tone(a, hz(n), t, dur * 8, 'sine', 0.022, null, out, true));
      tone(a, hz(ch[0] - 12), t, dur * 4, 'triangle', 0.05, null, out, true);
      if (bar % 2 === 0) tone(a, hz(ch[2] + 24), t, dur * 6, 'sine', 0.018, null, out, true);
    }
    const arp = [ch[0] + 12, ch[1] + 12, ch[2] + 12, ch[0] + 24, ch[2] + 12, ch[1] + 12, ch[0] + 12, ch[2]];
    tone(a, hz(arp[s]), t, dur * 0.9, 'triangle', 0.028, null, out, true);
    if (s === 2 || s === 6) noise(a, t, 0.03, 7000, 1, 0.05, 'highpass', out, true);
    if (s === 4 && bar % 2 === 1) noise(a, t, 0.06, 1800, 6, 0.06, 'bandpass', out, true);
  },
};

// バトルの曲：Eマイナーの4小節（Em → C → D → B）。16分音符で1小節16歩
const LEAD = [
  [76, null, 79, null, 83, null, 81, 79],
  [76, null, null, null, 79, null, 76, 74],
  [78, null, 81, null, 86, null, 84, 83],
  [75, null, 78, null, 83, null, 81, 78],
];
const BATTLE = {
  bpm: 132, stepsPerBeat: 4, length: 64,
  roots: [40, 36, 38, 35],
  play(a, step, t, dur) {
    const bar = Math.floor(step / 16);
    const s = step % 16;
    const r = this.roots[bar];
    const out = buses.bgm;
    const bass = [0, null, 12, null, 0, 0, 12, null, 0, null, 12, null, 7, null, 12, null][s];
    if (bass !== null) tone(a, hz(r + bass), t, dur * 0.9, 'square', 0.03, null, out, true);
    if (s % 4 === 0) tone(a, 150, t, 0.12, 'sine', 0.14, 45, out, true);
    if (s === 4 || s === 12) noise(a, t, 0.12, 1800, 0.8, 0.12, 'bandpass', out, true);
    if (s % 2 === 0) noise(a, t, 0.025, 8000, 1, 0.03, 'highpass', out, true);
    if (s % 2 === 0) {
      const n = LEAD[bar][s / 2];
      if (n) tone(a, hz(n), t, dur * 3, 'square', 0.022, null, out, true);
    }
  },
};
const TRACKS = { city: CITY, battle: BATTLE };

const seq = { track: 'city', step: 0, next: 0, timer: null };

function startBgm() {
  const a = ctx();
  if (!a || seq.timer || !settings.bgm) return;
  seq.step = 0;
  seq.next = a.currentTime + 0.1;
  // 少し先の分までまとめて予約する（タイマーのずれで音がもたつかないように）
  seq.timer = setInterval(() => {
    const tr = TRACKS[seq.track];
    const dur = 60 / tr.bpm / tr.stepsPerBeat;
    while (seq.next < a.currentTime + 0.15) {
      tr.play(a, seq.step % tr.length, seq.next, dur);
      seq.step = (seq.step + 1) % tr.length;
      seq.next += dur;
    }
  }, 25);
}
function stopBgm() {
  clearInterval(seq.timer);
  seq.timer = null;
}

/** 画面に合わせて曲を切り替える（バトルだけバトルの曲） */
export function setScene(screen) {
  const track = screen === 'battle' ? 'battle' : 'city';
  if (track === seq.track) return;
  seq.track = track;
  seq.step = 0;
  if (ac && seq.next < ac.currentTime) seq.next = ac.currentTime + 0.05;
}

/** 確認用：BGM の状態（どの曲か・鳴っているか・音の仕組みの状態） */
export const bgmState = () => ({ track: seq.track, playing: !!seq.timer, ctx: ac?.state ?? 'none', step: seq.step });

/* ───── 章クリアの音。「パオーンと伸びる、奥行きのある電子音」を目指したオリジナル ───── */
let space = null;
/** 奥行き用の響き（リバーブ）とやまびこ（ディレイ）。一度だけ作って使い回す */
function spaceBus(a) {
  if (space) return space;
  const input = a.createGain();
  // 響き：だんだん小さくなる雑音を「部屋の響き」として使う
  const len = Math.floor(a.sampleRate * 1.8);
  const ir = a.createBuffer(2, len, a.sampleRate);
  for (let c = 0; c < 2; c++) {
    const d = ir.getChannelData(c);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len) ** 2.5;
  }
  const verb = a.createConvolver();
  verb.buffer = ir;
  const verbGain = a.createGain();
  verbGain.gain.value = 0.55;
  // やまびこ：0.19秒おくれて、少しずつ小さく返ってくる
  const delay = a.createDelay(1);
  delay.delayTime.value = 0.19;
  const fb = a.createGain();
  fb.gain.value = 0.32;
  const delayGain = a.createGain();
  delayGain.gain.value = 0.35;
  input.connect(buses.se);
  input.connect(verb).connect(verbGain).connect(buses.se);
  input.connect(delay).connect(fb).connect(delay);
  delay.connect(delayGain).connect(buses.se);
  space = input;
  return space;
}

function clearSound(a) {
  // 参考の音を数値で調べた形に合わせた（12/4）。音そのものは写さず、形だけ近づけたオリジナル
  //  前ぶれ：細い音が約260Hz→2700Hz へ一気に駆け上がる（0〜0.2秒）
  //  本体　：約620Hz の倍音の多い電子音。約1秒かけて580Hz へゆっくり下がる（0.2秒〜）
  //  重なり：本体の途中から約1080Hz の音が重なる（0.7〜1.2秒）
  const out = spaceBus(a);
  const t0 = a.currentTime + 0.01;

  // 前ぶれ（ヒュイッ）
  const sw = a.createOscillator();
  const swG = a.createGain();
  sw.type = 'sine';
  sw.frequency.setValueAtTime(260, t0);
  sw.frequency.exponentialRampToValueAtTime(2700, t0 + 0.2);
  swG.gain.setValueAtTime(0.0001, t0);
  swG.gain.exponentialRampToValueAtTime(0.05, t0 + 0.05);
  swG.gain.setValueAtTime(0.05, t0 + 0.2);
  swG.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.32);
  sw.connect(swG).connect(out);
  sw.start(t0);
  sw.stop(t0 + 0.35);

  // 本体（パオーン）
  const t = t0 + 0.2;
  const end = t + 1.25;
  const lp = a.createBiquadFilter();
  lp.type = 'lowpass';
  lp.Q.value = 4;
  lp.frequency.setValueAtTime(1200, t);
  lp.frequency.exponentialRampToValueAtTime(5200, t + 0.03); // 「パ」：ぱっと明るく開く
  lp.frequency.exponentialRampToValueAtTime(2600, t + 0.9);  // 「オーン」：少しずつ丸くなる
  const env = a.createGain();
  env.gain.setValueAtTime(0.0001, t);
  env.gain.exponentialRampToValueAtTime(0.24, t + 0.012);
  env.gain.exponentialRampToValueAtTime(0.15, t + 0.2);
  env.gain.setValueAtTime(0.15, t + 0.85);
  env.gain.exponentialRampToValueAtTime(0.0001, end);
  lp.connect(env).connect(out);
  const lfo = a.createOscillator();
  lfo.frequency.value = 5.5;
  const lfoDepth = a.createGain();
  lfoDepth.gain.setValueAtTime(0, t);
  lfoDepth.gain.linearRampToValueAtTime(6, t + 0.6);
  lfo.connect(lfoDepth);
  [[-8, 'sawtooth', 1], [0, 'sawtooth', 1], [8, 'sawtooth', 1], [1200, 'square', 0.25]].forEach(([cents, type, vol]) => {
    const o = a.createOscillator();
    o.type = type;
    o.detune.value = cents;
    o.frequency.setValueAtTime(540, t);
    o.frequency.exponentialRampToValueAtTime(620, t + 0.04); // 出だしで一瞬すくい上げる
    o.frequency.exponentialRampToValueAtTime(580, t + 1.0);  // ゆっくり下がる
    lfoDepth.connect(o.frequency);
    const g = a.createGain();
    g.gain.value = vol;
    o.connect(g).connect(lp);
    o.start(t);
    o.stop(end + 0.05);
  });
  lfo.start(t);
  lfo.stop(end + 0.05);

  // 重なる音
  const t2 = t0 + 0.7;
  const o2 = a.createOscillator();
  const g2 = a.createGain();
  o2.type = 'square';
  o2.frequency.setValueAtTime(1080, t2);
  o2.frequency.exponentialRampToValueAtTime(1060, t2 + 0.5);
  g2.gain.setValueAtTime(0.0001, t2);
  g2.gain.exponentialRampToValueAtTime(0.03, t2 + 0.03);
  g2.gain.setValueAtTime(0.03, t2 + 0.4);
  g2.gain.exponentialRampToValueAtTime(0.0001, t2 + 0.6);
  o2.connect(g2).connect(out);
  o2.start(t2);
  o2.stop(t2 + 0.65);
}
