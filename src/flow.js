// 按步骤真实操作页面，测量反馈速度、布局跳动、焦点和报错
import { launch, openPage } from "./audit.js";

const LOCAL = ["localhost", "127.0.0.1", "[::1]"];

function watch() {
  const w = (window.__uiuxFlow = { start: 0, first: 0, last: 0, shift: 0 });
  const mark = () => { if (!w.start) w.start = performance.now(); };
  for (const t of ["pointerdown", "keydown", "input"]) addEventListener(t, mark, { capture: true });
  const seen = () => {
    if (!w.start) return;
    w.last = performance.now();
    if (!w.first) w.first = w.last;
  };
  // 键盘操作把焦点移到别处，也是用户能看到的反馈；鼠标点按钮自带的聚焦不算
  let byKey = false;
  addEventListener("keydown", () => { byKey = true; }, { capture: true });
  addEventListener("focusin", () => { if (byKey) seen(); }, { capture: true });
  new MutationObserver(seen).observe(document, { subtree: true, childList: true, attributes: true, characterData: true });
  new PerformanceObserver((l) => l.getEntries().forEach((e) => { if (!e.hadRecentInput) w.shift += e.value; })).observe({ type: "layout-shift" });
}

export async function testFlow({ url, platform, steps, allowRemote }) {
  const u = new URL(url);
  if (u.protocol !== "file:" && !LOCAL.includes(u.hostname) && !allowRemote) {
    throw new Error("这个工具会真实点击和输入。非本机地址需要先征得用户同意，再把 allow_remote 设为 true。");
  }
  const browser = await launch();
  try {
    const page = await openPage(browser, { url, platform });
    const errors = [], dialogs = [];
    page.on("pageerror", (e) => errors.push(e.message.split("\n")[0]));
    page.on("console", (m) => m.type() === "error" && errors.push(m.text().slice(0, 200)));
    page.on("dialog", (d) => { dialogs.push(d.message().slice(0, 100)); d.dismiss().catch(() => {}); });

    const results = [];
    for (const step of steps) {
      const r = { step, notes: [] };
      results.push(r);
      const [e0, d0, before] = [errors.length, dialogs.length, page.url()];
      await page.evaluate(watch);
      try {
        const el = step.target ? page.locator(step.target) : null;
        if (step.action !== "press" && step.action !== "wait" && !el) throw new Error("这个动作需要 target");
        if (step.action === "click") await el.click({ timeout: 5000 });
        if (step.action === "fill") await el.fill(step.value ?? "", { timeout: 5000 });
        if (step.action === "hover") await el.hover({ timeout: 5000 });
        if (step.action === "press") {
          if (!step.value) throw new Error("press 需要 value，例如 Enter");
          await (el ? el.press(step.value, { timeout: 5000 }) : page.keyboard.press(step.value));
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
      r.focus = m.focus;
      // 只改 # 后面的部分还在同一页，照常测反馈
      if (page.url().split("#")[0] !== before.split("#")[0]) r.notes.push(`页面地址变为 ${page.url()}`);
      else if (["click", "press"].includes(step.action) && !r.failed) {
        if (!m.first) r.notes.push("没有检测到页面内容变化，确认用户能看到反馈（纯 CSS 效果测不到）");
        else {
          r.feedback = Math.round(m.first - m.start);
          if (r.feedback > 100) r.notes.push(`反馈偏慢：${r.feedback} 毫秒，目标 100 毫秒以内`);
        }
      }
      if (m.shift > 0.1) r.notes.push(`布局跳动 ${m.shift.toFixed(2)}，目标不超过 0.1`);
      if (m.overflow) r.notes.push("操作后出现横向滚动");
      if (errors.length > e0) r.notes.push(`页面报错：${errors.slice(e0).join("；")}`);
      if (dialogs.length > d0) r.notes.push(`弹出浏览器原生对话框（已自动取消）：${dialogs.slice(d0).join("；")}`);
      r.shot = await page.screenshot({ type: "jpeg", quality: 65, scale: "css" });
      if (r.failed) break;
    }
    return { results, skipped: steps.length - results.length };
  } finally {
    await browser.close();
  }
}
