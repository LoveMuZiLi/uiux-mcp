// 检查界面是不是“单薄”：没有主体、没有轻重、没有层次。和 ailook.js 相反：那边找多余的，这边找缺少的。
import { capture, launch } from "./audit.js";

// 综合各家公开的设计规范和文章，只取方法，不照搬样子。来源见 docs/design-sources.md
export const PRESENCE = [
  "主体是用户做判断要看的东西：照片、对比、时间线、原话。以真实的样子出现，占内容区最大的一块；一个大数字通常不是主体",
  "先分清工具和展示：后台和客户端要安静紧凑，字号 3–4 档、最大 20–24px；官网和付费页才用大字大图",
  "依据和决定放在一起：做决定时不用滚动、不用记住别的页面",
  "窗口用满：面板相邻排列，用一档明度或很窄的间隔分开；不把内容装进带大阴影的悬浮卡片",
  "导航退后：侧栏和工具栏比内容安静，图标少而小，照片和数据才是最鲜艳的",
  "颜色表示含义：主操作、选中、警告；底色用带一点主色色相的浅灰，客户端跟随系统强调色",
  "直接操作：能在对象本身上改的不另做表单；可双击、可右键、可多选，并且都有键盘方式",
  "动效看频率：一天几百次的操作不加动画；完成、撤销、展开这类时刻才动，从哪里来就回哪里去",
  "只画用户会问的图表：说不出它帮用户决定什么，就不画",
];

export const COMPOSE = [
  "写出这个界面的主体是什么，它在现实里长什么样",
  "画 3 个构图草案，至少在“主体放哪、占多大、怎么操作”上不同；用文字框图即可，每个写一句优点和代价",
  "选最能让主体说话、步骤最少的一个，说明为什么不选另外两个",
  "只用黑白灰摆出主体、层次和字号，眯眼能看出主次后再上颜色和动效",
];

export const PRESENCE_QUESTIONS = [
  "遮住所有文字，还能看出这是做什么的界面吗？",
  "眯眼看，第一眼落在哪里？是不是用户最关心的那样东西？",
  "把主体拿掉，剩下的是不是和任何后台都一样？",
  "哪一处操作比同类产品更顺手？说不出来，就还没有设计交互",
  "关键时刻（完成、出错、撤销）有没有专门设计过？",
];

// 阈值按 test/plain-*.html（单薄）和 examples（正常）校准
export function judge(m) {
  const ratio = m.body ? m.top.size / m.body : 0, need = m.visual >= 0.1 ? 1.25 : m.mobile ? 2 : m.site ? 2.5 : 1.5, out = [];
  const add = (bad, title, fix) => bad && out.push({ title, fix });
  add(m.visual < 0.06 && !m.quote && ratio < (m.mobile ? 2 : 2.5), "没有主体：没有图像、图表，也没有足够突出的内容", "找出用户做判断要看的东西，用它真实的样子占住内容区最大的一块；不要用放大数字来充数");
  add(ratio < need, `字号拉不开：最大 ${m.top.size}px，正文 ${m.body}px，只差 ${ratio.toFixed(1)} 倍`, "用字号、字重和明度分出标题、正文和辅助信息；工具界面标题 20–24px 就够，不要靠超大字");
  add(m.blank.area > 0.22 && m.visual < 0.2, `有一大块空着：${m.blank.w}×${m.blank.h}px，占 ${Math.round(m.blank.area * 100)}%`, "重新分配面积：放大主体，或把下一步要看的依据放进来；不要用装饰图填");
  // 整面铺了颜色的不算白纸
  add(m.tones < 2 && m.visual < 0.5 && m.colored < 0.3, "只有一层底色，内容像贴在一张白纸上", "分出底层和内容层，用明度差让正在处理的内容浮上来");
  add(m.lines >= 8, `靠 ${m.lines} 条长线分隔内容`, "先用间距、对齐和底色分组，只留真正需要的线");
  add(m.colored < 0.01, "几乎没有颜色", "从内容、行业物件或品牌里取主色，用在主操作、当前状态和数据上");
  add(m.moving === 0, "没有任何过渡，操作时生硬", "给悬停、按下和完成这类有意义的时刻加 120–250 毫秒过渡；高频切换可以不加");
  add(m.plain.length > 0, `${m.plain.length} 个控件还是浏览器默认的样子：${m.plain.slice(0, 3).join("、")}`, "用 interaction_spec 取对应组件的样式；至少改掉外观、大小、选中和聚焦的样子");
  add(m.moving > 0 && m.controls >= 4 && m.stiff / m.controls > 0.6, `${m.controls} 个能点的控件里有 ${m.stiff} 个没有任何过渡，悬停、按下和选中都是突然变的`, "用 interaction_spec 取组件的动效；悬停和按下 90–140 毫秒，选中的底色或下划线滑过去");
  return out;
}

function measure({ mobile, site }) {
  const vw = innerWidth, vh = innerHeight;
  const css = (e) => getComputedStyle(e);
  const seen = (e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && r.bottom > 0 && r.top < vh && r.right > 0 && r.left < vw && e.checkVisibility({ opacityProperty: true, visibilityProperty: true }); };
  const all = [...document.body.querySelectorAll("*")].filter(seen);
  const sizes = new Map();
  let top = { size: 0, text: "" };
  for (const e of all) {
    const field = e.matches("input:not([type=checkbox]):not([type=radio]):not([type=range]),textarea");
    const t = field ? e.value.trim() : [...e.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent.trim()).join("");
    if (!t || e.matches("script,style,option")) continue;
    const s = parseFloat(css(e).fontSize);
    sizes.set(s, (sizes.get(s) || 0) + t.length);
    if (s > top.size) top = { size: s, text: t.slice(0, 16) };
  }
  const body = [...sizes].sort((a, b) => b[1] - a[1])[0]?.[0] ?? 0;
  // 图片、画布、图表占的面积，用 16px 小格统计，重叠不重复算
  const cells = new Set();
  for (const e of all) {
    const r = e.getBoundingClientRect();
    if (!(e.matches("img,canvas,video,svg,picture,iframe,model-viewer") || css(e).backgroundImage.includes("url(")) || r.width < 64 || r.height < 40) continue;
    for (let x = Math.max(0, r.left); x < Math.min(vw, r.right); x += 16) for (let y = Math.max(0, r.top); y < Math.min(vh, r.bottom); y += 16) cells.add(`${x >> 4},${y >> 4}`);
  }
  // 排班表、时间线、平面图：很多按位置摆放的色块，它们就是主体
  const blocks = all.filter((e) => { const s = css(e), r = e.getBoundingClientRect(); return s.position === "absolute" && r.width >= 20 && r.height >= 20 && r.width < vw / 3 && !/^(transparent|rgba\(.*, 0\))$/.test(s.backgroundColor); });
  if (blocks.length >= 12) for (const e of blocks) { const r = e.getBoundingClientRect(); for (let x = Math.max(0, r.left); x < Math.min(vw, r.right); x += 16) for (let y = Math.max(0, r.top); y < Math.min(vh, r.bottom); y += 16) cells.add(`${x >> 4},${y >> 4}`); }
  const lines = all.filter((e) => { const s = css(e), r = e.getBoundingClientRect(); return r.width > 160 && !e.matches("input,select,textarea,button") && !(parseFloat(s.borderLeftWidth) && parseFloat(s.borderRightWidth)) && ["Top", "Bottom"].some((d) => parseFloat(s[`border${d}Width`]) > 0 && s[`border${d}Style`] !== "none"); });
  const moving = all.filter((e) => { const s = css(e); return s.animationName !== "none" || s.transitionDuration.split(",").some((d) => parseFloat(d) > 0.02); });
  // 组件：还是浏览器默认样子的，和状态变化没有过渡的
  const plain = all.filter((e) => { const s = css(e); return parseFloat(s.opacity) > 0.01 && (e.matches("input[type=checkbox],input[type=radio],input[type=range]") ? s.appearance !== "none" && s.accentColor === "auto" : e.matches("button,input[type=submit],input[type=button]") ? s.borderTopStyle === "outset" : e.matches("select") && s.appearance !== "none" && s.borderTopColor === "rgb(118, 118, 118)"); }).map((e) => (e.innerText || e.getAttribute("aria-label") || e.labels?.[0]?.innerText || e.type || e.tagName).trim().split("\n")[0].slice(0, 10));
  const controls = all.filter((e) => e.matches("button,[role=tab],[role=switch],[role=option],summary") && !e.disabled), smooth = (e) => [e, ...e.children].some((n) => [css(n), getComputedStyle(n, "::before"), getComputedStyle(n, "::after")].some((s) => s.transitionDuration.split(",").some((d) => parseFloat(d) > 0.02))), stiff = controls.filter((e) => !smooth(e)).length;
  // 摘录、阅读、评论这类界面，主体就是一段比周围大的原文
  const quote = all.some((e) => e.innerText?.trim().length >= 40 && e.getBoundingClientRect().height < vh * 0.7 && parseFloat(css(e).fontSize) >= Math.max(18, body * 1.25) && [e, ...e.children].some((n) => [...n.childNodes].some((c) => c.nodeType === 3 && c.textContent.trim().length >= 24)));
  const chars = [...sizes.values()].reduce((a, b) => a + b, 0);
  return { title: document.title, mobile, site, vw, vh, body, top, chars, quote, visual: Math.min(1, cells.size * 256 / (vw * vh)), lines: lines.length, moving: moving.length, plain, controls: controls.length, stiff };
}

// 从截图里看：最大的空白块、有几层底色、有没有颜色
async function readShot(shot) {
  const browser = await launch();
  try {
    const page = await browser.newPage();
    return await page.evaluate(async (b64) => {
      const img = new Image(); img.src = "data:image/jpeg;base64," + b64; await img.decode();
      const T = 20, W = Math.floor(img.width / T), H = Math.floor(img.height / T);
      const c = Object.assign(document.createElement("canvas"), { width: img.width, height: img.height }).getContext("2d", { willReadFrequently: true });
      c.drawImage(img, 0, 0);
      const flat = [], tones = new Map();
      let colored = 0;
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        const d = c.getImageData(x * T, y * T, T, T).data, sum = [0, 0, 0], lo = [255, 255, 255], hi = [0, 0, 0];
        let sat = 0;
        for (let i = 0; i < d.length; i += 4) {
          for (let k = 0; k < 3; k++) { sum[k] += d[i + k]; lo[k] = Math.min(lo[k], d[i + k]); hi[k] = Math.max(hi[k], d[i + k]); }
          if (Math.max(d[i], d[i + 1], d[i + 2]) - Math.min(d[i], d[i + 1], d[i + 2]) > 48) sat++;
        }
        const n = d.length / 4, avg = sum.map((v) => v / n), blank = hi.every((v, k) => v - lo[k] < 10);
        colored += sat / n;
        flat.push(blank);
        if (blank) { const key = [...tones.keys()].find((k) => k.split(",").every((v, i) => Math.abs(v - avg[i]) < 5)) ?? avg.map(Math.round).join(","); tones.set(key, (tones.get(key) || 0) + 1); }
      }
      // 最大空白矩形
      let best = { area: 0 }; const h = Array(W).fill(0);
      for (let y = 0; y < H; y++) {
        for (let x = 0; x < W; x++) h[x] = flat[y * W + x] ? h[x] + 1 : 0;
        for (let x = 0; x < W; x++) for (let e = x, m = Infinity; e < W && (m = Math.min(m, h[e])); e++) { const a = m * (e - x + 1); if (a > best.area) best = { area: a, x: x * T, y: (y - m + 1) * T, w: (e - x + 1) * T, h: m * T }; }
      }
      return { blank: { ...best, area: best.area / (W * H) }, tones: [...tones.values()].filter((v) => v / (W * H) > 0.03).length, colored: colored / (W * H) };
    }, shot.toString("base64"));
  } finally {
    await browser.close();
  }
}

export async function checkPresence(opts) {
  const { data: m, shot } = await capture(opts, measure, { mobile: opts.platform === "mobile-web", site: opts.platform === "pc-site" });
  return { m: { ...m, ...(await readShot(shot)) }, shot };
}
