// 日常组件的规则、样式和代码都来自 examples/components*.js、*.css 和两个样片页面，给出去的就是页面上跑着的那一份。
// 个人用户和企业工具各有一套样式：企业工具先用 components-work.css，没有的再用 components.css
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";

const read = (f) => readFileSync(new URL(`../examples/${f}`, import.meta.url), "utf8").replace(/\r\n/g, "\n");
const lists = runInNewContext(`${read("components-list.js")};({ PARTS, INSTEAD, WORK })`, {});
export const { INSTEAD } = lists;
// 只在手机上，或者只给个人用户用的，不放进企业工具
const PERSONAL = ["like", "float", "tabbar", "slider", "rate", "card", "carousel", "image", "tour"];
export const PARTS = { toc: lists.PARTS, tob: [...lists.PARTS.filter((p) => !PERSONAL.includes(p.id)).map((p) => lists.WORK.find((w) => w.id === p.id) ?? { ...p, shared: true }), ...lists.WORK.filter((w) => !lists.PARTS.some((p) => p.id === w.id))] };
export const PART = Object.fromEntries(["toc", "tob"].map((k) => [k, Object.fromEntries(PARTS[k].map((p) => [p.id, p]))]));

// 样式按 /* @名字 说明 */ 分段
const cut = (f) => Object.fromEntries(read(f).split(/^(?=\/\* @\w+)/m).slice(1).map((s) => [s.match(/@(\w+)/)[1], s.trim()]));
const toc = cut("components.css"), styles = { toc, tob: { ...toc, touch: "", ...cut("components-work.css") } };
// 页面里 <!-- @名字 --> 到 <!-- /@ --> 是这个组件的 HTML，后面的 script 是它的用法
const pick = (f) => Object.fromEntries([...read(f).matchAll(/<!-- @(\w+) -->\n([\s\S]*?)\n<!-- \/@ -->/g)].map(([, id, s]) => {
  const at = s.indexOf("<script>");
  return [id, { html: (at < 0 ? s : s.slice(0, at)).trim(), use: at < 0 ? "" : s.slice(at + 8, s.lastIndexOf("</script>")).trim() }];
}));
const page = pick("toc-components.html"), markup = { toc: page, tob: { ...page, ...pick("tob-components.html") } };

// 把脚本拆成一个个顶层函数，连同上面的注释；用到谁就带上谁
const pieces = new Map();
for (const src of [read("motion.js").replace(/^const EFFECTS[\s\S]*?^\];$/m, ""), read("components.js"), read("components-work.js")]) {
  const lines = src.split("\n");
  for (let i = 0; i < lines.length; i++) {
    const m = lines[i].match(/^(?:async )?(?:function|const) (\w+)/);
    if (!m) continue;
    let from = i, to = i;
    while (/^\/\//.test(lines[from - 1] ?? "")) from--;
    if (!/[};]$/.test(lines[i])) while (!/^\}/.test(lines[++to]));
    pieces.set(m[1], { names: m[0].includes("const") ? [m[1], ...[...lines[i].matchAll(/, ([A-Za-z]+) = (?=\(name\)|"cubic)/g)].map((x) => x[1])] : [m[1]], code: lines.slice(from, to + 1).join("\n") });
    i = to;
  }
}
const calls = (code, name) => new RegExp(/^[A-Z]+$/.test(name) ? `\\b${name}\\b` : `(?<![\\w.$"'-])${name}\\(`).test(code);
function needed(code) {
  const got = new Set(), walk = (text) => { for (const [k, p] of pieces) if (!got.has(k) && p.names.some((n) => calls(text, n))) { got.add(k); walk(p.code); } };
  walk(code);
  return [...pieces].filter(([k]) => got.has(k)).map(([, p]) => p.code).join("\n\n");
}

// design_direction 给的变量接到组件上
const bridge = (tob) => `/* 接上 design_direction 的变量，那一段要写在这些前面${tob ? "" : `。气质写在 <html data-tone="…">`} */
:root {
  --fill: var(--accent); --on-fill: var(--on-accent); --mark: var(--accent); --on-mark: var(--on-accent);
  --pop: var(--${tob ? "bg" : "surface"});${tob ? " --tint: color-mix(in srgb, var(--accent) 13%, var(--bg));" : " --tint: color-mix(in srgb, var(--accent) 18%, var(--bg)); --soft: color-mix(in srgb, var(--accent) 4%, color-mix(in srgb, var(--text) 4%, var(--bg)));"}
${[["good", "success"], ["warn", "warning"], ["bad", "danger"]].map(([a, b]) => `  --${a}: var(--${b}); --${a}-bg: ${tob ? `var(--${b}-bg)` : `color-mix(in srgb, var(--${b}) 8%, var(--bg))`};`).join("\n")}
  --star: light-dark(#D98200, #FFB938); --float: 0 0 0 1px color-mix(in srgb, var(--text) 9%, transparent), 0 12px 32px light-dark(#0002, #0009);
}`;

export function componentCode(ids, { colors = "direction", tob = false } = {}) {
  const kind = tob ? "tob" : "toc", sheet = styles[kind], css = [...new Set(["base", ...(colors === "sample" ? ["color"] : []), "reset", "face", ...ids.flatMap((id) => PART[kind][id].css ?? [id])])];
  const html = ids.map((id) => `<div id="${id}">\n${markup[kind][id].html}\n</div>`), use = ids.map((id) => markup[kind][id].use).filter(Boolean).join("\n");
  // 例子里用到了别的组件的样式（多半是按钮），也一起带上
  for (const [, name] of `${html.join("\n")}\n${use}\n${needed(use)}`.matchAll(/["' ]ui-(\w+)/g)) {
    const key = { field: "input", check: "checkbox", radios: "radio", toasts: "toast", notices: "notice", avatars: "avatar", state: "table", options: "filter" }[name] ?? name;
    if (sheet[key] && !css.includes(key)) css.push(key);
  }
  css.push("touch");
  return { css: css.map((k) => sheet[k]).filter(Boolean).concat(colors === "sample" ? [] : [bridge(tob)]).join("\n\n"), html: html.join("\n\n"), js: needed(use), use };
}

const BOTH = [
  "名称、内容、状态和错误放在同一块里；价格、数量写在它对应的按钮和选项上。少一个零散的小字，就少看一眼",
  "整套共用一组变量：按下、出现、移动各用一个时长，圆角分两三档，阴影只给浮层。不要每个组件各写各的",
  "每个能点的都有五种样子：平时、悬停、按下、聚焦、不能用。按下在 100 毫秒内有变化，松手才算数",
  "颜色不是唯一的区别：选中还要有勾、形状、位置或加粗",
  "能用浏览器自带的就用它的行为（dialog、popover、details、radio、range），只改样子。键盘、读屏和手机手势就都是对的",
  "系统关掉动画时直接到结果，等待用的圆环放慢，不停下",
];
export const COMPONENT_RULES = {
  toc: [
    "形状会说话：平时是圆的，按下变方，选中的换一种形状再换成实色。手指一碰就看得出来，不用读字",
    "干净的实色和浅底。不要内阴影、高光线、渐变和一圈灰边，这些是上一代的样子，直接用就没有竞争力",
    "按住一个，旁边的让开；放下一个，其余的靠拢。组件之间有反应，才像一整套",
    "状态变化要连着：颜色灌进去，勾画出来，数字换上来，不是啪地换一张图",
    "从哪里点开，就从哪里长出来；收起比出现快三分之一，几样东西一起收，不排队",
    "只有一个地方可以特别，其余安静。一屏里同时在动的不超过一处",
    ...BOTH,
  ],
  tob: [
    "一天用八小时的东西，快和看得清最要紧：控件 32px，字 13px，数字等宽右对齐，一屏能看到 20 行",
    "点了立刻变，不等动画。只有浮层出现（130 毫秒）和“存好了”会动，移动、选中、排序都没有过渡",
    "手不离开键盘也能做完：方向键走，直接打字就改，回车存好往下走，Ctrl+Z 撤销。快捷键写在按钮上",
    "在数据原来的位置改，不为一个数弹一个窗；能一次改一整列，能从 Excel 粘贴",
    "系统先核对一遍，写出哪里不对和建议的数，最醒目的按钮跟着建议走",
    "填错了留着填的内容，在旁边说明怎么改，不清空，也不拦住别的",
    "做了一半没过的，只留下没过的那几条，仍然选中；整批能一次撤销，所以不用问“确定吗”",
    "底框带一点主色的色相，白色只给工作面；浅蓝底只表示选中，黄、红、绿只表示状态",
    ...BOTH,
  ],
};

// 每个视觉方向用哪种手感
export const TONE_OF = { playful: "bold", energetic: "bold", editorial: "soft", calm: "soft", precise: "soft", dense: "work", clear: "work", trust: "work", studio: "work" };
export const TONE_NAME = { soft: "温和：控件 52px，圆头，按下变方，两边让开 4px，回弹很轻", bold: "炫酷：控件 58px，字更粗，按下让开 9px，松手明显回弹", work: "利落：控件 32px，字 13px，点了立刻变，全程能用键盘" };
