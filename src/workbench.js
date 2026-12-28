// 检查企业界面的交互：每天用几十次的工具，看能不能连续处理、判断时有没有被催着点错。
// 顺带检查样式搭配：黑色导航条、描黑边的按钮这类老后台的样子。
// 只聚焦列表和按一次方向键，不点击、不提交。
import { launch, openPage } from "./audit.js";

export const TOB_RULES = [
  ["建议", "有核对、校验或风险提示的界面，系统先给出建议和一句理由。最醒目的按钮跟着建议走，位置不变", "造一笔依据不足的数据，看最醒目的按钮是不是“补充”而不是“通过”"],
  ["接续", "处理完一条，自动选中下一条，焦点留在列表里；撤销后回到那一条", "用 test_flow 连续处理 3 条，中间不点列表"],
  ["次数", "最常见的一条从看到处理完不超过 2 次操作，不弹确认框；用撤销代替确认", "test_flow 的“用户花的力气”除以处理的条数"],
  ["批量", "同一种结果的事超过 5 条时，系统先挑好能一起处理的，逐条列出来给人看一眼，能取消其中几条，做完能一起撤销", "数一数 10 条正常的要点几次，超过 3 次就要改"],
  ["键盘", "列表能用方向键换，主要动作有单键快捷键，写在按钮上；输入文字时不触发", "拔掉鼠标，走完最常见的任务"],
  ["依据", "结论旁边就能看到依据；指到一条结论，对应的照片、行或时间段亮起来，不用切换标签页", "遮住结论，只看依据能不能得出同样的判断"],
  ["全局", "对象超过 8 个时先给一张全局图：矩阵、时间轴或带核对结果的队列。标题写结论，不写模块名", "看 3 秒后移开，能不能说出哪一个有问题"],
  ["提前说", "放不下、没权限、会超限，在动手之前就显示原因和代价，不等提交后报错", "试一次一定会失败的操作，看原因出现在松手之前还是之后"],
  ["剩余", "期限写还剩多久，不只写已经多久；快到期的换颜色并排到前面", "看列表第一条是不是最该先做的"],
  ["空间", "做完的收成一句话，空出来的位置给还没做的；任何一列都没有大片空白", "在 1280×720 和 1920×1080 各截一张图"],
  ["样式", "浅色底框上放白色工作面，灰色带主色的色相；没有黑色导航条，次要按钮不描边；状态用浅底配同色深字，实心艳色一屏只有一处", "把截图缩小到四分之一，第一眼落在最该处理的那件事上，而不是导航或边框上"],
];

function measure() {
  const css = (e) => getComputedStyle(e), box = (e) => e.getBoundingClientRect();
  const all = [...document.body.querySelectorAll("*")].filter((e) => { const r = box(e); return r.width > 0 && r.height > 0 && e.checkVisibility({ opacityProperty: true, visibilityProperty: true }); });
  const say = (e) => (e.innerText || e.getAttribute("aria-label") || "").trim().replace(/\s+/g, " ").slice(0, 20);
  const c = Object.assign(document.createElement("canvas"), { width: 1, height: 1 }).getContext("2d", { willReadFrequently: true });
  const rgba = (v) => { c.clearRect(0, 0, 1, 1); c.fillStyle = v; c.fillRect(0, 0, 1, 1); return [...c.getImageData(0, 0, 1, 1).data]; };
  const lum = ([r, g, b]) => [r, g, b].map((v) => (v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4).reduce((s, v, i) => s + v * [0.2126, 0.7152, 0.0722][i], 0);
  const under = (e) => { for (let p = e.parentElement; p; p = p.parentElement) { const v = rgba(css(p).backgroundColor); if (v[3] > 200) return v; } return rgba(css(document.documentElement).colorScheme.includes("dark") && matchMedia("(prefers-color-scheme: dark)").matches ? "#121212" : "#fff"); };
  // 主按钮：底色和周围反差大的按钮，不算导航、列表行、单选和被按下的筛选
  const main = all.filter((e) => e.matches("button,[role=button],input[type=submit]") && !e.closest("nav,[role=tablist],[role=listbox],table,dialog:not([open])") && !e.hasAttribute("aria-pressed") && !e.disabled).filter((e) => { const v = rgba(css(e).backgroundColor), r = box(e); if (css(e).position === "absolute" || v[3] < 200 || r.width > 420 || r.height > 64 || r.height < 24) return false; const [a, b] = [lum(v), lum(under(e))].sort((x, y) => y - x); return (a + 0.05) / (b + 0.05) >= 2.6; });
  // 能点的列表：同一个父元素下至少 5 个大小差不多的可点元素
  let list = [];
  for (const p of all) {
    if (p.closest("nav")) continue;
    const k = [...p.children].filter((e) => all.includes(e)); if (k.length < 5) continue;
    const w = box(k[0]).width, rows = k.filter((e) => Math.abs(box(e).width - w) < 3 && w > 160 && (css(e).cursor === "pointer" || e.matches("[role=option],button,a") || e.querySelector("td button,th button,td a")));
    if (rows.length >= 5 && rows.length > list.length) list = rows;
  }
  document.querySelectorAll("[data-uiux-row]").forEach((e) => e.removeAttribute("data-uiux-row"));
  const row = list.find((e) => e.matches("[aria-selected=true]")) ?? list[0], target = row && (row.tabIndex >= 0 ? row : row.querySelector("button,a,[tabindex='0']"));
  target?.setAttribute("data-uiux-row", "");
  const cut = all.filter((e) => [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()) && e.scrollWidth > e.clientWidth + 2 && css(e).overflowX !== "visible" && css(e).textOverflow !== "ellipsis" && css(e).overflowX === "hidden" && !e.matches("input,textarea,select,svg *"));
  const fails = all.filter((e) => e.matches("[aria-label=不符合],[aria-label=未通过],[aria-label=异常],[aria-invalid=true]") || (!e.children.length && /^(不符合|未通过|不通过|校验失败|缺少.{1,12}|缺失)$/.test(e.textContent.trim())));
  // 样式：hue 用 0–360，s、l 用 0–1
  const hsl = ([r, g, b]) => { [r, g, b] = [r / 255, g / 255, b / 255]; const x = Math.max(r, g, b), n = Math.min(r, g, b), d = x - n, l = (x + n) / 2, h = !d ? 0 : x === r ? ((g - b) / d + 6) % 6 : x === g ? (b - r) / d + 2 : (r - g) / d + 4; return { h: h * 60, s: d ? d / (1 - Math.abs(2 * l - 1)) : 0, l }; };
  const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
  const page = under(document.body.firstElementChild ?? document.body), light = lum(page) > 0.6;
  const style = {
    nav: light && all.some((e) => { const r = box(e), v = rgba(css(e).backgroundColor); return r.left <= 2 && r.width >= 40 && r.width <= 300 && r.height >= innerHeight * 0.85 && v[3] > 200 && lum(v) < 0.06; }),
    outlined: all.filter((e) => { const s = css(e); return e.matches("button,[role=button]") && !main.includes(e) && ["Top", "Right", "Bottom", "Left"].every((d) => parseFloat(s[`border${d}Width`]) >= 1 && s[`border${d}Style`] === "solid") && rgba(s.borderTopColor)[3] > 200 && ratio(rgba(s.borderTopColor), under(e)) >= 3; }).map(say),
    dotted: all.filter((e) => css(e).textDecorationLine.includes("underline") && /dotted|dashed/.test(css(e).textDecorationStyle)).map(say),
    colored: all.filter((e) => { const s = css(e), v = hsl(rgba(s.color)); return [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim().length > 1) && parseFloat(s.fontSize) <= 14 && !e.closest("button,a,svg") && rgba(s.backgroundColor)[3] < 20 && v.s > 0.5 && v.l > 0.15 && v.l < 0.85 && (v.h < 50 || v.h > 340 || (v.h > 90 && v.h < 170)); }).map(say),
    heavy: all.reduce((sum, e) => { const v = rgba(css(e).backgroundColor), h = hsl(v), r = box(e); return sum + (v[3] > 200 && h.s > 0.4 && h.l > 0.15 && h.l < 0.6 && r.height < innerHeight * 0.8 ? r.width * r.height : 0); }, 0) / (innerWidth * innerHeight),
  };
  const text = document.body.innerText;
  return {
    style, rows: list.length, focusable: !!target, main: main.map((e) => ({ t: say(e), off: box(e).bottom > innerHeight + 1 || box(e).right > innerWidth + 1 })),
    keys: !!document.querySelector("kbd,[aria-keyshortcuts]") || /快捷键|键盘[:：]/.test(text), cut: cut.map(say), fails: fails.length,
    decide: all.some((e) => e.matches("button") && /^(通过|同意|批准|驳回|拒绝)/.test(say(e))),
  };
}
const state = () => JSON.stringify([[...document.querySelectorAll("[aria-selected=true],[aria-current],[aria-activedescendant]")].map((e) => [...document.querySelectorAll("*")].indexOf(e)), [...document.querySelectorAll("*")].indexOf(document.activeElement), document.querySelector("h2")?.textContent]);

export function judgeWork(m) {
  const out = [], add = (bad, title, fix) => bad && out.push({ title, fix }), off = m.main.filter((b) => b.off);
  add(m.fails && m.main.some((b) => /^(通过|同意|批准)/.test(b.t)), `有 ${m.fails} 项不符合，最醒目的按钮却是“${m.main.find((b) => /^(通过|同意|批准)/.test(b.t))?.t}”`, "让最醒目的按钮跟着建议走：依据不足时是“请补充”。确实该通过的，在按钮上方写明理由");
  add(m.decide && !m.main.length, "要做决定，却没有一个按钮更醒目", "系统先核对并给出建议，把建议的那个做成主按钮，其余保持次要");
  add(m.main.length > 2, `同时有 ${m.main.length} 个主按钮：${m.main.slice(0, 4).map((b) => b.t).join("、")}`, "一屏只留一个最醒目，其余改成描边或文字");
  add(off.length, `1280×720 时主按钮在屏幕外：${off.map((b) => b.t).join("、")}`, "把决定区固定在可见的位置，让依据自己滚动");
  add(m.rows >= 5 && !m.arrow, `${m.rows} 行的列表按方向键没有反应，只能用鼠标一条条点`, "让整个列表只占一个 Tab 位，上下方向键换行并同步更新详情");
  add(m.rows >= 5 && m.decide && !m.keys, "要连续处理很多条，却看不到快捷键", "给最常用的两三个动作配单键，写在按钮上，并加 aria-keyshortcuts");
  add(m.cut.length, `1280 宽时有 ${m.cut.length} 处文字被截掉：${m.cut.slice(0, 4).join("、")}`, "先换短写法，再隐藏次要信息；必须截断时用省略号，并能看到全文");
  add(m.empty > 0.24, `大片空白加起来占 ${Math.round(m.empty * 100)}%`, "放大依据，或把相关信息挪过来；做完的收起来，空间留给还没做的");
  const s = m.style;
  add(s.nav, "浅色界面配了一条近黑色的导航条", "导航放在很浅的底框上，当前项用白底加主色字；底框带一点主色的色相");
  add(s.outlined.length >= 2, `${s.outlined.length} 个次要按钮描着深色边：${s.outlined.slice(0, 4).join("、")}`, "次要按钮改成浅填充或白底，不描边；边框只留给输入框");
  add(s.heavy > 0.07, `饱和的实心色块占了 ${Math.round(s.heavy * 100)}%，分不出哪块要紧`, "普通色块改成浅底配同色相的深字，实心艳色只留给现在最该处理的那一处");
  add(s.colored.length >= 5, `${s.colored.length} 处红、黄、绿的小字：${s.colored.slice(0, 4).join("、")}`, "颜色放进小标签或图标的浅底里，说明文字用普通颜色");
  add(s.dotted.length >= 2, `${s.dotted.length} 处虚线或点线下划线`, "能点的文字用主色，悬停时出现浅底");
  return out;
}

// 几块最大的空白加起来占多少
async function blanks(page, shot) {
  return page.evaluate(async (b64) => {
    const img = new Image(); img.src = "data:image/png;base64," + b64; await img.decode();
    const T = 20, W = Math.floor(img.width / T), H = Math.floor(img.height / T), c = Object.assign(document.createElement("canvas"), { width: img.width, height: img.height }).getContext("2d", { willReadFrequently: true });
    c.drawImage(img, 0, 0);
    const flat = Array.from({ length: W * H }, (_, n) => { const d = c.getImageData((n % W) * T, Math.floor(n / W) * T, T, T).data; for (let i = 4; i < d.length; i += 4) for (let k = 0; k < 3; k++) if (Math.abs(d[i + k] - d[k]) > 6) return 0; return 1; });
    let sum = 0;
    for (let round = 0; round < 5; round++) {
      let best = { a: 0 }; const h = Array(W).fill(0);
      for (let y = 0; y < H; y++) { for (let x = 0; x < W; x++) h[x] = flat[y * W + x] ? h[x] + 1 : 0; for (let x = 0; x < W; x++) for (let e = x, m = Infinity; e < W && (m = Math.min(m, h[e])); e++) { const w = e - x + 1, a = Math.min(w, m) >= 5 ? m * w : 0; if (a > best.a) best = { a, x, y: y - m + 1, w, h: m }; } }
      if (best.a / (W * H) < 0.025) break;
      sum += best.a; for (let y = best.y; y < best.y + best.h; y++) for (let x = best.x; x < best.x + best.w; x++) flat[y * W + x] = 0;
    }
    return sum / (W * H);
  }, shot.toString("base64"));
}

export async function checkWorkbench({ url, dark = false }) {
  const browser = await launch();
  try {
    const page = await openPage(browser, { url, platform: "pc-web", waitMs: 800, dark });
    const shot = await page.screenshot({ type: "jpeg", quality: 70, scale: "css" });
    const blank = await browser.newPage(), empty = await blanks(blank, await page.screenshot({ scale: "css" })); await blank.close();
    await page.setViewportSize({ width: 1280, height: 720 }); await page.waitForTimeout(250);
    const m = await page.evaluate(measure);
    if (m.focusable) {
      await page.focus("[data-uiux-row]"); const before = await page.evaluate(state);
      await page.keyboard.press("ArrowDown"); await page.waitForTimeout(250); m.arrow = before !== await page.evaluate(state);
    }
    return { m: { ...m, empty }, shot };
  } finally { await browser.close(); }
}
