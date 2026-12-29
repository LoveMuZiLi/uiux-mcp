import { chromium } from "playwright-core";
import { PLATFORMS } from "./platforms.js";

// ---------- 在页面里运行的检测，只读取，不点击、不提交 ----------
function inspect({ mobile, tob, web }) {
  const issues = [];
  const visible = (el) => {
    const r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0 && el.checkVisibility({ opacityProperty: true, visibilityProperty: true });
  };
  const label = (el) => {
    const id = el.id ? `#${el.id}` : "";
    const cls = !id && typeof el.className === "string" && el.className.trim() ? "." + el.className.trim().split(/\s+/)[0] : "";
    const text = (el.innerText || el.getAttribute("aria-label") || el.getAttribute("placeholder") || "").trim().replace(/\s+/g, " ").slice(0, 24);
    return `${el.tagName.toLowerCase()}${id || cls}${text ? `「${text}」` : ""}`;
  };
  const add = (id, area, severity, title, fix, els = []) => {
    if (Array.isArray(els) && !els.length) return;
    const list = Array.isArray(els) ? els : [];
    issues.push({ id, area, severity, title, fix, count: list.length || 1, examples: list.slice(0, 5).map((e) => (typeof e === "string" ? e : label(e))) });
  };
  const all = [...document.body.querySelectorAll("*")].filter(visible);

  // 颜色统一转成 RGBA，兼容 oklch 等写法
  const ctx = Object.assign(document.createElement("canvas"), { width: 1, height: 1 }).getContext("2d", { willReadFrequently: true });
  const cache = new Map();
  const rgba = (c) => {
    if (!cache.has(c)) {
      ctx.clearRect(0, 0, 1, 1);
      ctx.fillStyle = c;
      ctx.fillRect(0, 0, 1, 1);
      const d = ctx.getImageData(0, 0, 1, 1).data;
      cache.set(c, [d[0], d[1], d[2], d[3] / 255]);
    }
    return cache.get(c);
  };
  const over = (f, b) => [0, 1, 2].map((i) => f[i] * f[3] + b[i] * (1 - f[3]));
  // 遇到背景图、滤镜、半透明祖先等算不准的情况返回 null
  const background = (el) => {
    const layers = [];
    for (let e = el; e; e = e.parentElement) {
      const s = getComputedStyle(e);
      if (s.backgroundImage !== "none" || s.backdropFilter !== "none" || s.mixBlendMode !== "normal" || +s.opacity < 1) return null;
      const c = rgba(s.backgroundColor);
      if (c[3] > 0) layers.push(c);
      if (c[3] === 1) break;
      if (s.position === "absolute" || s.position === "fixed") return null;
    }
    return layers.reverse().reduce((b, f) => over(f, b), [255, 255, 255]);
  };
  const L = (rgb) => {
    const [r, g, b] = rgb.map((v) => ((v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const ratio = (a, b) => {
    const [x, y] = [L(a), L(b)].sort((m, n) => n - m);
    return (x + 0.05) / (y + 0.05);
  };

  // 文字
  const texts = all.filter((el) => [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()) && !["SCRIPT", "STYLE", "OPTION"].includes(el.tagName));
  const low = [], small = [], long = [], sizes = new Map();
  let unknown = 0;
  for (const el of texts) {
    const s = getComputedStyle(el), size = parseFloat(s.fontSize);
    sizes.set(size, (sizes.get(size) || 0) + 1);
    if (size < 12) small.push(`${label(el)} ${size}px`);
    const bg = background(el);
    if (!bg) unknown++;
    else if (!el.closest(":disabled,[aria-disabled=true]")) {
      const r = ratio(over(rgba(s.color), bg), bg);
      const need = size >= 24 || (size >= 18.66 && +s.fontWeight >= 700) ? 3 : 4.5;
      if (r < need) low.push(`${label(el)} ${r.toFixed(2)}:1，需要 ${need}:1`);
    }
    if (el.tagName === "P") {
      const t = el.innerText, cjk = (t.match(/[一-鿿]/g) || []).length > t.length / 3;
      const per = el.clientWidth / (cjk ? size : size * 0.5);
      if (t.length > per && per > (cjk ? 50 : 90)) long.push(`${label(el)} 每行约 ${Math.round(per)} 字`);
    }
  }
  add("contrast", "UI", 3, "文字对比度不足", "加深文字或调整背景，直到达到标注的比例", low);
  add("small-text", "UI", 2, "文字小于 12px", "正文放大到平台建议字号，辅助文字不小于 12px", small);
  add("line-length", "UI", 1, "每行文字过长，不易阅读", "给正文设最大宽度：中文约 30–45 字，英文约 45–75 字符", long);
  if (sizes.size > 8) add("type-scale", "UI", 1, `使用了 ${sizes.size} 种字号，层级容易乱`, "收敛到 5–7 档字号", [[...sizes.keys()].sort((a, b) => a - b).join(" / ")]);

  // 布局
  const vw = document.documentElement.clientWidth;
  if (document.documentElement.scrollWidth > vw + 1) {
    const wide = all.filter((el) => el.getBoundingClientRect().right > vw + 1);
    add("overflow-x", "UI", 3, `页面出现横向滚动（内容宽 ${document.documentElement.scrollWidth}px，可视区 ${vw}px）`, "去掉固定宽度，或让宽内容在自己的容器内滚动", wide.length ? wide : ["页面整体"]);
  }

  // 可操作元素
  const actions = all.filter((el) => el.matches("a[href],button,input:not([type=hidden]),select,textarea,[role=button],[role=link],[role=tab],[role=switch],[role=checkbox]"));
  const targets = actions.filter((el) => {
    if (el.matches("a") && getComputedStyle(el).display === "inline" && el.closest("p,li")) return false;
    if (el.matches("input[type=checkbox],input[type=radio]") && el.labels?.length) return false;
    return true;
  });
  const size = (el) => { const r = el.getBoundingClientRect(); return [r.width, r.height]; };
  const show = (el) => `${label(el)} ${size(el).map(Math.round).join("×")}`;
  const min = (el) => Math.min(...size(el));
  add("target-24", "UX", 3, "可点击区域小于 24×24px", "用内边距扩大点击区域", targets.filter((e) => min(e) < 23.5).map(show));
  if (mobile) add("target-44", "UX", 2, "触控区域小于建议的 44×44px", "主要操作扩大到 44×44px，相邻目标留 8px", targets.filter((e) => min(e) >= 23.5 && min(e) < 43.5).map(show));

  const named = (el) => {
    const by = (el.getAttribute("aria-labelledby") || "").split(/\s+/).some((i) => i && document.getElementById(i)?.textContent.trim());
    return by || el.getAttribute("aria-label")?.trim() || el.getAttribute("title")?.trim() || el.textContent.trim() || el.querySelector("img[alt]:not([alt='']),svg title,[aria-label]");
  };
  add("no-name", "UX", 3, "按钮或链接没有名称（常见于纯图标按钮）", "加上文字或 aria-label，并提供悬停提示", actions.filter((el) => !el.matches("input,select,textarea") && !named(el)));

  const fields = actions.filter((el) => el.matches("input:not([type=button]):not([type=submit]):not([type=reset]):not([type=image]),select,textarea"));
  add("no-label", "UX", 3, "输入项没有标签（占位文字不能代替标签）", "加上可见的 label 并与输入框关联", fields.filter((el) => !el.labels?.length && !el.getAttribute("aria-label")?.trim() && !el.getAttribute("aria-labelledby")));
  if (mobile) add("input-zoom", "UX", 2, "输入框字号小于 16px，iOS 聚焦时会放大页面", "输入框字号设为 16px", fields.filter((el) => !el.matches("[type=checkbox],[type=radio],[type=range],[type=color]") && parseFloat(getComputedStyle(el).fontSize) < 16));
  add("fake-button", "UX", 2, "用普通元素加点击事件当按钮，键盘无法操作", "改用 button 或 a 标签", all.filter((el) => el.hasAttribute("onclick") && !el.matches("a[href],button,input,select,textarea,summary,label,[tabindex]")));
  add("bad-link", "UX", 1, "链接没有真实地址，无法新标签打开", "跳转用真实 href，触发动作改用 button", all.filter((el) => el.matches("a[href='#'],a[href^='javascript:']")));
  add("no-alt", "UX", 2, "图片没有 alt 属性", "有含义的图写说明，纯装饰图写 alt=\"\"", all.filter((el) => el.tagName === "IMG" && !el.hasAttribute("alt")));

  // 一致性与模板感
  const styles = all.map((el) => [el, getComputedStyle(el)]);
  const radii = new Map();
  for (const [el, s] of styles) {
    const r = parseFloat(s.borderTopLeftRadius), h = el.getBoundingClientRect().height;
    if (r > 0 && !s.borderTopLeftRadius.includes("%") && r < h / 2 - 0.5) radii.set(r, (radii.get(r) || 0) + 1);
  }
  if (radii.size > 5) add("radius-scale", "UI", 1, `使用了 ${radii.size} 种圆角，不成体系`, "收敛到小、中、大三档", [[...radii.keys()].sort((a, b) => a - b).join(" / ") + " px"]);
  const families = new Set(texts.map((el) => getComputedStyle(el).fontFamily.split(",")[0].trim()));
  if (families.size > 3) add("font-family", "UI", 1, `使用了 ${families.size} 种字体`, "标题和正文各一种，最多再加一种等宽字体", [[...families].join(" / ")]);
  const biggest = Math.max(...sizes.keys());
  const common = [...sizes].sort((a, b) => b[1] - a[1])[0]?.[0];
  if (texts.length > 12 && biggest / common < 1.25) add("flat-type", "UI", 2, `标题和正文字号几乎一样（最大 ${biggest}px，常用 ${common}px），层级不清`, "拉开标题与正文的字号或字重", null);
  add("gradient-text", "UI", 1, "渐变文字，容易显得像模板", "改用纯色，靠字号和字重强调", styles.filter(([, s]) => s.backgroundClip === "text" || s.webkitBackgroundClip === "text").map(([el]) => el));
  add("emoji-icon", "UI", 1, "用表情符号当图标，各系统显示不一致", "换成同一套线宽的矢量图标", texts.filter((el) => /^\p{Extended_Pictographic}\uFE0F?$/u.test(el.textContent.trim())));
  add("transition-all", "UX", 1, "使用 transition: all，容易卡顿和意外动画", "只写需要变化的属性，优先 transform 和 opacity", styles.filter(([, s]) => s.transitionProperty === "all" && s.transitionDuration.split(",").some((d) => parseFloat(d) > 0)).map(([el]) => el));
  add("slow-motion", "UX", 1, "交互动画超过 500 毫秒，显得拖沓", "常用操作控制在 100–300 毫秒", actions.filter((el) => getComputedStyle(el).transitionDuration.split(",").some((d) => parseFloat(d) > 0.5)));

  // 页面
  if (web) {
    const h1 = all.filter((el) => el.tagName === "H1").length;
    if (!h1) add("h1", "UX", 1, "页面没有可见的 h1 主标题", "加一个说明本页用途的标题", null);
    if (!document.documentElement.lang) add("lang", "UX", 1, "没有声明页面语言", "在 html 标签写 lang=\"zh-CN\"", null);
    if (mobile) {
      const vp = document.querySelector("meta[name=viewport]")?.content || "";
      if (!vp) add("viewport", "UI", 3, "缺少 viewport 设置，手机上会按桌面宽度缩小显示", "加上 width=device-width, initial-scale=1", null);
      else if (/user-scalable\s*=\s*(no|0)|maximum-scale\s*=\s*1(\.0*)?\s*(,|$)/.test(vp)) add("no-zoom", "UX", 2, "禁止了用户缩放", "去掉 user-scalable=no 和 maximum-scale=1", null);
    }
  }

  // ToB：表格
  if (tob) {
    const tables = all.filter((el) => el.tagName === "TABLE");
    add("table-head", "UX", 2, "表格没有表头（th）", "用 th 写列名", tables.filter((t) => !t.querySelector("th")));
    add("table-sticky", "UX", 1, "长表格的表头没有固定", "给表头加 position: sticky", tables.filter((t) => t.rows.length > 15 && t.querySelector("th") && ![...t.querySelectorAll("thead,thead tr,th")].some((e) => getComputedStyle(e).position === "sticky")));
    const cells = [];
    for (const t of tables) {
      const rows = [...t.tBodies].flatMap((b) => [...b.rows]);
      if (rows.length < 3) continue;
      for (let c = 0; c < rows[0].cells.length; c++) {
        const col = rows.map((r) => r.cells[c]).filter(Boolean);
        const numeric = col.every((x) => /^[¥$€]?\s*-?[\d,]+(\.\d+)?\s*%?$/.test(x.innerText.trim()));
        if (numeric && !["right", "end"].includes(getComputedStyle(col[0]).textAlign)) cells.push(`${label(t).split("「")[0]} 第 ${c + 1} 列`);
      }
    }
    add("table-number", "UI", 1, "数字列没有右对齐（编号列可以忽略）", "金额和数量右对齐，并用 tabular-nums", cells);
  }

  return { title: document.title, issues, stats: { 可见元素: all.length, 可操作元素: actions.length, 字号种类: sizes.size, 因背景复杂未能判断对比度的文字: unknown } };
}

// 用 Tab 键走一遍，找没有焦点样式的元素
async function focusCheck(page) {
  const snap = () => {
    const look = (e) => { const s = getComputedStyle(e); return [s.outlineStyle === "none" ? "" : s.outline, s.boxShadow, s.borderColor, s.backgroundColor, s.color, s.textDecoration].join("|"); };
    window.__uiux = { look, base: new WeakMap() };
    document.querySelectorAll("*").forEach((e) => window.__uiux.base.set(e, look(e)));
  };
  await page.evaluate(() => document.activeElement?.blur?.());
  await page.evaluate(snap);
  const bad = [];
  let reached = 0;
  for (let i = 0; i < 20; i++) {
    await page.keyboard.press("Tab");
    await page.waitForTimeout(30);
    const r = await page.evaluate(() => {
      const e = document.activeElement;
      if (!e || e === document.body) return null;
      const seen = e.__uiuxSeen;
      e.__uiuxSeen = true;
      // 输入框的焦点常画在外壳上：再看两层外壳，和旁边不能聚焦的装饰格子
      const near = e.matches("input,textarea,select") ? [e.parentElement, e.parentElement?.parentElement, ...[...e.parentElement.children].filter((n) => !n.matches("a,button,input,textarea,select,label") && !n.querySelector("a,button,input,textarea,select"))].filter((n) => n && n !== document.body) : [];
      return { seen, same: [e, ...near].every((n) => window.__uiux.look(n) === window.__uiux.base.get(n)), name: `${e.tagName.toLowerCase()}${e.id ? "#" + e.id : ""}「${(e.innerText || e.getAttribute("aria-label") || e.getAttribute("placeholder") || "").trim().slice(0, 20)}」` };
    });
    if (!r || r.seen) break;
    reached++;
    if (r.same) bad.push(r.name);
  }
  return { reached, bad };
}

export async function launch() {
  const errors = [];
  for (const channel of ["msedge", "chrome", undefined]) {
    try { return await chromium.launch({ channel, headless: true }); } catch (e) { errors.push(e.message.split("\n")[0]); }
  }
  throw new Error("没有找到可用的浏览器，请安装 Edge 或 Chrome。\n" + errors.join("\n"));
}

export async function openPage(browser, { url, platform, waitMs = 800, dark = false }) {
  if (!["http:", "https:", "file:"].includes(new URL(url).protocol)) throw new Error("url 只支持 http、https 和 file");
  const mobile = platform === "mobile-web";
  const ctx = await browser.newContext({
    viewport: PLATFORMS[platform].viewport, locale: "zh-CN", isMobile: mobile, hasTouch: mobile, deviceScaleFactor: mobile ? 2 : 1, colorScheme: dark ? "dark" : "light",
  });
  const page = await ctx.newPage();
  const res = await page.goto(url, { waitUntil: "load", timeout: 30000 });
  if (res && res.status() >= 400) throw new Error(`页面返回 HTTP ${res.status()}，没有进行检测`);
  await page.waitForTimeout(waitMs);
  return page;
}

// 换几种宽度，看有没有横向滚动
async function widthCheck(page, platform) {
  const { width, height } = PLATFORMS[platform].viewport;
  const bad = [];
  for (const w of platform === "mobile-web" ? [320, 430] : [1280, 1920]) {
    await page.setViewportSize({ width: w, height });
    await page.waitForTimeout(150);
    const over = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    if (over > 1) bad.push(`${w}px 宽时超出 ${over}px`);
  }
  await page.setViewportSize({ width, height });
  return bad;
}

// 打开网页，或连接本机正在运行的客户端
async function open({ url, platform, cdpUrl, waitMs, dark }) {
  if (platform !== "windows" && platform !== "macos") {
    if (!url) throw new Error("网页检测需要提供 url");
    const browser = await launch();
    try { return { browser, page: await openPage(browser, { url, platform, waitMs, dark }) }; } catch (e) { await browser.close(); throw e; }
  }
  if (!cdpUrl) throw new Error("客户端需要提供 cdp_url（仅支持 Electron / WebView2 等网页内核的客户端）。原生客户端请截图后用 review_checklist 走查。");
  if (!["localhost", "127.0.0.1", "[::1]"].includes(new URL(cdpUrl).hostname)) throw new Error("cdp_url 只允许连接本机地址");
  const browser = await chromium.connectOverCDP(cdpUrl);
  try {
    const pages = browser.contexts().flatMap((c) => c.pages()).filter((p) => !p.url().startsWith("devtools:"));
    const page = url ? pages.find((p) => p.url().includes(url)) : pages[0];
    if (!page) throw new Error("没有找到匹配的窗口。当前窗口：\n" + pages.map((p) => p.url()).join("\n"));
    // 连接后 Playwright 会默认模拟浅色，这里还原成客户端自己的外观
    await page.emulateMedia({ colorScheme: null, reducedMotion: null, forcedColors: null, contrast: null });
    await page.waitForTimeout(300);
    return { browser, page };
  } catch (e) { await browser.close(); throw e; }
}

const jpeg = (page) => page.screenshot({ type: "jpeg", quality: 70, scale: "css" });

// 在页面里运行一段只读的测量，并截图
export async function capture(opts, fn, arg) {
  const { browser, page } = await open(opts);
  try {
    return { data: await page.evaluate(fn, arg), shot: await jpeg(page) };
  } finally {
    await browser.close();
  }
}

export async function auditPage({ url, platform, audience, cdpUrl, waitMs = 800, dark = false }) {
  const native = platform === "windows" || platform === "macos";
  const mobile = platform === "mobile-web";
  const opts = { mobile, tob: audience === "tob", web: !native };
  const { browser, page } = await open({ url, platform, cdpUrl, waitMs, dark });

  try {
    const result = await page.evaluate(inspect, opts);
    const shot = await jpeg(page);
    // Tab 会改变焦点，所以只在自己打开的 PC 页面里做，不动用户正在用的客户端
    if (!native && !mobile) {
      const f = await focusCheck(page);
      result.stats["Tab 键检查过的元素"] = f.reached;
      if (f.bad.length) result.issues.push({ id: "focus", area: "UX", severity: 3, title: "键盘聚焦时看不出焦点位置", fix: "用 :focus-visible 加上清晰的轮廓", count: f.bad.length, examples: f.bad.slice(0, 5) });
    }
    if (!native) {
      const wide = await widthCheck(page, platform);
      if (wide.length) result.issues.push({ id: "responsive", area: "UI", severity: 3, title: "换屏幕宽度后出现横向滚动", fix: "检查固定宽度、长文本和不换行的内容", count: wide.length, examples: wide });
    }
    result.issues.sort((a, b) => b.severity - a.severity || b.count - a.count);
    return { ...result, url: page.url(), shot };
  } finally {
    await browser.close(); // 对 cdp 连接只是断开，不会关掉客户端
  }
}
