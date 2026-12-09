// 浏览器里的发声部分（Web Audio）。只在用户点击之后才创建 AudioContext。
// Web Audio helpers. The AudioContext is only created after a user gesture.

import { adsr, noteName } from "./sound.js";

let ctx = null, master = null, volume = 0.3;

export function audio() {
  if (!ctx) {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain();
    master.gain.value = volume;
    // 简单的限幅，防止几个音叠在一起时爆音
    const comp = ctx.createDynamicsCompressor();
    master.connect(comp).connect(ctx.destination);
  }
  if (ctx.state === "suspended") ctx.resume();
  return { ctx, master };
}

export function setVolume(v) {
  volume = v;
  if (master) master.gain.setTargetAtTime(v, ctx.currentTime, 0.02);
}

// 用谐波振幅表做一个周期波形
export function wave(amps) {
  const { ctx } = audio();
  const real = new Float32Array(amps.length + 1), imag = new Float32Array(amps.length + 1);
  amps.forEach((a, i) => { imag[i + 1] = a; });
  return ctx.createPeriodicWave(real, imag);
}

// 一个持续发声的音：可以随时改波形、频率和滤波器
export class Tone {
  constructor({ amps = [1], freq = 220, filter = null } = {}) {
    const { ctx, master } = audio();
    this.osc = ctx.createOscillator();
    this.osc.setPeriodicWave(wave(amps));
    this.osc.frequency.value = freq;
    this.gain = ctx.createGain();
    this.gain.gain.value = 0;
    let node = this.osc;
    if (filter) {
      this.filter = ctx.createBiquadFilter();
      Object.assign(this.filter, { type: filter.type });
      this.filter.frequency.value = filter.freq;
      this.filter.Q.value = filter.q;
      node = node.connect(this.filter);
    }
    node.connect(this.gain).connect(master);
    this.osc.start();
    this.gain.gain.setTargetAtTime(0.8, ctx.currentTime, 0.015);
  }
  setAmps(amps) { this.osc.setPeriodicWave(wave(amps)); }
  setFreq(f) { this.osc.frequency.setTargetAtTime(f, ctx.currentTime, 0.01); }
  stop() {
    const t = ctx.currentTime;
    this.gain.gain.cancelScheduledValues(t);
    this.gain.gain.setTargetAtTime(0, t, 0.03);
    this.osc.stop(t + 0.3);
  }
}

// 按 ADSR 包络弹一个音，按住 hold 秒
export function pluck({ amps = [1], freq = 220, env, hold = 0.5, filter = null, when = 0, peak = 0.8 }) {
  const { ctx, master } = audio();
  const t0 = Math.max(ctx.currentTime, when || ctx.currentTime) + 0.005;
  const osc = ctx.createOscillator();
  osc.setPeriodicWave(wave(amps));
  osc.frequency.value = freq;
  const g = ctx.createGain();
  // 把包络拆成几个折线点
  const pts = [0, Math.min(env.a, hold), Math.min(env.a + env.d, hold), hold, hold + env.r];
  g.gain.setValueAtTime(0, t0);
  for (const p of pts.slice(1)) g.gain.linearRampToValueAtTime(peak * adsr(p, env, hold), t0 + p);
  let node = osc;
  if (filter) {
    const f = ctx.createBiquadFilter();
    f.type = filter.type; f.frequency.value = filter.freq; f.Q.value = filter.q;
    node = node.connect(f);
  }
  node.connect(g).connect(master);
  osc.start(t0);
  osc.stop(t0 + hold + env.r + 0.05);
  return t0;
}

let noiseBuf = null;
function noise() {
  const { ctx } = audio();
  if (!noiseBuf) {
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  const src = ctx.createBufferSource();
  src.buffer = noiseBuf;
  return src;
}

// 合成鼓：底鼓是音高快速下滑的正弦，军鼓是噪声加一点音调，镲是高通后的短噪声
export function drum(kind, when) {
  const { ctx, master } = audio();
  const t = when, g = ctx.createGain();
  g.connect(master);
  if (kind === "kick") {
    const o = ctx.createOscillator();
    o.frequency.setValueAtTime(150, t);
    o.frequency.exponentialRampToValueAtTime(45, t + 0.12);
    g.gain.setValueAtTime(1, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.35);
    o.connect(g); o.start(t); o.stop(t + 0.4);
  } else if (kind === "snare") {
    const n = noise(), f = ctx.createBiquadFilter();
    f.type = "bandpass"; f.frequency.value = 1800; f.Q.value = 0.8;
    g.gain.setValueAtTime(0.7, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
    n.connect(f).connect(g); n.start(t); n.stop(t + 0.2);
    const o = ctx.createOscillator(), og = ctx.createGain();
    o.frequency.value = 190;
    og.gain.setValueAtTime(0.4, t);
    og.gain.exponentialRampToValueAtTime(0.001, t + 0.1);
    o.connect(og).connect(master); o.start(t); o.stop(t + 0.12);
  } else if (kind === "hat") {
    const n = noise(), f = ctx.createBiquadFilter();
    f.type = "highpass"; f.frequency.value = 7000;
    g.gain.setValueAtTime(0.35, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.05);
    n.connect(f).connect(g); n.start(t); n.stop(t + 0.06);
  }
}

// 按下就开始起音和衰减，松开时从当前电平开始释放
export function noteOn({ amps = [1], freq = 220, env, peak = 0.7, filter = null }) {
  const { ctx, master } = audio();
  const t0 = ctx.currentTime + 0.005;
  const osc = ctx.createOscillator();
  osc.setPeriodicWave(wave(amps));
  osc.frequency.value = freq;
  const g = ctx.createGain();
  g.gain.setValueAtTime(0, t0);
  g.gain.linearRampToValueAtTime(peak, t0 + Math.max(env.a, 0.003));
  g.gain.linearRampToValueAtTime(peak * env.s, t0 + Math.max(env.a, 0.003) + Math.max(env.d, 0.003));
  let node = osc;
  if (filter) {
    const f = ctx.createBiquadFilter();
    f.type = filter.type; f.frequency.value = filter.freq; f.Q.value = filter.q;
    node = node.connect(f);
  }
  node.connect(g).connect(master);
  osc.start(t0);
  return {
    off() {
      const now = ctx.currentTime;
      const level = peak * adsr(now - t0, env, Infinity);
      g.gain.cancelScheduledValues(now);
      g.gain.setValueAtTime(level, now);
      g.gain.linearRampToValueAtTime(0, now + Math.max(env.r, 0.005));
      osc.stop(now + Math.max(env.r, 0.005) + 0.05);
    },
  };
}

// 一排可以按住的琴键：鼠标、触屏和键盘（空格 / 回车）都能用
export function piano(el, { from = 60, to = 72, onDown, onUp, label = (m) => "" }) {
  const whites = [];
  for (let m = from; m <= to; m++) if (![1, 3, 6, 8, 10].includes(m % 12)) whites.push(m);
  el.innerHTML = "";
  const keys = new Map();
  for (let m = from; m <= to; m++) {
    const b = document.createElement("button");
    const black = [1, 3, 6, 8, 10].includes(m % 12);
    b.type = "button";
    b.className = black ? "b" : "w";
    b.textContent = label(m);
    b.setAttribute("aria-label", [label(m), noteName(m)].filter(Boolean).join(" "));
    b.dataset.midi = String(m);
    if (black) {
      const left = whites.indexOf(m - 1);
      b.style.left = `calc(${((left + 1) / whites.length) * 100}% - ${(0.6 / whites.length) * 50}%)`;
      b.style.width = `${(0.6 / whites.length) * 100}%`;
    }
    keys.set(m, b);
    el.appendChild(b);
  }
  const held = new Map();
  const down = (m) => { if (held.has(m)) return; held.set(m, onDown(m)); keys.get(m).classList.add("on"); };
  const up = (m) => { if (!held.has(m)) return; onUp?.(m, held.get(m)); held.delete(m); keys.get(m).classList.remove("on"); };
  for (const [m, b] of keys) {
    b.addEventListener("pointerdown", (e) => { b.setPointerCapture(e.pointerId); down(m); });
    b.addEventListener("pointerup", () => up(m));
    b.addEventListener("pointercancel", () => up(m));
    b.addEventListener("keydown", (e) => { if ((e.key === " " || e.key === "Enter") && !e.repeat) { e.preventDefault(); down(m); } });
    b.addEventListener("keyup", (e) => { if (e.key === " " || e.key === "Enter") { e.preventDefault(); up(m); } });
    b.addEventListener("blur", () => up(m));
  }
  return keys;
}
