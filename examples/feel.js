/* 手感：五个小工具，纯 JS，不依赖任何库。凑近看画、浇花、剧院调价三个例子用的都是这一份。
   共同的规矩：手在动，画面就贴着手；手松开，速度接着走；动到一半再按下去，立刻停在手里。 */
const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

// 弹簧：一组数朝目标走。随时能改目标，当时的速度会接上，不会顿一下。soft 大于 1 会来得更慢，bounce 大于 0 会回弹
function spring(value, draw, { soft = 1, bounce = 0 } = {}) {
  const v = { ...value }, goal = { ...value }, speed = {}, keys = Object.keys(value), w = 22 / soft, z = 1 - bounce; let on = 0, last = 0;
  for (const k of keys) speed[k] = 0;
  const frame = (t) => {
    let left = Math.min(48, t - last || 16) / 1000, still = true; last = t;
    for (; left > 0; left -= .004) { const h = Math.min(.004, left); for (const k of keys) { speed[k] += (w * w * (goal[k] - v[k]) - 2 * z * w * speed[k]) * h; v[k] += speed[k] * h; } }
    for (const k of keys) { const unit = Math.max(1e-4, Math.abs(goal[k]) * 1e-3); if (Math.abs(goal[k] - v[k]) > unit || Math.abs(speed[k]) > unit * 20) still = false; }
    if (still) { Object.assign(v, goal); for (const k of keys) speed[k] = 0; on = 0; } else on = requestAnimationFrame(frame);
    draw(v, still);
  };
  const stop = () => { cancelAnimationFrame(on); on = 0; for (const k of keys) { speed[k] = 0; goal[k] = v[k]; } };
  return {
    value: v, goal, get moving() { return on !== 0; }, stop,
    // 直接放到这里，用在手拿着的时候
    set(next) { stop(); Object.assign(v, next); Object.assign(goal, next); draw(v, true); },
    // 走到这里。from 是松手时的速度，单位是每秒多少
    to(next, from) { Object.assign(goal, next); if (calm()) { this.set({ ...goal }); return; } if (from) for (const k in from) speed[k] = from[k]; if (!on) { last = performance.now(); on = requestAnimationFrame(frame); } },
  };
}

// 拿住：按下马上回应，移动超过 4 像素才算拖。松手时给出速度（每秒多少像素），停一下再松手，速度就是 0
function grab(el, { down, start, move, end, tap, slop = 4 }) {
  let from = null, dragging = false, trail = [];
  el.addEventListener("pointerdown", (e) => { if (e.button || from || down?.(e) === false) return; from = e; dragging = false; trail = [[e.clientX, e.clientY, e.timeStamp]]; el.setPointerCapture(e.pointerId); });
  el.addEventListener("pointermove", (e) => {
    if (!from || e.pointerId !== from.pointerId) return;
    const x = e.clientX - from.clientX, y = e.clientY - from.clientY;
    if (!dragging && Math.hypot(x, y) < slop) return;
    if (!dragging) { dragging = true; start?.(from); }
    trail.push([e.clientX, e.clientY, e.timeStamp]); while (trail.length > 2 && e.timeStamp - trail[0][2] > 90) trail.shift();
    move?.({ x, y, event: e });
  });
  const finish = (e) => {
    if (!from || e.pointerId !== from.pointerId) return;
    const a = trail[0], b = trail.at(-1), x = b[0] - from.clientX, y = b[1] - from.clientY, ms = b[2] - a[2], fresh = e.timeStamp - b[2] < 60 && ms > 0, was = dragging; from = null; dragging = false;
    if (was) end?.({ x, y, vx: fresh ? (b[0] - a[0]) / ms * 1000 : 0, vy: fresh ? (b[1] - a[1]) / ms * 1000 : 0, canceled: e.type === "pointercancel", event: e }); else if (e.type === "pointerup") tap?.(e); else end?.({ x: 0, y: 0, vx: 0, vy: 0, canceled: true, event: e });
  };
  el.addEventListener("pointerup", finish); el.addEventListener("pointercancel", finish);
}

// 甩出去会停在哪里：按松手的速度算，用它决定去下一张还是回原位，比只看拖了多远更懂人
const landing = (speed, weight = .18) => speed * weight;

// 拉过头：越拉越紧，松手再回去。over 是超出多少，size 是这一边的长度
const rubber = (over, size) => Math.sign(over) * (1 - 1 / (Math.abs(over) * .55 / size + 1)) * size;

// 按住：按多久算多少。手指、鼠标、空格和回车都一样；手指滑开或切到别的窗口就停
function hold(el, { start, tick, end }) {
  let on = 0, t0 = 0, last = 0;
  const frame = (t) => { tick((t - last) / 1000, (t - t0) / 1000); last = t; if (on) on = requestAnimationFrame(frame); };
  const go = () => { if (on || start?.() === false) return; t0 = last = performance.now(); on = requestAnimationFrame(frame); };
  const stop = () => { if (!on) return; cancelAnimationFrame(on); on = 0; end?.((performance.now() - t0) / 1000); };
  el.addEventListener("pointerdown", (e) => { if (e.button) return; el.setPointerCapture(e.pointerId); go(); });
  for (const n of ["pointerup", "pointercancel", "blur"]) el.addEventListener(n, stop);
  el.addEventListener("keydown", (e) => { if (e.key !== " " && e.key !== "Enter") return; e.preventDefault(); if (!e.repeat) go(); });
  el.addEventListener("keyup", (e) => { if (e.key === " " || e.key === "Enter") { e.preventDefault(); stop(); } });
  el.addEventListener("contextmenu", (e) => e.preventDefault());
  return stop;
}
