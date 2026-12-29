/* 日常组件的行为，配合 components.css 使用，不依赖任何库。先引入 motion.js（用到里面的 play、calm 等）。
   能用浏览器自带的就不重写：弹窗用 dialog，浮层用 popover，折叠用 details，单选多选用原生控件。
   没有列在这里的组件（开关、分段、单选、多选、评分、折叠、头像、文字提示、等待）只靠 CSS 就能用。 */
const css = (name) => getComputedStyle(document.documentElement).getPropertyValue(name).trim(), ms = (name) => { const v = css(name); return parseFloat(v) * (v.endsWith("ms") ? 1 : 1000); };
const make = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
const ICON = { check: "M4 10.500l4 4 8-9", close: "M5 5l10 10M15 5L5 15", left: "M12.500 4.500L7 10l5.500 5.500", right: "M7.500 4.500L13 10l-5.500 5.500", down: "M5 7.500l5 5 5-5", plus: "M10 4v12M4 10h12", minus: "M4 10h12", find: "M9 15A6 6 0 1 0 9 3a6 6 0 0 0 0 12M13.500 13.500L17 17", photo: "M3 4.500h14v11H3zM3 13l4-4 3.500 3.500 2-2L17 14.500M12.500 8v.01", info: "M10 17.500a7.500 7.500 0 1 0 0-15 7.500 7.500 0 0 0 0 15M10 9v4.500M10 6.300v.01" };
const icon = (name) => { const s = document.createElementNS("http://www.w3.org/2000/svg", "svg"), p = document.createElementNS("http://www.w3.org/2000/svg", "path"); s.setAttribute("viewBox", "0 0 20 20"); s.setAttribute("aria-hidden", "true"); p.setAttribute("d", ICON[name]); p.setAttribute("pathLength", "1"); s.append(p); return s; };

// 换掉一小块文字，新的从 dir 的方向进来：1 从下面，-1 从上面
function swap(box, content, dir = 1) {
  const next = make("span", {}, ...[content].flat()), w = box.offsetWidth; box.replaceChildren(next); const now = box.offsetWidth;
  if (Math.abs(now - w) > 1) play(box, [{ width: `${w}px` }, { width: `${now}px` }], ms("--mid"));
  return play(next, [{ transform: `translateY(${dir * 70}%)`, opacity: 0 }, { transform: "none", opacity: 1 }], ms("--mid"));
}

// 几个里面选一个时，方向键换、Home 和 End 到两头，整组只占一个 Tab 位
function rove(items, e, go) {
  const i = items.indexOf(e.target.closest("button,a,[role]")), to = { ArrowRight: i + 1, ArrowDown: i + 1, ArrowLeft: i - 1, ArrowUp: i - 1, Home: 0, End: items.length - 1 }[e.key];
  if (to == null || i < 0) return; e.preventDefault(); const next = items[(to + items.length) % items.length]; next.focus(); go?.(next);
}

// 按钮原地变成进度，再原地变成结果。job 返回 Promise；失败时变回原来的样子，并把错误抛出去
async function busy(button, job, { doing = "正在提交", done = "完成", back = 1800 } = {}) {
  if (button.getAttribute("aria-busy") === "true") return; const was = [...button.childNodes], text = button.textContent; button.setAttribute("aria-busy", "true");
  // 0.3 秒内就完成的，不闪一下进度
  const wait = setTimeout(() => swap(button, make("span", { className: "ui-spin", style: "animation: none" }, doing)), 300);
  try { const r = await job(); clearTimeout(wait); const ok = icon("check"); ok.firstChild.removeAttribute("pathLength"); swap(button, [ok, done]); draw(ok, ms("--slow")); if (back) setTimeout(() => { swap(button, text, -1); button.removeAttribute("aria-busy"); }, back); return r; }
  catch (e) { clearTimeout(wait); button.replaceChildren(...was); button.removeAttribute("aria-busy"); throw e; }
}

// 收藏：先变，再告诉服务器；失败时 save 抛错，自动变回去
function like(button, save = async () => {}) {
  const n = button.querySelector("output"), set = (on) => { button.setAttribute("aria-pressed", on); if (n) roll(n, +n.dataset.count + (on ? 1 : 0)); };
  if (n) roll(n, +n.dataset.count + (button.getAttribute("aria-pressed") === "true" ? 1 : 0));
  button.onclick = async () => { const on = button.getAttribute("aria-pressed") !== "true"; set(on); try { await save(on); } catch { set(!on); } };
}

// 悬浮按钮展开几个动作。点外面或按 Esc 收起
function float(root) {
  const b = root.querySelector("button"), items = [...root.querySelectorAll("li")], set = (on) => b.setAttribute("aria-expanded", on), open = () => b.getAttribute("aria-expanded") === "true"; items.forEach((e, i) => e.style.setProperty("--n", items.length - 1 - i)); set(false);
  b.onclick = () => set(!open()); root.addEventListener("keydown", (e) => { if (e.key === "Escape" && open()) { set(false); b.focus(); } }); root.querySelector("ul").addEventListener("click", () => { set(false); b.focus(); }); document.addEventListener("pointerdown", (e) => { if (!root.contains(e.target)) set(false); });
}

// 标签页：指示条滑过去，内容从你要去的那一边进来
function tabs(root) {
  const bar = root.querySelector("[role=tablist]"), all = [...bar.querySelectorAll("[role=tab]")], panel = (t) => document.getElementById(t.getAttribute("aria-controls")); let now = -1;
  const mark = () => { const t = all[now]; bar.style.setProperty("--x", `${t.offsetLeft}px`); bar.style.setProperty("--w", t.offsetWidth); };
  const go = (t, still) => { const i = all.indexOf(t), dir = Math.sign(i - now); if (!dir) return; now = i; all.forEach((x) => { const on = x === t; x.setAttribute("aria-selected", on); x.tabIndex = on ? 0 : -1; panel(x).hidden = !on; }); mark(); if (!still) { t.scrollIntoView({ block: "nearest", inline: "nearest" }); play(panel(t), [{ transform: `translateX(${dir * 24}px)`, opacity: 0 }, { transform: "none", opacity: 1 }], ms("--mid")); } };
  all.forEach((t) => { t.onclick = () => go(t); }); bar.onkeydown = (e) => rove(all, e, go); go(all.find((t) => t.getAttribute("aria-selected") === "true") ?? all[0], true); new ResizeObserver(mark).observe(bar); document.fonts?.ready.then(mark);
}

// 把浮层放到触发它的元素旁边：放不下就翻到另一边，并且从触发的位置长出来
function place(pop, by, gap = 8) {
  const r = by.getBoundingClientRect(), w = pop.offsetWidth, h = pop.offsetHeight, up = r.bottom + gap + h > innerHeight && r.top - gap - h > 0, x = Math.max(8, Math.min(r.left, innerWidth - w - 8));
  pop.style.left = `${x}px`; pop.style.top = `${up ? r.top - gap - h : r.bottom + gap}px`; pop.style.setProperty("--from", `${r.left + r.width / 2 - x}px ${up ? "100%" : "0%"}`);
}

// 气泡卡片和确认气泡：点一下打开，点外面或按 Esc 关闭（浏览器自带），焦点会回来
function popover(by, pop) {
  by.popoverTargetElement = pop; by.setAttribute("aria-expanded", false); const fix = () => place(pop, by);
  pop.addEventListener("toggle", (e) => { const on = e.newState === "open"; by.setAttribute("aria-expanded", on); if (on) { fix(); addEventListener("scroll", fix, true); addEventListener("resize", fix); } else { removeEventListener("scroll", fix, true); removeEventListener("resize", fix); } });
  pop.querySelectorAll("[data-close]").forEach((b) => b.addEventListener("click", () => { pop.hidePopover(); by.focus(); }));
}

// 菜单：打开后焦点进第一项，方向键移动，打字母跳到那一项，选完焦点回到按钮
function menu(by, pop, pick = () => {}) {
  popover(by, pop); by.setAttribute("aria-haspopup", "menu"); const all = [...pop.querySelectorAll("[role=menuitem]")]; all.forEach((e) => { e.tabIndex = -1; });
  pop.addEventListener("toggle", (e) => { if (e.newState === "open") all[0].focus({ preventScroll: true }); });
  pop.onclick = (e) => { const it = e.target.closest("[role=menuitem]"); if (it) { pop.hidePopover(); by.focus(); pick(it); } };
  pop.onkeydown = (e) => { rove(all, e); if (e.key === "Tab") pop.hidePopover(); if (e.key.length === 1) all.find((x) => x.textContent.trim().toLowerCase().startsWith(e.key.toLowerCase()))?.focus(); };
}

// 下拉选择：打开时停在已选的那一项；选完勾先画好，再收起，看得见选中了什么
function select(by, pop, pick = () => {}) {
  popover(by, pop); by.setAttribute("aria-haspopup", "listbox"); const all = [...pop.querySelectorAll("[role=option]")], text = by.querySelector("span"), on = () => all.find((x) => x.getAttribute("aria-selected") === "true") ?? all[0]; all.forEach((e) => { e.tabIndex = -1; });
  const choose = (o) => { const change = o !== on(); all.forEach((x) => x.setAttribute("aria-selected", x === o)); if (change) { swap(text, o.dataset.label ?? o.textContent.trim()); pick(o); } setTimeout(() => { pop.hidePopover(); by.focus(); }, change ? ms("--fast") : 0); };
  pop.addEventListener("toggle", (e) => { if (e.newState === "open") { pop.style.minWidth = `${by.offsetWidth}px`; place(pop, by); on().focus({ preventScroll: true }); } });
  pop.onclick = (e) => { const o = e.target.closest("[role=option]"); if (o) choose(o); }; pop.onkeydown = (e) => { rove(all, e); if (e.key === "Enter" || e.key === " ") { e.preventDefault(); choose(document.activeElement); } if (e.key === "Tab") pop.hidePopover(); };
  by.addEventListener("keydown", (e) => { if (e.key === "ArrowDown") { e.preventDefault(); pop.showPopover(); } });
}

// 底部导航：底色滑到新的位置，图标轻轻弹一下
function tabbar(nav, go = () => {}) {
  const all = [...nav.querySelectorAll("a")], set = (a) => { all.forEach((x) => x === a ? x.setAttribute("aria-current", "page") : x.removeAttribute("aria-current")); nav.style.setProperty("--at", all.indexOf(a)); }; nav.style.setProperty("--count", all.length); set(all.find((a) => a.hasAttribute("aria-current")) ?? all[0]);
  all.forEach((a) => { a.onclick = (e) => { e.preventDefault(); set(a); play(a.querySelector("svg"), [{ transform: "scale(.8)" }, { transform: "none" }], ms("--slow"), { easing: css("--spring") }); go(a); }; });
}

// 步骤条：走到第 n 步（从 0 开始）。前面的线先走完，下一个点再亮
function steps(list, n) {
  [...list.children].forEach((li, i) => { li.classList.toggle("done", i < n); i === n ? li.setAttribute("aria-current", "step") : li.removeAttribute("aria-current"); const dot = li.querySelector("i"); if (!dot.querySelector("svg")) { dot.replaceChildren(make("b", {}, `${i + 1}`), icon("check")); } dot.style.transitionDelay = i === n && n ? `${ms("--fast")}ms` : ""; });
}

// 页内目录：看到哪一段，标记就滑到哪一条
function anchor(nav) {
  const spot = (a) => document.getElementById(decodeURIComponent(a.hash.slice(1))), all = [...nav.querySelectorAll("a[href^='#']")].filter(spot), spots = all.map(spot); let hold = 0; if (!all.length) return;
  const set = (a) => { if (a.hasAttribute("aria-current")) return; all.forEach((x) => x.removeAttribute("aria-current")); a.setAttribute("aria-current", "true"); nav.style.setProperty("--y", `${a.offsetTop + a.offsetHeight / 2 - 10}px`); if (nav.scrollHeight > nav.clientHeight) nav.scrollTo({ top: a.offsetTop - nav.clientHeight / 2, behavior: calm() ? "auto" : "smooth" }); };
  const look = () => { if (Date.now() < hold) return; const end = scrollY + innerHeight >= document.documentElement.scrollHeight - 4; let k = 0; spots.forEach((s, i) => { if (s.getBoundingClientRect().top < innerHeight * .3) k = i; }); set(all[end ? all.length - 1 : k]); };
  all.forEach((a, i) => { a.onclick = (e) => { e.preventDefault(); set(a); hold = Date.now() + 900; spots[i].scrollIntoView({ behavior: calm() ? "auto" : "smooth" }); history.replaceState(null, "", a.hash); }; }); addEventListener("scroll", look, { passive: true }); addEventListener("resize", look); look();
}

// 输入框：离开时检查，改对了马上消掉错误，填对时画一个勾。check 返回错误说明，没有问题返回空
function field(root, check) {
  const box = root.querySelector("input,textarea"), tip = root.querySelector(".tip > span"), test = () => { const bad = check(box.value.trim()) || ""; root.classList.toggle("wrong", !!bad); root.classList.toggle("fine", !bad && !!box.value); box.setAttribute("aria-invalid", !!bad); if (bad) tip.textContent = bad; return !bad; };
  tip.id ||= `${box.id}-tip`; box.setAttribute("aria-describedby", tip.id); box.addEventListener("blur", () => { if (box.value) test(); }); box.addEventListener("input", (e) => { if (e.isComposing) return; if (root.classList.contains("wrong")) test(); else root.classList.toggle("fine", !!box.value && !check(box.value.trim())); });
  return () => { root.classList.remove("wrong"); void root.offsetWidth; const ok = test(); if (!ok) box.focus(); return ok; };
}

// 验证码：只有一个真的输入框，所以粘贴、短信自动填充和退格都正常。填满后调用 full
function otp(root, full = () => {}) {
  const box = root.querySelector("input"), cells = [...root.querySelectorAll("i")]; cells.forEach((c, i) => c.style.setProperty("--n", i));
  const show = () => { box.value = box.value.replace(/\D/g, "").slice(0, cells.length); const v = box.value; cells.forEach((c, i) => { if (c.textContent !== (v[i] ?? "")) c.replaceChildren(...(v[i] ? [make("b", {}, v[i])] : [])); c.classList.toggle("at", document.activeElement === box && i === Math.min(v.length, cells.length - 1)); }); const ok = v.length === cells.length, was = root.classList.contains("done"); root.classList.toggle("done", ok); if (ok && !was) full(v); };
  ["input", "focus", "blur"].forEach((t) => box.addEventListener(t, show)); box.addEventListener("select", () => box.setSelectionRange(box.value.length, box.value.length)); show();
}

// 搜索：边打边缩小，命中的字标出来；没有结果时给出最接近的。items 是 {name, img, words, note}
function search(root, items, pick = () => {}) {
  const box = root.querySelector("input"), list = root.querySelector("[role=listbox]"); list.id ||= `${box.id}-list`; let found = [], at = 0; box.setAttribute("role", "combobox"); box.setAttribute("aria-controls", list.id); box.setAttribute("aria-autocomplete", "list"); box.autocomplete = "off";
  const open = (on) => { box.setAttribute("aria-expanded", on); if (!on) box.removeAttribute("aria-activedescendant"); };
  const mark = (i) => { at = i; [...list.querySelectorAll("[role=option]")].forEach((e, k) => { e.classList.toggle("at", k === i); e.setAttribute("aria-selected", k === i); if (k === i) { box.setAttribute("aria-activedescendant", e.id); e.scrollIntoView({ block: "nearest" }); } }); };
  const fill = () => {
    const q = box.value.trim().toLowerCase(), hit = items.filter((x) => (x.name + (x.words ?? "")).toLowerCase().includes(q)), near = hit.length ? hit : items.filter((x) => [...q].some((c) => (x.name + (x.words ?? "")).toLowerCase().includes(c))); found = (near.length ? near : items).slice(0, 5);
    const name = (t) => { const i = q ? t.toLowerCase().indexOf(q) : -1; return i < 0 ? [t] : [t.slice(0, i), make("mark", {}, t.slice(i, i + q.length)), t.slice(i + q.length)]; };
    const old = new Map([...list.querySelectorAll("[role=option]")].map((e) => [e.dataset.name, e.getBoundingClientRect().top])), rows = found.map((x, i) => { const e = make("div", { id: `${list.id}-${i}`, onpointerdown: (ev) => ev.preventDefault(), onclick: () => choose(i), onpointermove: () => at !== i && mark(i) }, ...(x.img ? [make("img", { src: x.img, alt: "" })] : []), make("span", {}, ...name(x.name)), ...(x.note ? [make("small", {}, x.note)] : [])); e.setAttribute("role", "option"); e.dataset.name = x.name; return e; });
    list.replaceChildren(...(hit.length ? [] : [make("p", { className: "none" }, `没有“${box.value.trim()}”，看看这些`)]), ...rows); rows.forEach((e) => { const y = old.get(e.dataset.name), d = y - e.getBoundingClientRect().top; if (d) play(e, [{ transform: `translateY(${d}px)` }, { transform: "none" }], ms("--mid")); }); open(true); mark(0);
  };
  const choose = (i) => { box.value = found[i].name; open(false); pick(found[i]); }; open(false);
  box.addEventListener("input", (e) => { if (!e.isComposing) fill(); }); box.addEventListener("compositionend", fill); box.addEventListener("click", fill); box.addEventListener("blur", () => open(false));
  box.addEventListener("keydown", (e) => { if (e.isComposing) return; const d = { ArrowDown: 1, ArrowUp: -1 }[e.key], on = box.getAttribute("aria-expanded") === "true"; if (d) { e.preventDefault(); on ? mark((at + d + found.length) % found.length) : fill(); } if (e.key === "Enter" && on) { e.preventDefault(); choose(at); } if (e.key === "Escape" && on) { e.preventDefault(); e.stopPropagation(); open(false); } });
}

// 滑动选择：数字贴着手指走。say 把数值写成人话
function slider(root, say = (v) => v) {
  const box = root.querySelector("input"), out = root.querySelector("output"), show = () => { const t = `${say(+box.value)}`; root.style.setProperty("--v", (box.value - box.min) / (box.max - box.min)); out.textContent = t; box.setAttribute("aria-valuetext", t); };
  box.addEventListener("input", show); show();
}

// 数量：加的时候新数字从下面来，减的时候从上面来；按住不放会连续变
function stepper(root, { min = 0, max = 99, change = () => {} } = {}) {
  const [less, more] = root.querySelectorAll("button"), out = root.querySelector("output"); let n = +out.textContent, wait, held = false;
  const limit = () => { less.setAttribute("aria-disabled", n <= min); more.setAttribute("aria-disabled", n >= max); }, add = (d) => { const to = Math.max(min, Math.min(max, n + d)); if (to === n) return play(out, [{ transform: "none" }, { transform: `translateX(${d * 4}px)` }, { transform: "none" }], ms("--mid")); n = to; swap(out, `${n}`, d); limit(); change(n); };
  for (const [b, d] of [[less, -1], [more, 1]]) { b.onpointerdown = (e) => { if (e.button) return; held = false; const again = (t) => { wait = setTimeout(() => { held = true; add(d); again(Math.max(60, t * .82)); }, t); }; again(420); }; b.onpointerup = b.onpointerleave = b.onpointercancel = () => clearTimeout(wait); b.onclick = () => { if (!held) add(d); held = false; }; }
  limit();
}

// 日期：先点开始，再点结束，中间的底色铺过去；点得比开始早，就重新开始。off 返回不能选的原因，note 返回日期下面的小字
function calendar(root, { from = new Date(), off = () => "", note = () => "", change = () => {}, single = false } = {}) {
  let y = from.getFullYear(), m = from.getMonth(), a = null, b = null, at = null; const key = (d) => d.getFullYear() * 1e4 + d.getMonth() * 100 + d.getDate(), title = make("b"), view = make("div", { className: "view" }), arrow = (d, t) => { const e = make("button", { type: "button", onclick: () => turn(d) }, icon(d < 0 ? "left" : "right")); e.setAttribute("aria-label", t); return e; }; title.setAttribute("aria-live", "polite");
  root.replaceChildren(make("header", {}, arrow(-1, "上个月"), title, arrow(1, "下个月")), make("div", { className: "week", ariaHidden: "true" }, ...[..."一二三四五六日"].map((x) => make("span", {}, x))), view);
  function days(dir = 0) {
    const last = new Date(y, m + 1, 0).getDate(), skip = (new Date(y, m, 1).getDay() + 6) % 7, grid = make("div", { className: "days" }); title.textContent = `${y} 年 ${m + 1} 月`;
    for (let i = 1; i <= last; i++) { const d = new Date(y, m, i), why = off(d), small = note(d), e = make("button", { type: "button", title: why, onclick: () => choose(d) }, `${i}`, ...(small && !why ? [make("small", {}, small)] : [])); if (i === 1) e.style.gridColumnStart = skip + 1; e.dataset.d = key(d); e.setAttribute("aria-label", `${m + 1} 月 ${i} 日${small ? `，${small}` : ""}${why ? `，${why}` : ""}`); if (why) e.setAttribute("aria-disabled", true); grid.append(e); }
    view.replaceChildren(grid); paint(); if (dir) play(grid, [{ transform: `translateX(${dir * 40}px)`, opacity: 0 }, { transform: "none", opacity: 1 }], ms("--mid"));
  }
  function paint() { const list = [...view.querySelectorAll("button")], stop = +(list.find((e) => +e.dataset.d === (at && key(at))) ?? list.find((e) => !e.hasAttribute("aria-disabled")) ?? list[0]).dataset.d; let n = 0; list.forEach((e) => { const d = +e.dataset.d, inside = a && b && d >= key(a) && d <= key(b); e.className = [a && d === key(a) && "first", (b ? d === key(b) : a && d === key(a)) && "last", inside && key(a) !== key(b) && "in"].filter(Boolean).join(" "); if (inside) e.style.setProperty("--n", n++); e.setAttribute("aria-pressed", !!(inside || (a && d === key(a)))); e.tabIndex = d === stop ? 0 : -1; }); }
  function choose(d) { if (off(d)) return; at = d; if (single) { a = b = d; } else if (!a || b || d < a) { a = d; b = null; } else b = d; paint(); change(a, b); }
  function turn(d) { m += d; if (m < 0) { m = 11; y--; } if (m > 11) { m = 0; y++; } days(d); }
  view.onkeydown = (e) => { const d = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[e.key]; if (!d) return; e.preventDefault(); const v = +e.target.closest("button").dataset.d, to = new Date(Math.floor(v / 1e4), Math.floor(v / 100) % 100, v % 100 + d), dir = Math.sign(to.getFullYear() * 12 + to.getMonth() - y * 12 - m); at = to; dir ? turn(dir) : paint(); view.querySelector(`[data-d="${key(to)}"]`).focus(); };
  days();
}

// 上传：选、拖、粘贴都行。send(文件, 报进度) 返回 Promise；失败的留在原处，点一下重试
function upload(root, send, say = () => {}) {
  const input = root.querySelector("input"), spot = root.querySelector(".add"); let depth = 0;
  const add = (files) => { for (const f of files) { if (!f.type.startsWith("image/")) { say(`${f.name} 不是图片，没有添加`); continue; } const url = URL.createObjectURL(f), text = make("figcaption", {}, "等待上传"), off = make("button", { type: "button", onclick: () => { gone = true; leave(box).then(() => URL.revokeObjectURL(url)); spot.querySelector("input").focus(); } }, icon("close")), box = make("figure", {}, make("img", { src: url, alt: f.name }), text, off); let gone = false; off.setAttribute("aria-label", `移除 ${f.name}`); root.insertBefore(box, spot); play(box, [{ transform: "scale(.8)", opacity: 0 }, { transform: "none", opacity: 1 }], ms("--mid"), { easing: css("--spring") });
    const go = async () => { text.hidden = false; box.onclick = null; try { await send(f, (p) => { box.style.setProperty("--p", p); text.textContent = `${Math.round(p * 100)}%`; }); if (gone) return; box.style.setProperty("--p", 1); text.hidden = true; say(`${f.name} 传好了`); } catch { text.textContent = "没传上，点一下重试"; box.onclick = (e) => { if (!off.contains(e.target)) go(); }; } }; go(); } };
  input.onchange = () => { add([...input.files]); input.value = ""; }; root.ondragenter = () => { depth++; root.classList.add("over"); }; root.ondragleave = () => { if (!--depth) root.classList.remove("over"); }; root.ondragover = (e) => e.preventDefault(); root.ondrop = (e) => { e.preventDefault(); depth = 0; root.classList.remove("over"); add([...e.dataTransfer.files]); }; root.onpaste = (e) => add([...e.clipboardData.files]); return add;
}

// 从列表里拿走一条：它先滑出去，其余的再合拢，焦点交给旁边一条。返回放回去的办法，放回时焦点也回来
async function leave(item) {
  const list = item.parentNode, next = item.nextSibling, rest = [...list.children].filter((e) => e !== item), old = new Map(rest.map((e) => [e, e.getBoundingClientRect()]));
  const shut = () => rest.forEach((e) => { const a = old.get(e), b = e.getBoundingClientRect(), x = a.left - b.left, y = a.top - b.top; if (x || y) play(e, [{ transform: `translate(${x}px, ${y}px)` }, { transform: "none" }], ms("--mid")); });
  await play(item, [{ transform: "none", opacity: 1 }, { transform: "translateX(24px)", opacity: 0 }], ms("--fast"), { easing: "ease-in" });
  const was = item.contains(document.activeElement) ? document.activeElement : null, near = item.nextElementSibling ?? item.previousElementSibling; item.remove(); shut(); if (was) near?.querySelector("button, a, input")?.focus({ preventScroll: true });
  return () => { rest.forEach((e) => old.set(e, e.getBoundingClientRect())); list.insertBefore(item, next?.parentNode === list ? next : null); was?.focus({ preventScroll: true }); shut(); play(item, [{ transform: "translateX(24px)", opacity: 0 }, { transform: "none", opacity: 1 }], ms("--mid")); };
}

// 角标：数字变了才动一下；超过 99 写 99+，到 0 缩没
function badge(b, n) {
  const was = +(b.dataset.n ?? 0); b.dataset.n = n; if (n === was && b.textContent) return; if (n) swap(b, n > 99 ? "99+" : `${n}`, n > was ? 1 : -1);
  if (n > was) play(b, [{ transform: was ? "none" : "scale(0)" }, { transform: "scale(1.3)", offset: .5 }, { transform: "none" }], ms("--slow"));
}

// 轮播：用浏览器自己的滚动，手指怎么划都顺；不自动播放
function carousel(root) {
  const list = root.querySelector("ul"), all = [...list.children], [prev, next] = [root.querySelector(".prev"), root.querySelector(".next")], dots = root.querySelector(".dots"); dots.replaceChildren(...all.map(() => make("i"))); let now = -1; list.tabIndex = 0;
  const go = (i) => list.scrollTo({ left: i * list.clientWidth, behavior: calm() ? "auto" : "smooth" }), look = () => { const i = Math.round(list.scrollLeft / list.clientWidth); if (i === now) return; now = i; [...dots.children].forEach((d, k) => d.classList.toggle("at", k === i)); prev.setAttribute("aria-disabled", !i); next.setAttribute("aria-disabled", i === all.length - 1); all.forEach((e, k) => { e.inert = k !== i; }); };
  prev.onclick = () => go(Math.max(0, now - 1)); next.onclick = () => go(Math.min(all.length - 1, now + 1)); list.onkeydown = (e) => { const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (d) { e.preventDefault(); go(Math.max(0, Math.min(all.length - 1, now + d))); } }; list.addEventListener("scroll", look, { passive: true }); new ResizeObserver(() => list.scrollTo({ left: now * list.clientWidth })).observe(list); look();
}

// 图片：先是照片的平均色，加载好了从模糊变清楚；打不开时可以点一下重试
function photo(box) {
  const img = box.querySelector("img"), ok = () => { box.classList.remove("lost"); box.classList.add("ready"); }, bad = () => { box.classList.remove("ready"); box.classList.add("lost"); };
  img.addEventListener("load", ok); img.addEventListener("error", bad); if (img.complete && img.src) img.naturalWidth ? ok() : bad(); box.addEventListener("click", () => { if (box.classList.contains("lost")) { const s = img.src; img.src = ""; img.src = s; } });
}

// 分步引导：亮框从一个地方滑到下一个地方。list 是 [元素, 标题, 说明]
function tour(list, end = () => {}) {
  let i = 0; const hole = make("div", { className: "hole" }), title = make("h3", { id: "ui-tour-title" }), text = make("p"), count = make("small"), next = make("button", { className: "ui-button main", onclick: () => i === list.length - 1 ? box.close() : go(i + 1) }), box = make("dialog", { className: "ui-tour" }, hole, make("div", { className: "card" }, title, text, make("footer", {}, count, make("button", { className: "ui-button text", onclick: () => box.close() }, "不看了"), next))), card = box.lastChild; box.setAttribute("aria-labelledby", title.id);
  const put = () => { const r = list[i][0].getBoundingClientRect(), p = 8, low = r.bottom + p + 12 + card.offsetHeight < innerHeight; Object.assign(hole.style, { left: `${r.left - p}px`, top: `${r.top - p}px`, width: `${r.width + p * 2}px`, height: `${r.height + p * 2}px` }); Object.assign(card.style, { left: `${Math.max(12, Math.min(r.left - p, innerWidth - card.offsetWidth - 12))}px`, top: `${low ? r.bottom + p + 12 : Math.max(12, r.top - p - 12 - card.offsetHeight)}px` }); };
  const go = (n) => { i = n; title.textContent = list[i][1]; text.textContent = list[i][2]; count.textContent = `${i + 1} / ${list.length}`; next.textContent = i === list.length - 1 ? "知道了" : "下一步"; list[i][0].scrollIntoView({ block: "center" }); put(); next.focus(); };
  document.body.append(box); box.onclose = () => { removeEventListener("resize", put); box.remove(); end(); }; box.showModal(); addEventListener("resize", put); go(0); play(box, [{ opacity: 0 }, { opacity: 1 }], ms("--mid"));
}

// 弹窗：点遮罩能不能关由 easy 决定，里面有输入内容时不要开。关闭后焦点由浏览器还给触发的按钮
function dialog(by, box, { easy = true } = {}) {
  by.addEventListener("click", () => box.showModal()); box.addEventListener("click", (e) => { if (e.target.closest("[data-close]") || (easy && e.target === box && outside(e, box))) box.close(); });
}
const outside = (e, box) => { const r = box.getBoundingClientRect(); return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom; };

// 抽屉：手机上按住把手往下拖，拖过三分之一或快速一划就关，否则弹回去
function sheet(by, box) {
  dialog(by, box); const grip = box.querySelector(".grip"); let y = null, last = null, speed = 0; if (!grip) return;
  grip.onpointerdown = (e) => { y = e.clientY; last = [y, e.timeStamp]; speed = 0; box.classList.add("hold"); grip.setPointerCapture(e.pointerId); };
  grip.onpointermove = (e) => { if (y === null) return; const dt = e.timeStamp - last[1]; if (dt > 0) speed = (e.clientY - last[0]) / dt; last = [e.clientY, e.timeStamp]; box.style.setProperty("--drag", `${Math.max(0, e.clientY - y)}px`); };
  grip.onpointerup = grip.onpointercancel = (e) => { if (y === null) return; const d = e.clientY - y; y = null; box.classList.remove("hold"); void box.offsetWidth; if (e.type === "pointerup" && (d > box.offsetHeight / 3 || (d > 30 && speed > .5))) { box.close(); setTimeout(() => box.style.removeProperty("--drag"), ms("--mid")); } else box.style.setProperty("--drag", "0px"); };
}

// 轻提示：同一件事再发生时改这一条，不叠一排。undo 有值时出现撤销，停 8 秒；鼠标移上去暂停
function toast(text, { undo, id = text } = {}) {
  const area = document.querySelector(".ui-toasts") ?? document.body.appendChild(make("div", { className: "ui-toasts" })); area.setAttribute("role", "status"); area.popover = "manual"; if (area.matches(":popover-open")) area.hidePopover(); area.showPopover(); // 每次重新打开，保证在弹窗上面
  const old = [...area.children].map((e) => [e, e.getBoundingClientRect().top]), same = old.find(([e]) => e.dataset.id === id)?.[0], bar = make("i"), shut = () => { if (!box.isConnected) return; play(box, [{ opacity: 1, transform: "none" }, { opacity: 0, transform: "translateY(8px)" }], ms("--fast"), { easing: "ease-in" }).then(() => { box.remove(); if (!area.children.length) area.hidePopover(); }); };
  const box = make("div", {}, make("span", {}, text), ...(undo ? [make("button", { onclick: () => { undo(); shut(); } }, "撤销")] : []), bar); box.dataset.id = id; box.style.setProperty("--stay", undo ? "8s" : "4s"); bar.onanimationend = shut; same ? same.replaceWith(box) : area.append(box); while (area.children.length > 3) area.firstChild.remove();
  old.forEach(([e, t]) => { const d = t - e.getBoundingClientRect().top; if (e.isConnected && d) play(e, [{ transform: `translateY(${d}px)` }, { transform: "none" }], ms("--mid")); }); if (!same) play(box, [{ transform: "translateY(100%) scale(.96)", opacity: 0 }, { transform: "none", opacity: 1 }], ms("--mid"), { easing: css("--spring") }); return shut;
}

// 通知：要用户看一眼、可能要去处理的事。不会自己消失，可以往右划走
function notice({ title, text, img, act, go }) {
  const area = document.querySelector(".ui-notices") ?? document.body.appendChild(make("div", { className: "ui-notices" })); area.setAttribute("role", "region"); area.setAttribute("aria-label", "通知"); area.popover = "manual"; if (!area.matches(":popover-open")) area.showPopover();
  const old = [...area.children].map((e) => [e, e.getBoundingClientRect().top]), off = make("button", { className: "off", onclick: () => shut() }, icon("close")), box = make("div", {}, ...(img ? [make("img", { src: img, alt: "" })] : []), make("b", {}, title), off, make("p", {}, text), ...(act ? [make("button", { className: "act", onclick: () => { shut(); go?.(); } }, act)] : [])); off.setAttribute("aria-label", `关闭通知：${title}`); box.setAttribute("role", "status"); let x = null;
  const shut = (from = 0) => { play(box, [{ transform: `translateX(${from}px)`, opacity: 1 }, { transform: "translateX(110%)", opacity: 0 }], ms("--mid"), { easing: "ease-in" }).then(() => { const rest = [...area.children].filter((e) => e !== box).map((e) => [e, e.getBoundingClientRect().top]); box.remove(); rest.forEach(([e, t]) => { const d = t - e.getBoundingClientRect().top; if (d) play(e, [{ transform: `translateY(${d}px)` }, { transform: "none" }], ms("--mid")); }); if (!area.children.length) area.hidePopover(); }); };
  box.style.touchAction = "pan-y"; box.onpointerdown = (e) => { if (!e.target.closest("button")) { x = e.clientX; box.setPointerCapture(e.pointerId); } }; box.onpointermove = (e) => { if (x !== null) box.style.transform = `translateX(${Math.max(0, e.clientX - x)}px)`; }; box.onpointerup = box.onpointercancel = (e) => { if (x === null) return; const d = Math.max(0, e.clientX - x); x = null; box.style.transform = ""; d > 90 ? shut(d) : d && play(box, [{ transform: `translateX(${d}px)` }, { transform: "none" }], ms("--mid")); };
  area.prepend(box); old.forEach(([e, t]) => play(e, [{ transform: `translateY(${t - e.getBoundingClientRect().top}px)` }, { transform: "none" }], ms("--mid"))); play(box, [{ transform: "translateX(110%)" }, { transform: "none" }], ms("--slow")); return shut;
}

// 进度：v 从 0 到 1。条和圆环都能用；到头变成完成的颜色
function progress(root, v, text = `${Math.round(v * 100)}%`) {
  root.style.setProperty("--p", v); root.classList.toggle("done", v >= 1); const out = root.querySelector("output"); if (out) out.textContent = text; const bar = root.querySelector("[role=progressbar]") ?? root; bar.setAttribute("aria-valuenow", Math.round(v * 100)); bar.setAttribute("aria-valuetext", text);
}

// 骨架换成真的内容：位置和大小一样，所以只是慢慢显出来，不跳
function ready(bones, content) { bones.replaceWith(content); return play(content, [{ opacity: 0 }, { opacity: 1 }], ms("--mid")); }
