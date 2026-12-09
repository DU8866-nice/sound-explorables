import test from "node:test";
import assert from "node:assert/strict";
import * as S from "../assets/sound.js";

const close = (a, b, eps = 1e-9) => assert.ok(Math.abs(a - b) <= eps, `${a} ≉ ${b}`);

test("pitch: A4 is 440 Hz, an octave doubles, a semitone is 100 cents", () => {
  close(S.midiToFreq(69), 440);
  close(S.midiToFreq(81), 880);
  close(S.midiToFreq(60), 261.6255653005986);
  close(S.freqToMidi(261.6255653005986), 60);
  close(S.cents(2 ** (1 / 12)), 100);
  assert.equal(S.noteName(60), "C4");
  assert.equal(S.noteName(61), "C♯4");
  assert.equal(S.noteName(21), "A0");
  assert.equal(S.isBlack(61), true);
  assert.equal(S.isBlack(64), false);
});

test("harmonic recipes match the textbook series", () => {
  assert.deepEqual(S.harmonics("sine", 4), [1, 0, 0, 0]);
  assert.deepEqual(S.harmonics("square", 5), [1, 0, 1 / 3, 0, 1 / 5]);
  assert.deepEqual(S.harmonics("saw", 3), [1, 1 / 2, 1 / 3]);
  assert.deepEqual(S.harmonics("triangle", 5), [1, 0, -1 / 9, 0, 1 / 25]);
});

test("additive synthesis of many odd harmonics approaches a square wave", () => {
  const amps = S.harmonics("square", 201).map((a) => (a * 4) / Math.PI);
  close(S.additive(amps, 0.25), 1, 0.01);
  close(S.additive(amps, 0.75), -1, 0.01);
});

test("brightness: saw is brighter than triangle, sine is the darkest", () => {
  const b = (s) => S.brightness(S.harmonics(s, 8));
  assert.equal(b("sine"), 1);
  assert.ok(b("saw") > b("square"));
  assert.ok(b("square") > b("triangle"));
});

test("ADSR rises, decays to the sustain level and releases to zero", () => {
  const env = { a: 0.1, d: 0.2, s: 0.5, r: 0.4 };
  close(S.adsr(0.05, env, 1), 0.5);
  close(S.adsr(0.1, env, 1), 1);
  close(S.adsr(0.2, env, 1), 0.75);
  close(S.adsr(0.6, env, 1), 0.5);
  close(S.adsr(1.2, env, 1), 0.25);
  assert.equal(S.adsr(1.5, env, 1), 0);
  // 在起音中途松开：从当时的电平开始释放，不会跳到持续电平
  close(S.adsr(0.05, env, 0.05), 0.5);
  close(S.adsr(0.25, env, 0.05), 0.25);
});

test("biquad lowpass passes the bass, cuts the treble, is -3 dB at the cutoff for Q = 0.707", () => {
  const f = S.biquad("lowpass", 1000, Math.SQRT1_2);
  close(S.biquadGain(f, 20), 1, 1e-3);
  close(S.toDb(S.biquadGain(f, 1000)), -3.0103, 0.01);
  assert.ok(S.toDb(S.biquadGain(f, 10000)) < -35);
  const res = S.biquad("lowpass", 1000, 8);
  close(S.biquadGain(res, 1000), 8, 1e-6); // 共振峰：截止频率处的增益等于 Q
});

test("highpass and bandpass shapes", () => {
  const hp = S.biquad("highpass", 1000, Math.SQRT1_2);
  assert.ok(S.biquadGain(hp, 50) < 0.01);
  close(S.biquadGain(hp, 15000), 1, 0.02);
  const bp = S.biquad("bandpass", 1000, 2);
  close(S.biquadGain(bp, 1000), 1, 1e-9);
  assert.ok(S.biquadGain(bp, 200) < 0.2 && S.biquadGain(bp, 5000) < 0.2);
});

test("equal temperament is close to just intonation, except the thirds", () => {
  const off = (name) => {
    const iv = S.INTERVALS.find((x) => x.name === name);
    return S.cents(S.etRatio(iv.semis)) - S.cents(iv.just[0] / iv.just[1]);
  };
  close(off("纯八度"), 0);
  close(off("纯五度"), -1.955, 0.001);
  close(off("大三度"), 13.686, 0.001);
  close(off("小三度"), -15.641, 0.001);
});

test("a just major third doesn't beat, an equal-tempered one does", () => {
  const c = S.midiToFreq(60);
  close(S.beatRate(c, (c * 5) / 4, [5, 4]), 0);
  const e = S.midiToFreq(64);
  close(S.beatRate(c, e, [5, 4]), Math.abs(4 * e - 5 * c));
  assert.ok(S.beatRate(c, e, [5, 4]) > 10);
});

test("step timing with and without swing", () => {
  close(S.stepTime(4, 120), 0.5);
  close(S.stepTime(1, 120, 0), 0.125);
  close(S.stepTime(1, 120, 0.33), 0.125 + 0.33 * 0.125);
  close(S.stepTime(2, 120, 0.33), 0.25);
});
