// 检查界面和文案里的“AI 味”。结果是线索，不是定论：有理由的可以保留。
import { launch, openPage } from "./audit.js";

export const COPY_RULES = [
  { name: "空话", re: "赋能|一站式|全方位|全新体验|极致|无缝|焕新|重新定义|触手可及|尽在掌握|智能驱动|助力|沉浸式|量身定制|高效便捷|轻松(?:搞定|管理|实现|掌控|拥有)|释放.{0,6}(?:潜力|创造力)|(?:开启|开始).{0,8}(?:之旅|旅程|新篇章)", fix: "换成这个产品具体做的事，带上对象、数量或时间" },
  { name: "万能句式", re: "不(?:只|仅|仅仅|止)是?[^。！？\\n]{1,20}(?:更是|而是|还是)|让[^。！？\\n]{1,12}(?:更|变得)(?:简单|轻松|高效|美好|智能|自由|从容)|(?:更[^，、。\\s]{1,4}[，、]){2}更", fix: "直接说事实，一句话说完" },
  { name: "抒情", re: "陪你(?:到|走过|度过|一起)|每一(?:刻|份|次)[^。！？\\n]{0,10}(?:值得|都是|陪伴|美好)|温柔以待|遇见更好的|治愈你|与你同行|为热爱", fix: "说清这个界面能做什么；品牌广告语留给广告" },
  { name: "套话按钮", re: "立即(?:体验|开启|探索)|马上体验|开始探索|探索更多|了解更多", fix: "写点下去会发生什么，例如“查看 3 个套餐”" },
  { name: "像编的数据", re: "\\d[\\d,]* ?(?:万|千|k|K|M)?\\+(?!\\d)|99\\.9+%|100%", fix: "换成有来源的准确数字，没有就删掉" },
  { name: "英文套话", re: "\\b(?:seamless(?:ly)?|effortless(?:ly)?|elevate|unlock|empower|supercharge|streamline|all-in-one|cutting-edge|game-chang\\w+)\\b|\\bnot just\\b.{1,40}\\bbut\\b", flags: "gi", fix: "Say what it does, for whom, and how much" },
];

export function checkCopy(text) {
  const found = [];
  for (const r of COPY_RULES) {
    const hits = [...new Set([...text.matchAll(new RegExp(r.re, r.flags ?? "g"))].map((m) => m[0].trim()))];
    if (hits.length) found.push({ title: `文案${r.name}`, fix: r.fix, examples: hits.slice(0, 6) });
  }
  const count = (c) => text.split(c).length - 1;
  if (count("！") >= 3) found.push({ title: `感叹号过多（${count("！")} 个）`, fix: "只在真正值得庆祝的地方保留一个", examples: [] });
  if (count("——") >= 3) found.push({ title: `破折号过多（${count("——")} 处）`, fix: "改成句号或逗号，拆成短句", examples: [] });
  return found;
}

// 在页面里运行，只读取
function inspectLook({ tool }) {
  const out = [];
  const css = (e) => getComputedStyle(e);
  const box = (e) => e.getBoundingClientRect();
  const all = [...document.body.querySelectorAll("*")].filter((e) => { const r = box(e); return r.width > 0 && r.height > 0 && css(e).visibility !== "hidden"; });
  const name = (e) => `${e.tagName.toLowerCase()}${e.id ? "#" + e.id : typeof e.className === "string" && e.className.trim() ? "." + e.className.trim().split(/\s+/)[0] : ""}「${(e.innerText || "").trim().replace(/\s+/g, " ").slice(0, 18)}」`;
  const add = (title, fix, els, min = 1) => { if (els.length >= min) out.push({ title: `${title}（${els.length} 处）`, fix, examples: els.slice(0, 4).map(name) }); };
  const ctx = Object.assign(document.createElement("canvas"), { width: 1, height: 1 }).getContext("2d", { willReadFrequently: true });
  const hsl = (c) => {
    ctx.clearRect(0, 0, 1, 1); ctx.fillStyle = c; ctx.fillRect(0, 0, 1, 1);
    const [r, g, b, a] = [...ctx.getImageData(0, 0, 1, 1).data].map((v) => v / 255);
    const x = Math.max(r, g, b), n = Math.min(r, g, b), d = x - n, l = (x + n) / 2;
    const h = !d ? 0 : x === r ? ((g - b) / d + 6) % 6 : x === g ? (b - r) / d + 2 : (r - g) / d + 4;
    return { h: h * 60, s: d ? d / (1 - Math.abs(2 * l - 1)) : 0, l, a };
  };
  const vivid = (c) => { const v = hsl(c); return v.a > 0.3 && v.s > 0.3 && v.l > 0.15 && v.l < 0.85; };
  const colors = (s) => s.match(/(?:rgba?|hsla?|oklch|oklab|lab|lch|color)\([^()]*\)/g) || [];
  const leaf = (e) => [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());

  // 两种颜色在同一位置硬切，是进度或比例填充，看起来不是渐变
  const hard = (g) => { const p = [...g.matchAll(/\)\s+(-?[\d.]+(?:%|px))(?=\s*[,)])/g)].map((x) => x[1]); return p.length === 2 && p[0] === p[1] && colors(g).length === 2; };
  const grads = all.filter((e) => css(e).backgroundImage.includes("gradient") && !hard(css(e).backgroundImage) && colors(css(e).backgroundImage).some(vivid));
  add("紫蓝、紫粉渐变", "改用纯色；颜色从产品的真实物件或品牌里取", grads.filter((e) => colors(css(e).backgroundImage).some((c) => { const v = hsl(c); return vivid(c) && v.h >= 235 && v.h <= 330; })));
  add("到处是彩色渐变", "最多留一处，并且要有含义", grads, 3);
  add("毛玻璃", "用不透明的底色；只在内容真的从下面滚过时使用", all.filter((e) => css(e).backdropFilter !== "none"), 2);

  // 三个以上一样大的“图标 + 标题 + 一句话”
  const smallIcon = (e) => [...e.querySelectorAll("svg,img,i,span,div")].some((x) => { const r = box(x); return r.width >= 12 && r.width <= 72 && Math.abs(r.width - r.height) < 3 && (x.matches("svg,img") || /^\p{Extended_Pictographic}/u.test(x.textContent.trim())); });
  add("等分的图标卡片", "内容分量不同就用不同的版式；能写成一段话或一张表的不要拆成卡片", all.filter((p) => {
    const k = [...p.children].filter((e) => all.includes(e));
    if (k.length < 3 || p.matches("nav,ul[role=tablist],tr,table,[role=toolbar],[role=tablist],[role=listbox],[role=grid]")) return false;
    const w = box(k[0]).width;
    return w > 140 && k.every((e) => Math.abs(box(e).width - w) < 3 && parseFloat(css(e).borderTopLeftRadius) >= 6 && !e.matches("button,a,label") && smallIcon(e) && (e.innerText ?? "").trim().length > 8);
  }));
  add("带底色方块的小图标", "图标只在帮助辨认时使用，去掉底色块", all.filter((e) => {
    const r = box(e), s = css(e);
    return !e.closest("button,a,label,[role=button]") && r.width >= 28 && r.width <= 72 && Math.abs(r.width - r.height) < 3 && parseFloat(s.borderTopLeftRadius) >= 6 && (hsl(s.backgroundColor).a > 0.05 || s.backgroundImage !== "none") && (e.children.length === 1 && e.firstElementChild.matches("svg,i") && !(e.innerText ?? "").trim() || /^\p{Extended_Pictographic}\uFE0F?$/u.test(e.textContent.trim()));
  }), 3);
  add("左侧彩色竖条的提示框", "直接用文字说明，重要的放前面、加粗；真正的警告用图标加文字", all.filter((e) => {
    const s = css(e), l = parseFloat(s.borderLeftWidth);
    return l >= 2 && l <= 8 && s.borderLeftStyle !== "none" && parseFloat(s.borderRightWidth) < l && box(e).width > 120 && vivid(s.borderLeftColor) && !e.matches("td,th,blockquote");
  }));
  const heads = all.filter((e) => e.matches("h1,h2"));
  const eyebrow = heads.map((h) => h.previousElementSibling).filter((e) => {
    if (!e || !all.includes(e) || e.matches("nav,ol,ul,time,a,button")) return false;
    const s = css(e), t = (e.innerText ?? "").trim(), inner = e.firstElementChild && !leaf(e) ? css(e.firstElementChild) : s;
    return t && t.length <= 24 && parseFloat(inner.fontSize) <= 15 && (parseFloat(inner.letterSpacing) > 0.5 || inner.textTransform === "uppercase" || vivid(inner.color) || (parseFloat(inner.borderTopLeftRadius) >= 8 && hsl(inner.backgroundColor).a > 0.05));
  });
  add("标题上方的小标签", "删掉；标题自己应该说得清楚", eyebrow);
  add("全大写加宽字距的小字", "用正常大小写，靠位置和字重区分", all.filter((e) => leaf(e) && css(e).textTransform === "uppercase" && parseFloat(css(e).letterSpacing) > 0.5 && /[a-z]/i.test(e.textContent)), 3);
  add("居中大标题加两个并排按钮的首屏", "让首屏直接展示产品内容或让用户开始操作，只留一个按钮", heads.filter((h) => {
    if (h.tagName !== "H1" || !["center", "-webkit-center"].includes(css(h).textAlign)) return false;
    const area = h.parentElement?.innerText.length < 400 ? h.parentElement : null;
    const b = area ? [...area.querySelectorAll("a,button")].filter((e) => all.includes(e) && box(e).height >= 32) : [];
    return b.some((x, i) => b.slice(i + 1).some((y) => Math.abs(box(x).top - box(y).top) < 4));
  }));
  add("一排大数字", "留下用户真正关心的一个，写明口径和时间；仪表盘要能点进明细", all.filter((p) => {
    const k = [...p.children];
    return k.length >= 3 && k.length <= 5 && !p.closest("table") && k.every((e) => !e.matches("a,button") && !e.querySelector("a,button") && (e.innerText ?? "").trim().length < 40 && [...e.querySelectorAll("*")].some((x) => leaf(x) && parseFloat(css(x).fontSize) >= 28 && /^[¥$]?[\d,.]+\s*(?:万|亿|k|K|M|%|\+)*$/.test(x.textContent.trim())));
  }));
  add("所有东西都是大圆角加阴影", "静止的内容不用阴影，只给浮在上层的元素", all.filter((e) => css(e).boxShadow !== "none" && !css(e).boxShadow.includes("inset") && parseFloat(css(e).borderTopLeftRadius) >= 12), 5);
  add("滚动时逐个淡入", "内容直接显示", all.filter((e) => +css(e).opacity < 0.05 && css(e).transform !== "none" && box(e).top > innerHeight * 0.8 && e.innerText?.trim()), 3);
  // 把展示稿的手法用在每天要用的工具上
  if (tool) {
    add("工具界面里的超大文字", "工具的标题 20–24px 就够；把位置让给用户判断时要看的依据", all.filter((e) => (leaf(e) || e.matches("input")) && parseFloat(css(e).fontSize) >= 36 && (e.innerText || e.value || "").trim()));
    add("大圆角悬浮白面板", "面板直接相邻排满窗口，用一条线或一档明度分开", all.filter((e) => { const r = box(e), s = css(e); return r.width * r.height > innerWidth * innerHeight * 0.3 && !e.matches("dialog,[role=dialog]") && parseFloat(s.borderTopLeftRadius) >= 12 && s.boxShadow !== "none"; }));
    add("底部悬浮工具条", "操作放进固定的工具栏或侧面板，不要盖住内容", all.filter((e) => { const r = box(e), s = css(e); return s.position === "fixed" && r.bottom > innerHeight - 60 && r.bottom < innerHeight - 4 && r.width < innerWidth * 0.7 && Math.abs(r.left + r.width / 2 - innerWidth / 2) < 40 && parseFloat(s.borderTopLeftRadius) >= 8 && e.querySelectorAll("button,a").length >= 2; }));
    add("深色实心胶囊标签", "用文字加底线、加粗或浅底色表示当前项", all.filter((e) => { const r = box(e), s = css(e), v = hsl(s.backgroundColor); return e.matches("button,a,[role=tab]") && r.height >= 28 && parseFloat(s.borderTopLeftRadius) >= r.height / 2 - 1 && v.a > 0.9 && (hsl(s.color).l > 0.8 ? v.l < 0.25 : v.l > 0.85 && hsl(s.color).l < 0.2 && matchMedia("(prefers-color-scheme: dark)").matches) && e.parentElement.querySelectorAll("button,a,[role=tab]").length >= 2; }));
  }
  const bg = [document.body, document.documentElement].map((e) => hsl(css(e).backgroundColor)).find((v) => v.a > 0.5);
  if (bg && bg.l > 0.9 && bg.l < 0.99 && bg.s > 0.15 && bg.h >= 25 && bg.h <= 65) add("米色底配衬线大标题", "常见的 AI 搭配；没有内容上的理由就用白底和无衬线", heads.filter((h) => /serif|song|simsun|georgia|times|playfair/i.test(css(h).fontFamily.replace(/sans-serif/gi, "")) && parseFloat(css(h).fontSize) >= 28));
  const paras = all.filter((e) => leaf(e) && (e.innerText ?? "").trim().length > 12 && !e.closest("button,a,td,th"));
  if (paras.length >= 6 && paras.filter((e) => css(e).textAlign === "center").length / paras.length > 0.7) add("几乎所有文字都居中", "正文左对齐，只有很短的标题才居中", paras);

  return { title: document.title, found: out, text: document.body.innerText };
}

export async function checkLook({ url, platform }) {
  const browser = await launch();
  try {
    const page = await openPage(browser, { url, platform });
    const r = await page.evaluate(inspectLook, { tool: platform === "pc-web" });
    const shot = await page.screenshot({ type: "jpeg", quality: 70, scale: "css" });
    return { ...r, shot };
  } finally {
    await browser.close();
  }
}

// 只有人（或看截图的 AI）才能判断的部分
export const LOOK_QUESTIONS = [
  "把产品名换成竞争对手的，这个界面还成立吗？成立就说明没有用上这个产品自己的内容",
  "每个区块的版式是由内容决定的，还是为了整齐做成一样的？",
  "指出每个图标、色块、分隔线的作用；说不出来的删掉",
  "有没有为了“好看”或“有创意”加进去、用户并不需要的东西？",
  "把界面上的句子念给同事听，会不会觉得没人这样说话？",
];
export const HUMAN = [
  "先写内容再做样式：用真实的名称、数字、长短不一的句子排出纯文字版，读得通再加样式",
  "去掉的是套路，不是设计：省下装饰，把力气放到真实内容、判断依据、比例和细节上；光秃秃的表格加表单同样是没有设计",
  "版式跟着内容走：重要的占得多，次要的可以只有一行，不追求每块一样大、一样整齐",
  "操作方式沿用用户熟悉的做法；构图、主体和层次要为这个产品和这个任务专门设计",
  "颜色从品牌、产品照片或真实物件里取，中性色也带一点主色的色相；完全没有依据时先问用户",
  "标题说事实（“整夜播放需要会员”），不写广告语（“让声音陪你到天亮”）",
  "工具靠好用让人记住：至少有一处照顾到老手才会留意的问题；只有官网、活动这类展示页面才追求视觉上的大胆",
];
