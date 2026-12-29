// 设计品质：视觉方向、组件交互规格、避免模板感、评审标准
import { contrast, parseHex } from "./color.js";

const SANS = '"PingFang SC", "Microsoft YaHei UI", "Noto Sans SC", system-ui, sans-serif';
const LATIN_UI = '"Segoe UI Variable", "SF Pro Text", ' + SANS;

// 颜色角色：bg 页面底，surface 面板，text 正文，muted 次要文字，line 装饰分隔线，
// control 输入框边框（需 3:1），accent 主操作，onAccent 主操作上的文字，tint 选中底色。
// 企业方向多两种：frame 是最底下的底框，soft 是次要按钮和分段的浅填充；状态色也各配一个浅底
export const DIRECTIONS = {
  toc: {
    editorial: {
      name: "编辑版面", fit: "内容、阅读、文化、精品电商", avoid: "高频工具、儿童产品",
      feel: "像一本排得很好的杂志：靠字号反差、留白和图片说话，几乎不用卡片",
      heading: SANS, body: SANS, scale: [13, 16, 20, 28, 44, 64], radius: [0, 2, 2], space: [4, 8, 16, 24, 48, 96],
      light: { bg: "#FFFFFF", surface: "#F3F5F6", text: "#14181B", muted: "#566068", line: "#DCE1E4", control: "#7C878E", accent: "#A3162E", onAccent: "#FFFFFF", tint: "#FBECEE" },
      dark: { bg: "#121517", surface: "#1C2023", text: "#EEF1F2", muted: "#A3ADB3", line: "#30373B", control: "#7A858C", accent: "#FF8794", onAccent: "#2B0008", tint: "#3A1A20" },
      layout: "不对称栅格：正文偏一侧，另一侧放图注或辅助信息；区块用留白和细线分隔",
      signature: "这一篇或这一件商品自己的图片，放到足够大",
      motion: "只做内容淡入和图片轻微位移，不弹跳",
    },
    playful: {
      name: "明快色块", fit: "生活服务、美食、学习、亲子、社区", avoid: "金融、医疗、严肃内容",
      feel: "大面积纯色、圆润字形、真实物件的照片或插画，亲切但不幼稚",
      heading: SANS, body: SANS, scale: [13, 16, 18, 24, 34, 48], radius: [10, 16, 28], space: [4, 8, 12, 20, 32, 56],
      light: { bg: "#FFFFFF", surface: "#F2F4F2", text: "#15241B", muted: "#4F6156", line: "#D5E0D3", control: "#728578", accent: "#0B6B41", onAccent: "#FFFFFF", tint: "#DDF0DF" },
      dark: { bg: "#101A14", surface: "#19261E", text: "#ECF5EE", muted: "#A4B8AB", line: "#2C3D32", control: "#74897B", accent: "#6FD79B", onAccent: "#04210F", tint: "#1D3B29" },
      layout: "用整块颜色划分区域，不靠边框和阴影；重要对象放大并允许突破容器边界",
      signature: "用户自己的内容（拍的照片、学到的词、点过的菜）放在最显眼的位置",
      motion: "成功时可以有一次轻弹，200–300 毫秒，其余保持安静",
    },
    calm: {
      name: "安静专注", fit: "健康、睡眠、冥想、记录、阅读工具", avoid: "促销、娱乐内容流",
      feel: "低饱和、层次少、呼吸感强；每屏只说一件事",
      heading: SANS, body: SANS, scale: [13, 16, 18, 22, 30, 40], radius: [8, 14, 22], space: [4, 8, 16, 24, 40, 72],
      light: { bg: "#FFFFFF", surface: "#F3F4F5", text: "#1B2A31", muted: "#50626B", line: "#D3DEE2", control: "#708590", accent: "#23576B", onAccent: "#FFFFFF", tint: "#DAE9EF" },
      dark: { bg: "#0F181D", surface: "#172329", text: "#E3ECEF", muted: "#9DB0B8", line: "#27363E", control: "#708590", accent: "#8CC7DC", onAccent: "#06222D", tint: "#1B3743" },
      layout: "单列居中，内容最大宽度 560px 左右；主操作固定在同一位置",
      signature: "用户自己的记录，按真实时间排列",
      motion: "进入 300–400 毫秒，缓出；不使用弹性和闪烁",
    },
    energetic: {
      name: "强烈动感", fit: "运动、票务、音乐、年轻品牌活动", avoid: "长时间阅读、后台",
      feel: "粗体大字、强对比、紧凑裁切的图片，节奏快",
      heading: SANS, body: SANS, scale: [13, 16, 20, 30, 52, 80], radius: [0, 4, 8], space: [4, 8, 12, 20, 36, 72],
      light: { bg: "#FFFFFF", surface: "#EFF1F6", text: "#0C1021", muted: "#4E556B", line: "#D7DBE6", control: "#737B93", accent: "#C7300A", onAccent: "#FFFFFF", tint: "#FFEAE3" },
      dark: { bg: "#0B0F1F", surface: "#151B31", text: "#F2F4FB", muted: "#A6AEC6", line: "#283052", control: "#737DA0", accent: "#FF8259", onAccent: "#2C0B00", tint: "#3A1D18" },
      layout: "标题可以跨栏、贴边；用大小悬殊的模块制造节奏，不做等分网格",
      signature: "真实的赛事、演出或成绩信息直接占据首屏",
      motion: "切换要快，120–200 毫秒；一次只让一个元素动",
    },
    precise: {
      name: "精密工具", fit: "效率工具、智能硬件、理财记账、出行", avoid: "需要强情感的品牌",
      feel: "信息清楚、对齐严格、数字好看，像一件做工精细的仪器",
      heading: LATIN_UI, body: LATIN_UI, scale: [12, 15, 17, 22, 32, 56], radius: [6, 10, 16], space: [4, 8, 12, 16, 32, 64],
      light: { bg: "#F6F7F9", surface: "#FFFFFF", text: "#111722", muted: "#545E70", line: "#DDE1E8", control: "#788396", accent: "#0B57C2", onAccent: "#FFFFFF", tint: "#E3EDFB" },
      dark: { bg: "#0E1218", surface: "#171D26", text: "#EDF1F7", muted: "#A2ADBF", line: "#2A3340", control: "#758299", accent: "#86B6FF", onAccent: "#041B3D", tint: "#19304F" },
      layout: "最重要的读数放大，其余信息围绕它对齐；同类数据共用一条基线",
      signature: "一个可以直接拖动或调节的核心控件，数值实时变化",
      motion: "数字变化平滑过渡，150–200 毫秒，不做装饰动画",
    },
  },
  tob: {
    dense: {
      name: "高密度操作台", fit: "ERP、仓储、客服、交易、运维", avoid: "低频使用、面向新手的产品",
      feel: "明亮、轻、有条理：列表放在浅色底框上，依据和决定各占一块白色工作面，正在处理的那一条最突出",
      heading: LATIN_UI, body: LATIN_UI, scale: [12, 13, 14, 16, 18, 22], radius: [5, 8, 10], space: [4, 8, 12, 16, 24, 32],
      light: { frame: "#ECEFF8", bg: "#FFFFFF", surface: "#F5F7FC", soft: "#EDF0F8", text: "#1C2442", muted: "#59627F", line: "#E4E8F2", control: "#868FA9", accent: "#3153CB", onAccent: "#FFFFFF", tint: "#E3E9FC" },
      dark: { frame: "#0F121C", bg: "#181C2A", surface: "#1F2435", soft: "#272D41", text: "#E8ECF8", muted: "#A2ABC5", line: "#292F43", control: "#737D99", accent: "#9DB2FF", onAccent: "#0E1845", tint: "#2A3560" },
      layout: "窄的图标导航、队列、依据、决定四列铺满窗口，处理完自动到下一条；依据占最大面积并随窗口长高，决定固定在右下；列多的表格行高 32px，筛选常驻",
      signature: "系统先核对并写出建议，最醒目的按钮跟着建议变；键盘可以完成整条处理流程",
      motion: "浏览和切换不加动画；处理完一条，下一条滑上来接替，200 毫秒左右",
    },
    clear: {
      name: "清爽协作", fit: "协作、CRM、人事、项目管理", avoid: "单屏需要几十列数据的场景",
      feel: "轻、清楚、有人的痕迹：头像、时间、评论与数据放在一起；底色带一点松绿，不是死灰",
      heading: LATIN_UI, body: LATIN_UI, scale: [12, 14, 16, 18, 22, 28], radius: [6, 8, 12], space: [4, 8, 12, 20, 32, 48],
      light: { frame: "#E8F0ED", bg: "#FFFFFF", surface: "#F3F7F5", soft: "#EBF2EF", text: "#16302B", muted: "#4E6862", line: "#E1EAE7", control: "#7A9088", accent: "#0C6B55", onAccent: "#FFFFFF", tint: "#DDF0E9" },
      dark: { frame: "#0D1614", bg: "#16211E", surface: "#1D2A27", soft: "#243430", text: "#E6F1ED", muted: "#9DB4AD", line: "#263531", control: "#70877F", accent: "#6BD3B1", onAccent: "#06261C", tint: "#1F3F36" },
      layout: "左侧导航，中间主内容，右侧按需展开详情；页面标题与主操作同一行",
      signature: "每个对象都有一条能看懂来龙去脉的时间线",
      motion: "面板滑入 180–220 毫秒，保持来源方向一致",
    },
    trust: {
      name: "稳重可信", fit: "金融、医疗、政务、法务、合规", avoid: "追求轻松氛围的产品",
      feel: "庄重、克制、证据充分：深海军蓝只用在结论和主操作上；重要数字旁边总有来源",
      heading: SANS, body: SANS, scale: [12, 14, 16, 18, 22, 28], radius: [4, 6, 8], space: [4, 8, 16, 24, 32, 48],
      light: { frame: "#EAEEF4", bg: "#FFFFFF", surface: "#F4F7FA", soft: "#EBEFF5", text: "#15233A", muted: "#51607A", line: "#E1E7EF", control: "#7F8CA3", accent: "#1D4777", onAccent: "#FFFFFF", tint: "#E0EAF6" },
      dark: { frame: "#0C121B", bg: "#151D29", surface: "#1C2635", soft: "#243041", text: "#E7EDF6", muted: "#A0AEC3", line: "#27333F", control: "#6F7F98", accent: "#9CC3F0", onAccent: "#08203C", tint: "#1F3856" },
      layout: "先结论、再依据、后明细；对象多时用矩阵看全局，右侧看一个；关键操作前有核对页",
      signature: "可追溯的数字：点任何金额都能看到计算过程与来源",
      motion: "只用淡入淡出，150 毫秒",
    },
    studio: {
      name: "专业创作", fit: "编辑器、数据分析、设计与开发工具、监控", avoid: "表单为主的业务系统",
      feel: "像一张摊开的日历或画布：内容用浅色块，界面退到后面，只有出问题的那一块用实心艳色",
      heading: LATIN_UI, body: LATIN_UI, scale: [12, 13, 14, 16, 20, 24], radius: [5, 8, 10], space: [4, 8, 12, 16, 24, 40],
      light: { frame: "#E8F0F3", bg: "#FFFFFF", surface: "#F4F8FA", soft: "#E9F0F3", text: "#152D36", muted: "#526974", line: "#E1EAEE", control: "#7D929C", accent: "#0A6676", onAccent: "#FFFFFF", tint: "#DAEEF2" },
      dark: { frame: "#0C1417", bg: "#151F23", surface: "#1B282D", soft: "#233238", text: "#E5EFF2", muted: "#9CB1B9", line: "#24333A", control: "#6C828B", accent: "#76CFE0", onAccent: "#04252C", tint: "#1C3D46" },
      layout: "画布或时间轴占满，工具栏和属性面板可收起，位置可记住；做完的收起来，空间留给还没做的",
      signature: "命令面板：Ctrl/Cmd+K 能找到所有功能",
      motion: "直接操作零延迟，面板开合 120–160 毫秒",
    },
  },
};

const SEMANTIC = {
  light: { success: "#176B3A", warning: "#8A5200", danger: "#B3211B" },
  dark: { success: "#74D498", warning: "#F2BC66", danger: "#FF938A" },
};

const SOFT = {
  light: { successBg: "#DFF4E8", warningBg: "#FFEFCF", dangerBg: "#FDE5E8" },
  dark: { successBg: "#1B3B2C", warningBg: "#41321A", dangerBg: "#48232B" },
};

const mix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));
const hex = (rgb) => "#" + rgb.map((v) => v.toString(16).padStart(2, "0")).join("").toUpperCase();

// 把品牌色调到在页面底色和面板上都能读清楚，尽量少改
export function fitAccent(brand, theme, dark) {
  const from = parseHex(brand), to = dark ? [255, 255, 255] : [0, 0, 0];
  for (let t = 0; t <= 1; t += 0.02) {
    const c = mix(from, to, t);
    const tint = mix(parseHex(theme.surface), c, 0.12);
    if ([theme.bg, theme.surface, theme.frame ?? theme.bg].every((b) => contrast(c, parseHex(b)) >= 4.5) && contrast(c, tint) >= 4.5 && contrast(parseHex(theme.text), tint) >= 4.5) {
      const on = ["#FFFFFF", "#101010"].sort((a, b) => contrast(parseHex(b), c) - contrast(parseHex(a), c))[0];
      return { accent: hex(c), onAccent: on, tint: hex(tint), changed: t > 0 };
    }
  }
  throw new Error("这个品牌色无法调整到可读的对比度");
}

export function themeOf(d, mode, brand) {
  const base = { ...d[mode], ...SEMANTIC[mode], ...(d[mode].frame && SOFT[mode]) };
  if (!brand) return base;
  // 底框和浅填充跟着品牌色带一点色相，整套颜色才像一家人
  if (base.frame) for (const [k, n] of mode === "dark" ? [["frame", 0.03], ["soft", 0.12]] : [["frame", 0.09], ["soft", 0.08]]) {
    const { accent } = fitAccent(brand, d[mode], mode === "dark");
    base[k] = hex(mix(parseHex(mode === "dark" && k === "frame" ? "#0E1116" : base.bg), parseHex(accent), n));
  }
  const { changed, ...rest } = fitAccent(brand, base, mode === "dark");
  return { ...base, ...rest };
}

export function tokensCss(d, brand) {
  const vars = (t) => Object.entries(t).map(([k, v]) => `  --${k.replace(/[A-Z]/g, (c) => "-" + c.toLowerCase())}: ${v};`).join("\n");
  const names = ["caption", "body", "lead", "title", "headline", "display"];
  return `:root {
  color-scheme: light dark;
${vars(themeOf(d, "light", brand))}
  --font-heading: ${d.heading};
  --font-body: ${d.body};
${d.scale.map((v, i) => `  --text-${names[i]}: ${v / 16}rem; /* ${v}px */`).join("\n")}
${d.space.map((v, i) => `  --space-${i + 1}: ${v}px;`).join("\n")}
${["s", "m", "l"].map((n, i) => `  --radius-${n}: ${d.radius[i]}px;`).join("\n")}
  --ease-out: cubic-bezier(.2, .8, .2, 1);
  --fast: 120ms;
  --normal: 200ms;
}
@media (prefers-color-scheme: dark) {
  :root {
${vars(themeOf(d, "dark", brand)).replace(/^/gm, "  ")}
  }
}
@media (prefers-reduced-motion: reduce) {
  *, ::before, ::after { animation-duration: .01ms !important; transition-duration: .01ms !important; scroll-behavior: auto !important; }
}`;
}

// 让界面显得像模板的常见写法
export const GENERIC = [
  "紫蓝渐变、渐变文字、发光光斑、毛玻璃当作默认风格",
  "所有内容都装进同样圆角、同样阴影的卡片，三列等分排开",
  "每个标题上方加一个小标签，每个条目配一个带底色圆角方块的图标",
  "表情符号当图标，或混用不同线宽的图标",
  "标题居中、副标题居中、两个按钮并排的万能首屏",
  "用“赋能、一站式、轻松高效”之类换到任何产品都成立的文案",
  "编造的用户评价、客户标志和漂亮整数的数据",
  "每个元素滚动时都淡入上移",
  "把展示稿的手法用在工具上：超大数字、悬浮的大圆角白面板、底部悬浮工具条、深色胶囊标签",
  "用代码画的插图、色块和没人问过的图表填满版面",
];

export const POLISH = [
  "层级：眯起眼睛看，第一眼、第二眼、第三眼分别落在哪里？与任务的重要顺序一致",
  "字体：标题行高 1.1–1.3，正文 1.5–1.75；大字号略收紧字距，中文正文不加负字距",
  "数字：表格、价格、计时使用等宽数字（tabular-nums），变化时不左右跳",
  "对齐：图标与文字按视觉中心对齐；同列内容共用一条左边线",
  "间距：相关的靠近，不相关的拉开，组间距至少是组内距的 2 倍",
  "圆角：内层圆角 = 外层圆角 − 内边距，避免内外同值",
  "颜色：强调色只给主操作和当前状态；大面积颜色来自内容或底色的明度层次，不来自装饰",
  "阴影：只给真正浮在上层的东西，同一套光源方向",
  "文案：标题说结论，按钮说动作，错误说怎么办；用真实长度的内容测试",
  "图形：数据和时间按真实比例画，标注对准它说明的位置；示意图不能夸大差别",
  "对照：成对的名称和数值靠近放，整组宽度约 400px 以内，不要拉到两端",
  "焦点框：在会裁切的容器里用负的 outline-offset，保证四边都看得见",
  "断行：标题不留单字成行（text-wrap: balance），数字和单位不拆开",
];

// 组件交互规格
export const COMPONENTS = {
  button: { name: "按钮", rules: [
    "状态齐全：默认、悬停、按下、聚焦、处理中、禁用；按下在 100 毫秒内有变化",
    "处理中保持宽度不变，写明在做什么（“正在提交”），并阻止重复点击",
    "尽量不用禁用来表达“还没填完”：允许点击，然后指出缺什么；必须禁用时在旁边写原因",
    "文案是具体结果：“删除 3 个订单”，不是“确定”",
  ] },
  input: { name: "输入框与表单", rules: [
    "离开输入框时校验，已报错的字段在修改过程中实时消除错误",
    "错误写在字段下方，用 aria-describedby 关联，并预留位置避免页面跳动",
    "接受用户的自然写法：自动去空格、识别全角字符和带分隔符的号码",
    "回车提交；提交失败时焦点移到第一个错误字段，已填内容全部保留",
    "粘贴、自动填充、撤销都不能被拦截；中文输入法组词期间不触发校验和快捷键",
  ] },
  dialog: { name: "弹窗", rules: [
    "先问能不能不用弹窗：可撤销的操作直接做，加撤销；复杂内容用页面或侧边面板",
    "打开后焦点进入弹窗并限制在内，Esc 关闭，关闭后焦点回到触发的按钮；背景不滚动",
    "点击遮罩关闭只用于没有输入内容的弹窗",
    "标题写清将发生什么，危险操作写明对象和数量，默认焦点放在安全选项上",
    "优先使用原生 dialog 元素和 showModal()",
  ] },
  menu: { name: "菜单与下拉选择", rules: [
    "方向键移动、回车选择、Esc 关闭、输入首字母跳转；选项超过约 10 个时可以搜索",
    "靠近屏幕边缘时自动翻转，不被裁切",
    "子菜单允许鼠标斜向移动，不会中途消失",
    "2–5 个互斥选项直接用单选或分段控件，不藏进下拉",
  ] },
  toast: { name: "轻提示与撤销", rules: [
    "只用于不需要处理的结果；错误和需要决定的事留在原位置",
    "带撤销的提示至少停留 8 秒，悬停或聚焦时暂停计时",
    "用 role=status 播报，不抢焦点，不遮挡主操作",
    "连续操作合并成一条（“已归档 5 项”），不堆叠一排",
  ] },
  loading: { name: "加载与等待", rules: [
    "300 毫秒内完成的不显示加载，避免闪烁；显示后至少停留 400 毫秒",
    "已知结构用占位骨架，尺寸与真实内容一致；刷新时保留旧内容并标记正在更新",
    "长任务显示进度、剩余数量，可以离开页面，完成后通知",
    "结果可预测、失败可回退的操作先更新界面再请求服务器；支付和删除不要这样做",
  ] },
  table: { name: "表格", rules: [
    "点击行打开详情，复选框区域扩大到整个单元格，互不误触",
    "Shift 点击连续选择；方向键移动，空格选中",
    "批量操作栏出现时不推动内容；跨页选择要写明“已选本页 50 条，选择全部 1,284 条”",
    "排序、筛选后保留选中项，并说明有几条已不在当前视图",
    "打开详情再返回时，滚动位置和高亮行不变",
  ] },
  search: { name: "搜索与筛选", rules: [
    "输入停顿约 200 毫秒后查询，丢弃过期的返回结果，避免旧结果覆盖新结果",
    "已选条件显示在结果上方，可以逐个移除和一键清空",
    "切换筛选时保留旧结果直到新结果返回，并显示结果数量",
    "没有结果时说明是哪个条件太严，并提供一键放宽",
  ] },
  drag: { name: "拖放与直接操作", rules: [
    "按下后移动超过约 5 像素才算拿起，否则仍是点击；鼠标指针变成抓取样式",
    "拿起、可放置、不可放置三种状态清楚，显示准确的落点，并自动对齐到最近的有效位置",
    "拖动时实时说出结果：放在这里会怎样、要多花多少；不能放就写出原因，不要等松手才报错",
    "松手后从手的位置滑到落点，150–260 毫秒；放好的东西还能再拿起来",
    "靠近边缘自动滚动，Esc 取消并回到原位；可以连续撤销",
    "一定要有不用拖动的替代方式：点选后再点位置、菜单里的“移动到”、键盘操作",
  ] },
  scrub: { name: "滑动调节与预览", rules: [
    "内容跟着手连续变化，不是松手才变；停在两档之间时画面也要成立，不出现重影",
    "松手后落到最近的一档，约 200 毫秒；手机上快速一划也能换一档",
    "提前加载相邻的内容，滑动时不能出现空白",
    "只在横向滑动时接管，不影响页面上下滚动",
    "同时支持点击和左右方向键，结果一致",
  ] },
  transition: { name: "转场与连续动作", rules: [
    "同一个东西出现在两个界面里时，让它从原位置变到新位置，返回时原路回去；网页可用 View Transitions，不支持时直接切换",
    "列表增删、排序时，留下的条目滑到新位置，看得出谁走了、谁来了；用 transform，不用改高度",
    "标题和操作浮在移动的图片上面，不被盖住",
    "转场期间仍然可以点击和按键，新的操作立即打断旧的动画",
    "高频的浏览和切换不加转场；每天要做几百次的操作，动画不超过 200 毫秒",
    "开启“减弱动态效果”时直接切换；脚本里的动画不受 CSS 控制，要单独判断 prefers-reduced-motion",
  ] },
  memory: { name: "记住与预填", rules: [
    "输入中的内容自动保存到本机，刷新、误关、断网后还在；写明“已保存”，没存上也要说",
    "记住每类对象上次的选择，再次打开时已经选好，并写明“已按上次选好”",
    "粘贴时认出里面的结构并填进对应的格子，认不出的部分留在原处，不丢字",
    "记住的内容可以一键清除；密码、证件、健康等敏感信息不存在本机",
    "公用设备和多人账号要按用户分开保存",
  ] },
  navigation: { name: "导航与返回", rules: [
    "当前位置有明确标识，不只靠颜色",
    "返回恢复滚动位置、筛选和展开状态；弹层打开时，返回先关弹层",
    "页面切换后焦点移到新页面标题，并更新网页标题",
    "常去的地方两步以内能到；专业用户可以用快捷键或命令面板",
  ] },
  sheet: { name: "手机底部面板", rules: [
    "可以下滑关闭，也必须有可见的关闭按钮；内容滚到顶部后才触发下滑",
    "高度随内容变化，最高约 90% 屏幕，底部避开安全区",
    "键盘弹出时主操作仍然可见",
    "跟手移动，松手后按速度和位置决定开合，200–300 毫秒",
  ] },
  empty: { name: "空状态与错误", rules: [
    "区分四种空：第一次使用、筛选无结果、已全部处理完、没有权限，文案和动作各不相同",
    "第一次使用时展示一个真实示例或模板，而不是只放一张插画",
    "错误说清发生了什么、内容有没有保存、下一步怎么做，重试按钮放在错误旁边",
    "局部出错只影响局部，不把整页换成错误页",
  ] },
};

// 惊艳的操作：按用户在做的事来选，不按效果来选。每个产品只选一个做到极致
export const MOMENTS = {
  look: { name: "凑近看细节", pain: "图放大以后找不到刚才说的是哪里", idea: "点一句说明，画面推到那一处；手指推着整面墙走，底色跟着下一张变过去；捏合从手指的位置放大", keep: "每句说明都能点；数字键看细节，方向键换一张，Esc 看全图" },
  amount: { name: "控制多少", pain: "填一个数字，不知道是多是少", idea: "按住，东西就慢慢涨上来，到刚好的线轻轻一震，松手就停；没到可以接着按，过了告诉他怎么补救", keep: "一个按钮直接到刚好；空格按住也行；能撤回" },
  brush: { name: "一次处理一大片", pain: "一个一个勾，勾完再去别处填", idea: "按住划过去就选中一片，选区贴着东西的形状；旁边立刻长出推杆，上下推，颜色和收入跟着变", keep: "方向键移动选区，加减号调数值；换选区和改数值都能撤回" },
  browse: { name: "浏览和挑选", pain: "看完一个要退回来，忘了刚才在哪里", idea: "点开的图片从原位长大到整屏，返回时缩回原处；看大图时左右键接着看下一张", keep: "返回后的位置和焦点；点击、方向键、Esc 都能用" },
  arrange: { name: "安排和分配", pain: "要在心里算每个位置合不合适", idea: "拿着对象划过每个位置，代价实时显示，放不了的说出原因，松手就位；常规情况给一个“全部排好”", keep: "点选、数字键和连续撤销" },
  time: { name: "沿时间或顺序看", pain: "一格一格点，看不出变化", idea: "按住时间条滑动，画面跟着手连续变化，松手停在最近的一格", keep: "点击和方向键；相邻内容提前加载" },
  judge: { name: "核对和审批", pain: "结论在一边，依据在另一边，要来回找", idea: "指到一条结论，对应的依据留亮、其余退后；处理完一条，下一条滑上来接替", keep: "键盘聚焦时同样点亮；不改变原有布局" },
  numbers: { name: "看数据找原因", pain: "看得出有问题，说不出差多少", idea: "在图上划一段，立刻算出这段差多少、占整体多少；点一条线索，图上标出那段时间", keep: "线索可以用键盘点；提供数字表格" },
  collect: { name: "收集和录入", pain: "从别处抄过来，一格一格填", idea: "整段粘贴，自动拆成字段并填好，认出了什么写清楚，光标停在唯一需要人写的那一格", keep: "认错了能改，能撤销；认不出时不丢字" },
  add: { name: "选购和加入清单", pain: "不确定加没加上，还要再点开看", idea: "选中的东西从列表移到详情，确认后落进底部清单，数量和总价同时变；再次打开时已按上次选好", keep: "清单刷新后还在；一键照上次再来一份" },
  tune: { name: "调节参数", pain: "改一下看一下，来回试", idea: "拖动时结果实时变化，按住可以对比原来的样子，松手才记一次撤销", keep: "可以直接输入数字；一键回到默认" },
  wait: { name: "等待结果", pain: "不知道好了没有，不敢离开", idea: "按下的按钮原地变成进度，再原地变成结果；先出来的部分先能用", keep: "能取消，能离开，完成后通知" },
  find: { name: "查找", pain: "记不清准确的词", idea: "边输边缩小，留下的条目滑到一起，命中的字标出来；没有结果时直接给出最接近的", keep: "清空后回到原来的位置；回车打开第一条" },
};

// 质量关卡：1–5 分，3 是合格，4 是优秀，5 是顶级
export const RUBRIC = {
  clarity: ["目标与层级", "第一眼就看到最重要的内容和唯一的主操作；去掉任何一个元素都会有损失"],
  flow: ["流程与效率", "完成任务没有多余的步骤、选择和输入；中断后能接着做"],
  feedback: ["反馈与状态", "每个操作立即有回应；空、加载、错误、部分成功都认真设计过"],
  recovery: ["防错与恢复", "错误难以发生，发生后容易撤销；内容不会丢"],
  humane: ["人性化与方便", "上次的选择、草稿和位置都还在；知道的不再问；最常见的任务步数已经减到最少，点、拖、按键都能完成"],
  delight: ["惊艳", "有一个只属于这个产品的操作，把最费力的一步变成手上的一下，第一次用会惊喜，用一百次也不嫌慢"],
  visual: ["视觉完成度", "主体一眼看到，轻重和层次分明，像真实在用的产品；字体、间距、颜色、对齐精确，放大看细节仍然成立"],
  identity: ["辨识度", "内容和版式来自这个产品自己；换成别家的名字就不成立；没有模板感和多余装饰"],
  content: ["文案与内容", "具体、简短、真实；换到别的产品就不成立"],
  inclusive: ["可用与适配", "键盘、读屏、放大、深色、窄屏和减弱动画下同样好用"],
};
