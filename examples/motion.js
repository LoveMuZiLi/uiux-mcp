/* 十二种动效，纯 JS，不依赖任何库。每个函数配上 play 和 calm 就能单独复制走。
   共同的规矩：元素的样式先写成结束时的样子，动画只负责“从哪里来”，所以动画被打断或关掉时，结果照样是对的。 */
const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const OUT = "cubic-bezier(.2, .8, .2, 1)", SOFT = "cubic-bezier(.4, 0, .2, 1)", SPRING = "cubic-bezier(.3, 1.45, .5, 1)";
// 系统关掉动画时直接到结果，不用每个地方再判断一遍
function play(el, frames, ms, more = {}) {
  const a = el.animate(frames, { duration: ms, easing: OUT, fill: "both", ...more, ...(calm() ? { duration: 1, delay: 0 } : {}) });
  return a.finished.then(() => a.cancel(), () => {});
}

const EFFECTS = [
  { id: "grow", name: "原位长大", tone: "炫酷", ms: 420, use: "照片墙、作品、商品图点开看大图", avoid: "一天点几百次的列表", calm: "大图直接出现" },
  { id: "ripple", name: "从指尖铺开", tone: "炫酷", ms: 560, use: "换场景、换主题、切到夜间", avoid: "普通翻页，每次都铺会累", calm: "新画面直接换上" },
  { id: "tilt", name: "跟手倾斜", tone: "炫酷", ms: 0, use: "票券、会员卡、收藏卡这类拿在手里的东西", avoid: "一屏好几张卡片一起歪", calm: "卡片不动" },
  { id: "fling", name: "甩出去", tone: "炫酷", ms: 320, use: "一次看一张、马上表态：想去、不想去", avoid: "需要来回比较的内容", calm: "松手后下一张直接出现；始终有按钮和左右键" },
  { id: "tiles", name: "翻牌换景", tone: "炫酷", ms: 720, use: "揭晓结果、年度回顾、活动开场", avoid: "用户急着看内容的时候", calm: "新画面直接换上" },
  { id: "roll", name: "数字滚动", tone: "炫酷", ms: 620, use: "成绩、里程、省下的钱变化时", avoid: "价格和余额，滚的时候看不清", calm: "直接显示新的数字" },
  { id: "breathe", name: "呼吸", tone: "温和", ms: 10000, use: "冥想、助眠、等待身体放松", avoid: "加载提示、催人点的按钮", calm: "圆不动，只换“吸气”“呼气”两个字" },
  { id: "dissolve", name: "慢慢溶解", tone: "温和", ms: 900, use: "睡前、阅读、相册里换下一张", avoid: "要快速翻找的时候", calm: "新画面直接换上" },
  { id: "settle", name: "轻轻落位", tone: "温和", ms: 380, use: "加入清单、收藏、排顺序", avoid: "一次加进几十条", calm: "新的一条直接出现在清单里" },
  { id: "draw", name: "一笔画成", tone: "温和", ms: 620, use: "完成、签到、保存成功", avoid: "每点一下都画一次勾", calm: "直接显示完整的图形" },
  { id: "pour", name: "水位上涨", tone: "温和", ms: 1300, use: "喝水、存钱、今天的进度", avoid: "需要精确读数的地方", calm: "水位直接到新的高度" },
  { id: "unfold", name: "展开", tone: "温和", ms: 260, use: "常见问题、订单明细、更多选项", avoid: "展开后把正在看的内容推走", calm: "直接展开" },
];

// 小图从原来的位置长到整屏；back 为真时缩回去。big 里放一张铺满的图
function grow(thumb, big, back = false) {
  big.hidden = false;
  const img = big.querySelector("img"), s = big.getBoundingClientRect(), t = thumb.getBoundingClientRect(), fill = (r) => Math.max(r.width / img.naturalWidth, r.height / img.naturalHeight);
  const clip = `inset(${t.top - s.top}px ${s.right - t.right}px ${s.bottom - t.bottom}px ${t.left - s.left}px round 6px)`, x = t.left + t.width / 2 - s.left - s.width / 2, y = t.top + t.height / 2 - s.top - s.height / 2;
  const ms = back ? 280 : 420, more = { direction: back ? "reverse" : "normal", easing: back ? SOFT : OUT };
  play(img, [{ transform: `translate(${x}px, ${y}px) scale(${fill(t) / fill(s)})` }, { transform: "translate(0px, 0px) scale(1)" }], ms, more);
  return play(big, [{ clipPath: clip }, { clipPath: "inset(0px 0px 0px 0px round 0px)" }], ms, more).then(() => { big.hidden = back; });
}

// 新画面从点下去的位置铺开。next 叠在旧画面上面，x、y 是相对 next 的坐标
function ripple(next, x, y) {
  const r = next.getBoundingClientRect(), far = Math.hypot(Math.max(x, r.width - x), Math.max(y, r.height - y));
  next.hidden = false;
  return play(next, [{ clipPath: `circle(0px at ${x}px ${y}px)` }, { clipPath: `circle(${far}px at ${x}px ${y}px)` }], 560, { easing: SOFT });
}

// 卡片跟着指针倾斜，里面的图反方向移一点，看起来有厚度。返回停止的函数
function tilt(card, max = 13) {
  const img = card.querySelector("img"), move = (e) => {
    if (calm()) return; const r = card.parentElement.getBoundingClientRect(), x = Math.max(-.5, Math.min(.5, (e.clientX - r.left) / r.width - .5)), y = Math.max(-.5, Math.min(.5, (e.clientY - r.top) / r.height - .5));
    card.style.transition = img.style.transition = "transform .09s linear"; card.style.transform = `perspective(900px) rotateX(${-y * max * 2}deg) rotateY(${x * max * 2}deg)`; img.style.transform = `translate(${-x * 26}px, ${-y * 26}px) scale(1.09)`;
  };
  const rest = () => { card.style.transition = img.style.transition = "transform .5s " + OUT; card.style.transform = ""; img.style.transform = "scale(1.09)"; };
  card.parentElement.addEventListener("pointermove", move); card.parentElement.addEventListener("pointerleave", rest); rest();
  return () => { card.parentElement.removeEventListener("pointermove", move); card.parentElement.removeEventListener("pointerleave", rest); };
}

// 拖着卡片甩出去。快甩或拖过三分之一才算，否则弹回来。返回的函数给按钮和键盘用：go(1) 向右，go(-1) 向左
function fling(card, gone) {
  let from = null, last = null, speed = 0, done = false;
  const at = (x) => `translateX(${x}px) rotate(${x / 26}deg)`, now = () => new DOMMatrix(getComputedStyle(card).transform).m41;
  const go = (dir, v = 0) => { if (done) return; done = true; const x = now(), end = dir * (card.offsetWidth * 1.3 + 200); play(card, [{ transform: at(x), opacity: 1 }, { transform: at(end), opacity: 0 }], Math.max(180, 320 - Math.abs(v) * 60), { easing: "ease-out" }).then(() => { card.hidden = true; }); gone(dir); };
  card.onpointerdown = (e) => { if (e.button || done) return; from = e.clientX; last = [e.clientX, e.timeStamp]; speed = 0; card.setPointerCapture(e.pointerId); };
  card.onpointermove = (e) => { if (from === null) return; const dt = e.timeStamp - last[1]; if (dt > 0) speed = speed * .4 + (e.clientX - last[0]) / dt * .6; last = [e.clientX, e.timeStamp]; card.style.transform = at(e.clientX - from); };
  card.onpointerup = card.onpointercancel = (e) => {
    if (from === null) return; const x = e.clientX - from; from = null; if (e.timeStamp - last[1] > 80) speed = 0; // 停住再松手，不算甩
    if (e.type === "pointerup" && (Math.abs(x) > card.offsetWidth / 3 || (Math.abs(x) > 24 && Math.abs(speed) > .5 && Math.sign(speed) === Math.sign(x)))) return go(Math.sign(x), speed);
    card.style.transform = ""; play(card, [{ transform: at(x) }, { transform: at(0) }], 360, { easing: SPRING });
  };
  return go;
}

// 画面拆成小块，从点下去的位置一圈圈翻成新的图。box 里有一张铺满的图，next 是已经加载好的新图
function tiles(box, next, x, y, cols = 14) {
  const old = box.querySelector("img"), W = box.clientWidth, H = box.clientHeight, size = W / cols, rows = Math.ceil(H / size), k = Math.max(W / next.naturalWidth, H / next.naturalHeight), w = next.naturalWidth * k, h = next.naturalHeight * k;
  if (calm()) { old.src = next.src; return Promise.resolve(); }
  const all = Array.from({ length: cols * rows }, (_, i) => {
    const l = (i % cols) * size, t = Math.floor(i / cols) * size, e = document.createElement("i");
    e.style.cssText = `position:absolute;left:${l}px;top:${t}px;width:${size + .6}px;height:${size + .6}px;background:url("${next.src}") ${(W - w) / 2 - l}px ${(H - h) / 2 - t}px / ${w}px ${h}px`;
    return { e, wait: Math.hypot(l + size / 2 - x, t + size / 2 - y) / Math.hypot(W, H) * 440 };
  });
  box.append(...all.map((a) => a.e));
  return Promise.all(all.map(({ e, wait }) => play(e, [{ transform: "perspective(500px) rotateY(-90deg) scale(.8)" }, { transform: "perspective(500px) rotateY(0deg) scale(1)" }], 300, { delay: wait }))).then(() => { old.src = next.src; return old.decode().catch(() => {}); }).then(() => all.forEach((a) => a.e.remove()));
}

// 每一位数字各自滚到新的值。读屏只会读到结果
function roll(el, value) {
  const to = value.toLocaleString("zh-CN"), was = (el.dataset.now ?? "").padStart(to.length, " ").slice(-to.length); el.dataset.now = to; el.setAttribute("aria-label", to); el.setAttribute("role", "img");
  const cols = [...to].map((c, i) => {
    const s = document.createElement("span"); if (!/\d/.test(c)) { s.textContent = c; return { s }; }
    s.style.cssText = "display:inline-block;height:1.2em;line-height:1.2em;overflow:hidden;vertical-align:bottom"; const strip = document.createElement("span"); strip.style.cssText = `display:block;transform:translateY(${-c * 1.2}em)`; strip.append(...Array.from({ length: 10 }, (_, n) => Object.assign(document.createElement("span"), { textContent: n, style: "display:block" }))); s.append(strip);
    return { s, strip, from: +(/\d/.test(was[i]) ? was[i] : 0), to: +c, wait: (to.length - i) * 45 };
  });
  el.replaceChildren(...cols.map((c) => c.s));
  return Promise.all(cols.filter((c) => c.strip).map((c) => play(c.strip, [{ transform: `translateY(${-c.from * 1.2}em)` }, { transform: `translateY(${-c.to * 1.2}em)` }], 440, { delay: c.wait })));
}

// 吸气 4 秒，呼气 6 秒，一直到停下。say 每次换气时告诉你现在是哪一段
function breathe(el, say, inhale = 4000, exhale = 6000) {
  let on = true, a;
  const step = async (isIn) => {
    if (!on) return; say(isIn ? "吸气" : "呼气"); const still = calm(), ms = isIn ? inhale : exhale, small = "scale(.62)", big = "scale(1)";
    a = el.animate(still ? [{ opacity: 1 }, { opacity: 1 }] : [{ transform: isIn ? small : big }, { transform: isIn ? big : small }], { duration: ms, easing: "ease-in-out", fill: "both" });
    const old = a; await a.finished.catch(() => {}); step(!isIn).then(() => old.cancel());
  };
  step(true); return () => { on = false; a?.cancel(); };
}

// 新画面慢慢盖上来，同时很轻地缩小一点，像镜头停稳
function dissolve(next, words = []) {
  next.hidden = false; words.forEach((w, i) => play(w, [{ opacity: 0 }, { opacity: 1 }], 600, { delay: 380 + i * 140, easing: "ease" }));
  play(next.querySelector("img") ?? next, [{ transform: "scale(1.04)" }, { transform: "scale(1)" }], 1400); return play(next, [{ opacity: 0 }, { opacity: 1 }], 900, { easing: "ease-in-out" });
}

// 新的一条从 from 的位置落进清单，其他条目让出位置
function settle(list, item, from, before = list.firstElementChild) {
  const old = new Map([...list.children].map((e) => [e, e.getBoundingClientRect().top])); list.insertBefore(item, before);
  for (const [e, y] of old) { const d = y - e.getBoundingClientRect().top; if (d) play(e, [{ transform: `translateY(${d}px)` }, { transform: "none" }], 320); }
  const r = item.getBoundingClientRect(), f = from.getBoundingClientRect();
  return play(item, [{ transform: `translate(${f.left - r.left}px, ${f.top - r.top}px) scale(.94)`, opacity: .4 }, { transform: "none", opacity: 1 }], 380, { easing: SPRING });
}

// 线条一笔画出来，多条线一条接一条。结束时就是普通的图形
function draw(svg, ms = 620) {
  const lines = [...svg.querySelectorAll("path,circle,line,polyline")], len = lines.map((l) => l.getTotalLength()), all = len.reduce((a, b) => a + b, 0); let wait = 0;
  return Promise.all(lines.map((l, i) => { const t = Math.max(140, ms * len[i] / all), p = play(l, [{ strokeDasharray: `${len[i]} ${len[i]}`, strokeDashoffset: len[i] }, { strokeDasharray: `${len[i]} ${len[i]}`, strokeDashoffset: 0 }], t, { delay: wait, easing: "ease-in-out" }); wait += t * .8; return p; }));
}

// 水位涨到 level（0 到 1），水面晃几下再平。water 是比容器宽一倍、顶边是波浪的 svg，放在容器底部
function pour(water, level) {
  const was = +(water.dataset.level ?? 0), y = (v) => `translateY(${(1 - v) * 100}%)`, wave = water.firstElementChild; water.dataset.level = level; water.style.transform = y(level);
  if (calm()) return Promise.resolve();
  wave.animate([{ transform: "translateX(0) scaleY(1)" }, { transform: "translateX(-30%) scaleY(.7)", offset: .5 }, { transform: "translateX(-50%) scaleY(0)" }], { duration: 2200, easing: "ease-out", fill: "both" });
  return play(water, [{ transform: y(was) }, { transform: y(Math.min(1, level + .025)), offset: .6 }, { transform: y(level) }], 1300, { easing: "ease-out" });
}

// 展开或收起一段内容，高度按内容自己算
function unfold(panel, open) {
  panel.hidden = false; const h = panel.scrollHeight; panel.style.overflow = "hidden";
  return play(panel, [{ height: "0px", opacity: 0 }, { height: `${h}px`, opacity: 1 }], open ? 260 : 200, { direction: open ? "normal" : "reverse", easing: SOFT }).then(() => { panel.hidden = !open; panel.style.overflow = ""; });
}
