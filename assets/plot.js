// 一个很小的画布绘图库：坐标轴、网格、曲线、柱子、色块、标注。颜色取自 CSS 变量，跟着深浅色主题走。
// A tiny canvas plotting helper. Colors come from CSS custom properties so plots follow the theme.

export const css = (name) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();

export class Plot {
  constructor(canvas, opts = {}) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.o = { x: [0, 1], y: [-1, 1], xLabel: "", yLabel: "", xTicks: null, yTicks: null, pad: {}, square: false, ...opts };
    this.draw = null;
    this.resize();
    new ResizeObserver(() => { this.resize(); this.draw && this.draw(); }).observe(canvas);
    matchMedia("(prefers-color-scheme: dark)").addEventListener("change", () => this.draw && this.draw());
  }

  resize() {
    const r = this.canvas.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    this.w = Math.max(r.width, 10);
    this.h = Math.max(r.height, 10);
    this.canvas.width = Math.round(this.w * dpr);
    this.canvas.height = Math.round(this.h * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  get pad() { return { l: 46, r: 14, t: 12, b: this.o.xLabel ? 46 : 32, ...this.o.pad }; }
  get box() {
    const p = this.pad;
    let w = this.w - p.l - p.r;
    let h = this.h - p.t - p.b;
    let l = p.l;
    let t = p.t;
    if (this.o.square) {
      const s = Math.min(w, h);
      l += (w - s) / 2; t += (h - s) / 2; w = s; h = s;
    }
    return { l, t, w, h };
  }
  X(x) { const b = this.box; return b.l + ((x - this.o.x[0]) / (this.o.x[1] - this.o.x[0])) * b.w; }
  Y(y) { const b = this.box; return b.t + b.h - ((y - this.o.y[0]) / (this.o.y[1] - this.o.y[0])) * b.h; }
  invX(px) { const b = this.box; return this.o.x[0] + ((px - b.l) / b.w) * (this.o.x[1] - this.o.x[0]); }
  invY(py) { const b = this.box; return this.o.y[0] + ((b.t + b.h - py) / b.h) * (this.o.y[1] - this.o.y[0]); }

  ticks(range, given) {
    if (given) return given;
    const [a, b] = range;
    const span = b - a;
    const raw = span / 5;
    const mag = 10 ** Math.floor(Math.log10(raw));
    const step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => s >= raw);
    const out = [];
    for (let v = Math.ceil(a / step) * step; v <= b + 1e-9; v += step) out.push(+v.toFixed(10));
    return out;
  }

  fmt(v) {
    if (this.o.fmt) return this.o.fmt(v);
    const a = Math.abs(v);
    if (a === 0) return "0";
    if (a >= 1000 || a < 0.01) return v.toExponential(0);
    return String(+v.toFixed(2));
  }

  begin() {
    const c = this.ctx;
    const b = this.box;
    c.clearRect(0, 0, this.w, this.h);
    c.font = `12px ${css("--font")}`;
    c.lineWidth = 1;
    c.strokeStyle = css("--grid");
    c.fillStyle = css("--muted");
    c.textAlign = "center";
    c.textBaseline = "top";
    for (const v of this.ticks(this.o.x, this.o.xTicks)) {
      const x = this.X(v);
      c.beginPath(); c.moveTo(x, b.t); c.lineTo(x, b.t + b.h); c.stroke();
      c.fillText(this.o.xFmt ? this.o.xFmt(v) : this.fmt(v), x, b.t + b.h + 6);
    }
    c.textAlign = "right";
    c.textBaseline = "middle";
    for (const v of this.ticks(this.o.y, this.o.yTicks)) {
      const y = this.Y(v);
      c.beginPath(); c.moveTo(b.l, y); c.lineTo(b.l + b.w, y); c.stroke();
      c.fillText(this.o.yFmt ? this.o.yFmt(v) : this.fmt(v), b.l - 6, y);
    }
    c.strokeStyle = css("--axis");
    c.lineWidth = 1.2;
    if (this.o.y[0] <= 0 && this.o.y[1] >= 0) { c.beginPath(); c.moveTo(b.l, this.Y(0)); c.lineTo(b.l + b.w, this.Y(0)); c.stroke(); }
    if (this.o.x[0] <= 0 && this.o.x[1] >= 0) { c.beginPath(); c.moveTo(this.X(0), b.t); c.lineTo(this.X(0), b.t + b.h); c.stroke(); }
    c.fillStyle = css("--muted");
    if (this.o.xLabel) { c.textAlign = "center"; c.textBaseline = "top"; c.fillText(this.o.xLabel, b.l + b.w / 2, b.t + b.h + 24); }
    if (this.o.yLabel) { c.textAlign = "left"; c.textBaseline = "top"; c.fillText(this.o.yLabel, b.l + 6, b.t + 4); }
    c.save();
    c.beginPath(); c.rect(b.l, b.t, b.w, b.h); c.clip();
    return this;
  }

  end() { this.ctx.restore(); return this; }

  style(color, width = 2, dash = []) {
    const c = this.ctx;
    c.strokeStyle = color.startsWith("--") ? css(color) : color;
    c.fillStyle = c.strokeStyle;
    c.lineWidth = width;
    c.setLineDash(dash);
    c.lineJoin = "round";
    c.lineCap = "round";
  }

  line(xs, ys, color = "--c1", width = 2, dash = []) {
    const c = this.ctx;
    this.style(color, width, dash);
    c.beginPath();
    let pen = false;
    for (let i = 0; i < xs.length; i++) {
      if (!Number.isFinite(ys[i])) { pen = false; continue; }
      const px = this.X(xs[i]);
      const py = Math.max(-1e4, Math.min(1e4, this.Y(ys[i])));
      if (pen) c.lineTo(px, py); else c.moveTo(px, py);
      pen = true;
    }
    c.stroke();
    c.setLineDash([]);
    return this;
  }

  fn(f, color = "--c1", width = 2, dash = [], samples = null) {
    const n = samples || Math.max(200, Math.round(this.box.w * 2));
    const xs = [];
    const ys = [];
    for (let i = 0; i <= n; i++) {
      const x = this.o.x[0] + ((this.o.x[1] - this.o.x[0]) * i) / n;
      xs.push(x); ys.push(f(x));
    }
    return this.line(xs, ys, color, width, dash);
  }

  fill(xs, ys, color = "--c3-soft", base = 0) {
    const c = this.ctx;
    this.style(color, 0);
    c.beginPath();
    c.moveTo(this.X(xs[0]), this.Y(base));
    for (let i = 0; i < xs.length; i++) c.lineTo(this.X(xs[i]), this.Y(ys[i]));
    c.lineTo(this.X(xs[xs.length - 1]), this.Y(base));
    c.closePath();
    c.fill();
    return this;
  }

  stems(xs, ys, color = "--c2", r = 3.2, base = null) {
    const c = this.ctx;
    const b0 = base ?? Math.max(this.o.y[0], Math.min(0, this.o.y[1]));
    this.style(color, 1.6);
    for (let i = 0; i < xs.length; i++) {
      if (!Number.isFinite(ys[i])) continue;
      const px = this.X(xs[i]);
      c.beginPath(); c.moveTo(px, this.Y(b0)); c.lineTo(px, this.Y(ys[i])); c.stroke();
      if (r > 0) { c.beginPath(); c.arc(px, this.Y(ys[i]), r, 0, 2 * Math.PI); c.fill(); }
    }
    return this;
  }

  dot(x, y, color = "--c2", r = 4.5, ring = false) {
    const c = this.ctx;
    this.style(color, 2);
    c.beginPath(); c.arc(this.X(x), this.Y(y), r, 0, 2 * Math.PI);
    if (ring) c.stroke(); else c.fill();
    return this;
  }

  vline(x, color = "--muted", dash = [4, 4], width = 1.2) {
    const b = this.box;
    this.style(color, width, dash);
    this.ctx.beginPath(); this.ctx.moveTo(this.X(x), b.t); this.ctx.lineTo(this.X(x), b.t + b.h); this.ctx.stroke();
    this.ctx.setLineDash([]);
    return this;
  }

  hline(y, color = "--muted", dash = [4, 4], width = 1.2) {
    const b = this.box;
    this.style(color, width, dash);
    this.ctx.beginPath(); this.ctx.moveTo(b.l, this.Y(y)); this.ctx.lineTo(b.l + b.w, this.Y(y)); this.ctx.stroke();
    this.ctx.setLineDash([]);
    return this;
  }

  band(x0, x1, color = "--band") {
    const b = this.box;
    this.style(color, 0);
    this.ctx.fillRect(this.X(x0), b.t, this.X(x1) - this.X(x0), b.h);
    return this;
  }

  rect(x0, y0, x1, y1, color = "--c1") {
    const c = this.ctx;
    this.style(color, 0);
    const px = Math.min(this.X(x0), this.X(x1)), py = Math.min(this.Y(y0), this.Y(y1));
    c.fillRect(px, py, Math.abs(this.X(x1) - this.X(x0)), Math.abs(this.Y(y1) - this.Y(y0)));
    return this;
  }

  text(s, x, y, color = "--ink", align = "left", base = "bottom", size = 12, weight = 500) {
    const c = this.ctx;
    c.font = `${weight} ${size}px ${css("--font")}`;
    c.fillStyle = color.startsWith("--") ? css(color) : color;
    c.textAlign = align;
    c.textBaseline = base;
    c.fillText(s, this.X(x), this.Y(y));
    return this;
  }

  arrow(x0, y0, x1, y1, color = "--c1", width = 2.5) {
    const c = this.ctx;
    this.style(color, width);
    const ax = this.X(x0), ay = this.Y(y0), bx = this.X(x1), by = this.Y(y1);
    c.beginPath(); c.moveTo(ax, ay); c.lineTo(bx, by); c.stroke();
    const ang = Math.atan2(by - ay, bx - ax);
    const len = Math.min(10, Math.hypot(bx - ax, by - ay) / 2);
    c.beginPath();
    c.moveTo(bx, by);
    c.lineTo(bx - len * Math.cos(ang - 0.45), by - len * Math.sin(ang - 0.45));
    c.lineTo(bx - len * Math.cos(ang + 0.45), by - len * Math.sin(ang + 0.45));
    c.closePath(); c.fill();
    return this;
  }
}

// Bind a range/select/checkbox to a value and an <output>; returns a getter.
export function control(id, onChange, format = (v) => v) {
  const el = document.getElementById(id);
  const out = document.querySelector(`output[for="${id}"]`);
  const read = () => (el.type === "checkbox" ? el.checked : el.tagName === "SELECT" ? el.value : parseFloat(el.value));
  const update = () => { if (out) out.textContent = format(read()); onChange(); };
  el.addEventListener("input", update);
  if (out) out.textContent = format(read());
  return read;
}

export const reducedMotion = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
