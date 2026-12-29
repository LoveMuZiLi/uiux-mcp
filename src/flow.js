// 按步骤真实操作页面，测量反馈速度、布局跳动、焦点和报错
import { launch, openPage } from "./audit.js";

const LOCAL = ["localhost", "127.0.0.1", "[::1]"];

function watch() {
  const w = (window.__uiuxFlow = { start: 0, first: 0, last: 0, shift: 0, motion: 0 });
  const mark = () => { if (!w.start) w.start = performance.now(); };
  for (const t of ["pointerdown", "keydown", "input"]) addEventListener(t, mark, { capture: true });
  const seen = () => {
    if (!w.start) return;
    w.last = performance.now();
    if (!w.first) w.first = w.last;
  };
  // 倒计时的细线：匀速走 3 秒以上、不到 8 像素粗。它在表示剩下的时间，不是让人等的过渡
  const timer = (a, t) => { const b = a.effect.target?.getBoundingClientRect(); return t.activeDuration >= 3000 && b && Math.min(a.effect.target.offsetHeight || b.height, a.effect.target.offsetWidth || b.width) <= 8 && a.effect.getKeyframes().every((k) => k.easing === "linear"); };
  // 记下操作后出现的过渡有多长，循环动画和倒计时不算
  const look = () => {
    if (window.__uiuxFlow !== w) return;
    if (w.start) for (const a of document.getAnimations()) { const t = a.effect?.getComputedTiming(); if (t && t.iterations !== Infinity && Number.isFinite(t.endTime) && t.activeDuration > 1 && !timer(a, t)) w.motion = Math.max(w.motion, t.endTime); }
    requestAnimationFrame(look);
  };
  requestAnimationFrame(look);
  // 键盘操作把焦点移到别处，也是用户能看到的反馈；鼠标点按钮自带的聚焦不算
  let byKey = false, keyAt = -1e3;
  addEventListener("keydown", () => { byKey = true; keyAt = performance.now(); }, { capture: true });
  // 按键后输入框里的字变了，用户看得到；脚本直接填的值不算
  addEventListener("input", () => { if (performance.now() - keyAt < 100) seen(); }, { capture: true });
  addEventListener("focusin", () => { if (byKey) seen(); }, { capture: true });
  new MutationObserver(seen).observe(document, { subtree: true, childList: true, attributes: true, characterData: true });
  new PerformanceObserver((l) => l.getEntries().forEach((e) => { if (!e.hadRecentInput) w.shift += e.value; })).observe({ type: "layout-shift" });
}

export function onlyLocal(url, allowRemote) {
  const u = new URL(url);
  if (u.protocol !== "file:" && !LOCAL.includes(u.hostname) && !allowRemote) {
    throw new Error("这个工具会真实点击和输入。非本机地址需要先征得用户同意，再把 allow_remote 设为 true。");
  }
}

export async function testFlow({ url, platform, steps, allowRemote }) {
  onlyLocal(url, allowRemote);
  const browser = await launch();
  try {
    const page = await openPage(browser, { url, platform });
    const errors = [], dialogs = [];
    page.on("pageerror", (e) => errors.push(e.message.split("\n")[0]));
    page.on("console", (m) => m.type() === "error" && errors.push(m.text().slice(0, 200)));
    page.on("dialog", (d) => { dialogs.push(d.message().slice(0, 100)); d.dismiss().catch(() => {}); });

    const results = [], effort = { actions: 0, click: 0, drag: 0, press: 0, typed: 0, travel: 0 };
    let hand = null, warm = false;
    const reach = async (el) => { const b = await el.boundingBox(); if (!b) return null; const p = [b.x + b.width / 2, b.y + b.height / 2]; if (hand) effort.travel += Math.hypot(p[0] - hand[0], p[1] - hand[1]); hand = p; return p; };
    for (const step of steps) {
      const r = { step, notes: [] };
      results.push(r);
      const [e0, d0, before] = [errors.length, dialogs.length, page.url()];
      await page.evaluate(watch);
      try {
        const el = step.target ? page.locator(step.target) : null;
        if (!["press", "wait", "reload"].includes(step.action) && !el) throw new Error("这个动作需要 target");
        if (step.action === "click") { await el.click({ timeout: 5000, trial: true }); await reach(el); await el.click({ timeout: 5000 }); effort.click++; }
        if (step.action === "fill") { await el.fill(step.value ?? "", { timeout: 5000 }); effort.typed += [...(step.value ?? "")].length; }
        if (step.action === "drag") {
          if (!step.to) throw new Error("drag 需要 to，写要拖到哪里");
          await el.scrollIntoViewIfNeeded({ timeout: 5000 });
          const from = await reach(el); if (!from) throw new Error("看不到要拖的元素");
          await page.mouse.move(...from); await page.mouse.down();
          try {
            await page.mouse.move(from[0] + 8, from[1] + 8, { steps: 3 });
            // 有些落点拿起以后才出现，所以现在才找
            const goal = page.locator(step.to); await goal.waitFor({ state: "visible", timeout: 5000 });
            const to = await reach(goal); await page.mouse.move(...to, { steps: 12 }); await page.mouse.move(to[0] + 1, to[1]);
          } finally { await page.mouse.up(); }
          effort.drag++;
        }
        if (step.action === "reload") { await page.reload({ waitUntil: "load" }); await page.evaluate(watch); warm = false; }
        if (step.action === "hover") await el.hover({ timeout: 5000 });
        if (step.action === "press") {
          if (!step.value) throw new Error("press 需要 value，例如 Enter");
          await (el ? el.press(step.value, { timeout: 5000 }) : page.keyboard.press(step.value)); effort.press++;
        }
        await page.waitForTimeout(step.wait_ms ?? 600);
        if (step.expect) await page.locator(step.expect).first().waitFor({ state: "visible", timeout: 5000 });
      } catch (e) {
        r.failed = e.message.split("\n")[0];
      }
      const m = await page.evaluate(() => {
        const a = document.activeElement;
        return { ...(window.__uiuxFlow || {}), overflow: document.documentElement.scrollWidth > document.documentElement.clientWidth + 1,
          focus: !a || a === document.body ? "没有焦点" : `${a.tagName.toLowerCase()}「${(a.getAttribute("aria-label") || a.innerText || "").trim().slice(0, 20)}」` };
      });
      r.focus = m.focus; r.motion = Math.round(m.motion || 0);
      // 只改 # 后面的部分还在同一页，照常测反馈
      if (page.url().split("#")[0] !== before.split("#")[0]) r.notes.push(`页面地址变为 ${page.url()}`);
      else if (["click", "press", "drag"].includes(step.action) && !r.failed) {
        if (!m.first) r.notes.push("没有检测到页面内容变化，确认用户能看到反馈（纯 CSS 效果测不到）");
        else {
          r.feedback = Math.round(m.first - m.start);
          // 页面刚打开时，第一次操作要连带编译脚本和排版，比平时慢，单独放宽
          r.first = !warm; warm = true;
          if (r.feedback > (r.first ? 300 : 100)) r.notes.push(`反馈偏慢：${r.feedback} 毫秒，目标 ${r.first ? "300 毫秒以内（打开后的第一次操作）" : "100 毫秒以内"}`);
        }
      }
      if (r.motion > 700) r.notes.push(`过渡偏长：${r.motion} 毫秒，常用操作不超过 300 毫秒，大画面转场不超过 500 毫秒`);
      if (m.shift > 0.1 && step.action !== "reload") r.notes.push(`布局跳动 ${m.shift.toFixed(2)}，目标不超过 0.1`);
      if (m.overflow) r.notes.push("操作后出现横向滚动");
      if (errors.length > e0) r.notes.push(`页面报错：${errors.slice(e0).join("；")}`);
      if (dialogs.length > d0) r.notes.push(`弹出浏览器原生对话框（已自动取消）：${dialogs.slice(d0).join("；")}`);
      r.shot = await page.screenshot({ type: "jpeg", quality: 65, scale: "css" });
      if (r.failed) break;
    }
    effort.actions = effort.click + effort.drag + effort.press + results.filter((r) => r.step.action === "fill" && r.step.value).length; effort.travel = Math.round(effort.travel);
    return { results, skipped: steps.length - results.length, effort };
  } finally {
    await browser.close();
  }
}
