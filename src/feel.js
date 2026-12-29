// 手感：给出能直接用的代码，并在真实浏览器里上手量一遍
import { readFileSync } from "node:fs";
import { launch, openPage } from "./audit.js";

const source = readFileSync(new URL("../examples/feel.js", import.meta.url), "utf8").replace(/\r\n/g, "\n");
export const FEEL_CODE = source.trim();

export const FEEL_RULES = [
  "先做操作，再做画面：用灰块把最关键的那一下做出来，自己来回用 20 次，顺了再上颜色和图片",
  "按下就有反应，不等松手：颜色、形状或位置在 100 毫秒内变",
  "手在动，画面贴着手走，中间不加过渡；手指挡得住的东西，把读数放到手指上方",
  "松手接着手的速度走，不要从零开始，也不要跳过去；用速度判断去哪里，不只看拖了多远",
  "动到一半能抓住、能改主意。会挡住下一次操作的动画，一律删掉",
  "拉到尽头越拉越紧，松手弹回来，让人知道到头了，不是坏了",
  "做的过程就看得到结果：金额、几点到、剩多少，跟着手变，不用松手以后再看",
  "做错了一步撤回，回到原来的样子；能撤销就不弹窗问",
  "拖和按住都有另一种做法：点一下的按钮，加上方向键或空格，结果一样",
  "一眼看得出能这样做：露出一角、把手、鼠标形状，或者第一次来时自己动一小下，不靠说明文字",
];

const wait = (page, ms) => page.waitForTimeout(ms);
const frames = (page, n = 2) => page.evaluate((k) => new Promise((ok) => { const f = () => (k-- > 0 ? requestAnimationFrame(f) : ok()); f(); }), n);

// 只读位置，不改页面
function place(sel) {
  const e = document.querySelector(sel); if (!e) return null;
  const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2, r.width, r.height];
}

export async function testFeel({ url, platform, target, action, by, hold_ms, follow, follow_kind = "move", result, undo, keys, focus, before }) {
  const browser = await launch();
  const checks = [], add = (name, ok, say, bad) => checks.push({ name, ok, say: ok && bad ? "" : say || bad });
  try {
    const errors = []; let page;
    // 每一段都用全新的页面，免得上一段留下的内容混进来
    const fresh = async () => { await page?.context().close(); page = await openPage(browser, { url, platform }); page.on("pageerror", (e) => errors.push(e.message.split("\n")[0])); await setup(); };
    const el = () => page.locator(target).first(), moving = follow || target;
    const read = async () => (result ? (await page.locator(result).first().innerText({ timeout: 3000 })).trim() : null);
    const setup = async () => { for (const s of before ?? []) { await page.locator(s).first().click({ timeout: 5000 }); await wait(page, 500); } await el().scrollIntoViewIfNeeded({ timeout: 5000 }); await wait(page, 300); };
    const at = async () => { const b = await el().boundingBox(); if (!b) throw new Error(`看不到 ${target}`); const v = page.viewportSize(); return [Math.min(Math.max(b.x + b.width / 2, 8), v.width - 8), Math.min(Math.max(b.y + b.height / 2, 8), v.height - 8)]; };
    await fresh();
    // 第一次操作带着页面预热，不算进去
    let p = await at(); await page.mouse.move(p[0], p[1]); await wait(page, 700);

    // 1. 按下
    const snap = async () => { const v = page.viewportSize(), w = Math.min(420, v.width), h = Math.min(320, v.height); return page.screenshot({ clip: { x: Math.max(0, Math.min(v.width - w, p[0] - w / 2)), y: Math.max(0, Math.min(v.height - h, p[1] - h / 2)), width: w, height: h }, scale: "css" }); };
    const cursor = () => page.evaluate(([x, y]) => getComputedStyle(document.elementFromPoint(x, y)).cursor, p);
    const was = await read(); let a = await snap(), still = false;
    for (let i = 0; i < 4 && !still; i++) { await wait(page, 150); const b = await snap(); still = a.equals(b); a = b; }
    const c0 = await cursor();
    await page.mouse.down(); await wait(page, 100); const pressed = !a.equals(await snap()), c1 = await cursor();
    if (still) add("按下有反应", pressed || c0 !== c1, pressed ? "按住 100 毫秒内画面变了" : c0 !== c1 ? "只有鼠标形状变了，触屏上看不到，建议再加一个" : "按住没松手时，画面没有任何变化");

    if (action === "hold") {
      const s1 = await read(); await wait(page, Math.max(200, hold_ms * .5)); const s2 = await read(), mid = await snap(); await wait(page, Math.max(200, hold_ms * .5)); const s3 = await read();
      add("按住时看得到进展", s1 !== s2 || s2 !== s3 || !mid.equals(await snap()), "", "按住的过程里，数字和画面都没有动");
      await page.mouse.up(); await wait(page, 60); const e1 = await read(); await wait(page, 500);
      add("松手就停", result ? /\d/.test(e1) ? Math.abs(parseFloat(e1.match(/[\d.]+/)[0]) - parseFloat((await read()).match(/[\d.]+/)?.[0] ?? "0")) <= parseFloat(e1.match(/[\d.]+/)[0]) * .1 + 1 : true : true, "", "松手以后还在往上加");
    } else {
      // 2. 跟手：一小步一小步走，每一步之后过两帧看落后多少
      const n = 14, len = Math.hypot(...by), lag = []; let first = null, changed = 0, gaps = null;
      await page.evaluate(() => { const g = (window.__gaps = []); let l = 0; const f = (t) => { if (l) g.push(t - l); l = t; if (window.__gaps === g) requestAnimationFrame(f); }; requestAnimationFrame(f); window.__hits = 0; new MutationObserver(() => window.__hits++).observe(document, { subtree: true, childList: true, attributes: true, characterData: true }); });
      for (let i = 1; i <= n; i++) {
        const h0 = await page.evaluate(() => window.__hits);
        await page.mouse.move(p[0] + by[0] * i / n, p[1] + by[1] * i / n); await frames(page);
        if ((await page.evaluate(() => window.__hits)) > h0) changed++;
        const b = await page.evaluate(place, moving);
        // 前两步可能还没过“算不算拖”的门槛，从第三步起量
        if (b && i === 3) first = [b, i]; if (b && first && i > 3) { const k = (i - first[1]) / n, along = ((b[0] - first[0][0]) * by[0] + (b[1] - first[0][1]) * by[1]) / len; lag.push(Math.abs(along - len * k)); }
      }
      gaps = await page.evaluate(() => { const g = window.__gaps; window.__gaps = null; return g; });
      if (follow_kind === "change") add("跟着手变", changed >= n * .6, `移动 ${n} 小步，画面跟着变了 ${changed} 次`);
      else { const worst = Math.round(Math.max(...lag, 0)); add("跟手", lag.length > 0 && worst <= 10, lag.length ? `最多落后手 ${worst} 像素，目标 10 像素以内` : `找不到跟着手走的 ${moving}`); }
      const slow = gaps.filter((g) => g > 50).length; add("不卡", slow <= 2, `拖动时有 ${slow} 帧超过 50 毫秒`);
      add("不会误选文字", !(await page.evaluate(() => String(getSelection()))), "", "拖动时把页面上的字选中了，给被拖的元素加 user-select: none");
      if (platform === "mobile-web") add("不和页面滚动打架", (await page.evaluate((s) => { let e = document.querySelector(s); for (; e; e = e.parentElement) if (getComputedStyle(e).touchAction !== "auto") return true; return false; }, target)), "", "手指一拖，页面会跟着滚。给被拖的元素写 touch-action（只横着拖写 pan-y）");

      // 3. 松手：逐帧看有没有跳
      const trace = () => page.evaluate(([sel, ms]) => new Promise((ok) => { const out = [], t0 = performance.now(), f = () => { const r = document.querySelector(sel)?.getBoundingClientRect(); out.push([performance.now() - t0, r ? r.left + r.width / 2 : 0, r ? r.top + r.height / 2 : 0, r ? r.width : 0]); performance.now() - t0 < ms ? requestAnimationFrame(f) : ok(out); }; f(); }), [moving, 1600]);
      if (follow_kind === "move") {
        const q = trace(); await page.mouse.up(); const t = await q, d = t.slice(1).map((b, i) => [b[0], Math.hypot(b[1] - t[i][1], b[2] - t[i][2])]), total = Math.hypot(t.at(-1)[1] - t[0][1], t.at(-1)[2] - t[0][2]), jump = Math.max(...d.map((x) => x[1]), 0), rest = d.filter((x) => x[1] > .5).at(-1)?.[0] ?? 0;
        add("松手不跳", !(total > 60 && jump > total * .6), `松手后走了 ${Math.round(total)} 像素，一帧里最多 ${Math.round(jump)} 像素`);
        add("停得下来", rest <= 1100, `松手后 ${Math.round(rest)} 毫秒停稳，目标 1100 毫秒以内`);
        // 4. 半路抓住
        p = await at(); await page.mouse.move(p[0], p[1]); await page.mouse.down(); for (let i = 1; i <= 5; i++) { await page.mouse.move(p[0] - by[0] * i / 9, p[1] - by[1] * i / 9); await wait(page, 12); } await page.mouse.up(); await wait(page, 70);
        const m0 = await page.evaluate(place, moving); await frames(page); const m1 = await page.evaluate(place, moving);
        if (m0 && m1 && Math.hypot(m1[0] - m0[0], m1[1] - m0[1]) > 1.5) {
          await page.mouse.down(); await frames(page, 2); const s0 = await page.evaluate(place, moving); await wait(page, 120); const s1 = await page.evaluate(place, moving); await page.mouse.up();
          add("半路能抓住", Math.hypot(s1[0] - s0[0], s1[1] - s0[1]) <= 6, `动画走到一半按下去，又自己走了 ${Math.round(Math.hypot(s1[0] - s0[0], s1[1] - s0[1]))} 像素，应该停在手里`);
        }
      } else await page.mouse.up();
    }

    // 5. 撤销
    if (undo && result) {
      await fresh(); p = await at(); const s0 = await read();
      await page.mouse.move(...p); await page.mouse.down();
      if (action === "hold") await wait(page, hold_ms); else for (let i = 1; i <= 10; i++) { await page.mouse.move(p[0] + by[0] * i / 10, p[1] + by[1] * i / 10); await wait(page, 16); }
      await wait(page, 100); await page.mouse.up(); await wait(page, 900); const s1 = await read();
      if (undo.press) await page.keyboard.press(undo.press); else await page.locator(undo.click).first().click({ timeout: 5000 });
      await wait(page, 900); const s2 = await read();
      add("做错能撤回", s0 !== s1 && s2 === s0, s0 === s1 ? `操作前后 ${result} 都是“${s0.slice(0, 30)}”，没有变化` : `原来“${s0.slice(0, 30)}”，操作后“${s1.slice(0, 30)}”，撤回后“${s2.slice(0, 30)}”`);
    } else add("做错能撤回", false, "没有填怎么撤回（undo）和看哪里（result）。撤不回来就先加上");

    // 6. 不用拖也不用按住
    const keyName = keys?.map((k) => (k === " " ? "空格" : k)).join("、");
    if (keys?.length && result) {
      await fresh(); await page.locator(focus || target).first().focus({ timeout: 5000 }); const s0 = await read();
      for (const k of keys) { if (action === "hold") { await page.keyboard.down(k); await wait(page, hold_ms); await page.keyboard.up(k); } else await page.keyboard.press(k); await wait(page, 120); } await wait(page, 900); const s1 = await read();
      add("键盘也能做", s0 !== s1, s0 === s1 ? `按了 ${keyName}，${result} 没有变化` : `按 ${keyName} 后变成“${s1.slice(0, 30)}”`);
    } else add("键盘也能做", false, "没有填按哪些键（keys）。不用鼠标做不到就先加上");
    if (errors.length) add("没有报错", false, errors.slice(0, 3).join("；"));
    return { checks, was, shot: await page.screenshot({ type: "jpeg", quality: 65, scale: "css" }) };
  } finally { await browser.close(); }
}
