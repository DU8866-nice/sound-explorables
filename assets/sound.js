// 声音和乐理里用到的数学，全部写成纯函数，方便测试。
// The math behind the labs, as pure functions so it can be unit-tested in Node.

/* ---------- 音高 ---------- */

// MIDI 音符号 → 频率（十二平均律，A4 = 69 号 = 440 Hz）
export const midiToFreq = (m, a4 = 440) => a4 * 2 ** ((m - 69) / 12);
export const freqToMidi = (f, a4 = 440) => 69 + 12 * Math.log2(f / a4);
// 两个频率之比折算成音分：一个平均律半音 = 100 音分
export const cents = (ratio) => 1200 * Math.log2(ratio);

const NAMES = ["C", "C♯", "D", "D♯", "E", "F", "F♯", "G", "G♯", "A", "A♯", "B"];
const SOLFEGE = ["do", "", "re", "", "mi", "fa", "", "sol", "", "la", "", "si"];
export const noteName = (m) => `${NAMES[((m % 12) + 12) % 12]}${Math.floor(m / 12) - 1}`;
export const solfege = (m) => SOLFEGE[((m % 12) + 12) % 12];
export const isBlack = (m) => [1, 3, 6, 8, 10].includes(((m % 12) + 12) % 12);

/* ---------- 波形与谐波 ---------- */

// 前 n 个谐波的振幅（相对基频），对应经典的几种波形
export function harmonics(shape, n = 8) {
  return Array.from({ length: n }, (_, i) => {
    const k = i + 1;
    if (shape === "sine") return k === 1 ? 1 : 0;
    if (shape === "square") return k % 2 ? 1 / k : 0;
    if (shape === "saw") return 1 / k;
    if (shape === "triangle") return k % 2 ? (((k - 1) / 2) % 2 ? -1 : 1) / (k * k) : 0;
    return 0;
  });
}

// 加法合成：在时间 t（以基频周期为单位）的值
export const additive = (amps, t) => amps.reduce((s, a, i) => s + a * Math.sin(2 * Math.PI * (i + 1) * t), 0);

// 谐波“重心”：振幅加权的平均谐波序号，越大听起来越亮
export function brightness(amps) {
  const w = amps.map(Math.abs), s = w.reduce((a, b) => a + b, 0);
  return s ? w.reduce((acc, a, i) => acc + a * (i + 1), 0) / s : 0;
}

/* ---------- ADSR 包络 ---------- */

// 按住 hold 秒后松开。a、d、r 是秒，s 是 0–1 的持续电平。返回时间 t 时的音量。
export function adsr(t, { a, d, s, r }, hold) {
  const level = (x) => {
    if (x < 0) return 0;
    if (x < a) return a ? x / a : 1;
    if (x < a + d) return 1 - (1 - s) * ((x - a) / (d || 1e-9));
    return s;
  };
  if (t < hold) return level(t);
  const start = level(hold); // 还没到持续段就松开时，从当时的电平开始释放
  if (t >= hold + r) return 0;
  return start * (1 - (t - hold) / (r || 1e-9));
}

/* ---------- 双二阶滤波器（RBJ Audio EQ Cookbook） ---------- */

export function biquad(type, f0, q, fs = 48000) {
  const w = (2 * Math.PI * f0) / fs, cw = Math.cos(w), al = Math.sin(w) / (2 * q);
  let b;
  if (type === "lowpass") b = [(1 - cw) / 2, 1 - cw, (1 - cw) / 2];
  else if (type === "highpass") b = [(1 + cw) / 2, -(1 + cw), (1 + cw) / 2];
  else if (type === "bandpass") b = [al, 0, -al];
  else throw new Error(`unknown filter ${type}`);
  const a = [1 + al, -2 * cw, 1 - al];
  return { b: b.map((x) => x / a[0]), a: a.map((x) => x / a[0]) };
}

// 频率响应的幅度 |H(e^jω)|
export function biquadGain({ b, a }, f, fs = 48000) {
  const w = (2 * Math.PI * f) / fs;
  const re = (c) => c[0] + c[1] * Math.cos(w) + c[2] * Math.cos(2 * w);
  const im = (c) => -(c[1] * Math.sin(w) + c[2] * Math.sin(2 * w));
  return Math.hypot(re(b), im(b)) / Math.hypot(re(a), im(a));
}

export const toDb = (g, floor = -120) => Math.max(floor, 20 * Math.log10(g));

/* ---------- 音程、调律与拍音 ---------- */

// 纯律（自然泛音的整数比）和十二平均律
export const INTERVALS = [
  { name: "纯一度", semis: 0, just: [1, 1] },
  { name: "小三度", semis: 3, just: [6, 5] },
  { name: "大三度", semis: 4, just: [5, 4] },
  { name: "纯四度", semis: 5, just: [4, 3] },
  { name: "纯五度", semis: 7, just: [3, 2] },
  { name: "大六度", semis: 9, just: [5, 3] },
  { name: "纯八度", semis: 12, just: [2, 1] },
];
export const etRatio = (semis) => 2 ** (semis / 12);

// 两个音的谐波里最接近“该重合”的那一对之间的拍频：f1 的第 q 个谐波对 f2 的第 p 个谐波（比例 p/q）
export const beatRate = (f1, f2, [p, q]) => Math.abs(q * f2 - p * f1);

/* ---------- 节奏 ---------- */

// 16 分音符第 i 步（从 0 数）开始的时间。swing 0 是平均，0.33 左右接近三连音的摇摆感
export function stepTime(i, bpm, swing = 0) {
  const dur = 60 / bpm / 4;
  return i * dur + (i % 2 ? swing * dur : 0);
}
