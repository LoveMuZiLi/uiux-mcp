// 通过真实的 stdio 连接启动两个服务，把每个工具都调用一遍
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { fileURLToPath, pathToFileURL } from "node:url";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { chromium } from "playwright-core";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import { PLATFORM_IDS } from "../src/platforms.js";
import { COMPONENTS, DIRECTIONS, MOMENTS, RUBRIC, themeOf } from "../src/craft.js";
import { PARTS } from "../src/components.js";
import { FEEL_RULES } from "../src/feel.js";
import { contrast, parseHex } from "../src/color.js";
import { EXPERTS } from "../src/experts.js";
import { SCENES } from "../src/scenes.js";
import toc from "../src/toc.js";
import tob from "../src/tob.js";

const here = path.dirname(fileURLToPath(import.meta.url));
const page = (n) => pathToFileURL(path.join(here, n)).href;
let passed = 0;
const BRANDS = [undefined, "#FFD400", "#7C3AED", "#00C853", "#000000", "#FFFFFF"];
const ok = (name) => { passed++; console.log("  通过 " + name); };

for (const pack of [toc, tob].filter((p) => !process.argv[2] || p.id === process.argv[2])) {
  console.log(`uiux-${pack.id}`);
  const client = new Client({ name: "test", version: "1" });
  await client.connect(new StdioClientTransport({ command: process.execPath, args: [path.join(here, "..", "bin", `${pack.id}.js`)] }));
  const raw = (name, args) => client.callTool({ name, arguments: args }, undefined, { timeout: 90000 });
  const call = async (name, args) => {
    const r = await raw(name, args);
    assert(!r.isError, `${name}: ${r.content[0].text}`);
    assert(!/undefined|\[object/.test(r.content[0].text), `${name} 输出里有 undefined`);
    return r;
  };
  try {
    assert.equal((await client.listTools()).tools.length, 20);
    ok("工具数量");
    const pr = async (a) => (await client.getPrompt({ name: "design_product", arguments: { product: "记账", platforms: "手机网页", ...a } })).messages[0].content.text;
    assert((await pr({})).includes("请先问我") && !(await pr({})).includes("undefined"));
    assert((await pr({ facts: "按箱签收", brand_color: "#0B6B41" })).includes("#0B6B41"));
    ok("整套设计命令");

    for (const platform of PLATFORM_IDS) {
      await call("platform_rules", { platform });
      for (const flow of Object.keys(pack.flows)) await call("review_checklist", { platform, flow });
    }
    for (const flow of Object.keys(pack.flows)) await call("flow_pattern", { flow });
    await call("design_brief", { product: "测试", user_goal: "登录", platforms: PLATFORM_IDS, flow: "login" });
    await call("design_brief", { product: "测试", user_goal: "登录", platforms: ["windows"] });
    ok("全部平台 × 全部流程");

    const low = [], facts = ["每单都有温度记录", "司机凌晨四点出车", "客户按箱签收"];
    for (const [id, d] of Object.entries(DIRECTIONS[pack.id])) {
      for (const brand of BRANDS) for (const mode of ["light", "dark"]) {
        const t = themeOf(d, mode, brand);
        const need = (a, b, n) => { const r = contrast(parseHex(t[a]), parseHex(t[b])); if (r < n) low.push(`${id} ${mode} ${brand ?? ""} ${a}/${b} ${r.toFixed(2)} < ${n}`); };
        for (const b of ["bg", "surface"]) {
          need("text", b, 7);
          for (const a of ["muted", "accent", "success", "warning", "danger"]) need(a, b, 4.5);
          need("control", b, 3);
        }
        need("onAccent", "accent", 4.5);
        if (t.frame) {
          for (const a of ["text", "muted", "accent"]) need(a, "frame", 4.5);
          need("text", "soft", 7);
          for (const s of ["success", "warning", "danger"]) need(s, s + "Bg", 4.5);
        }
        need("text", "tint", 4.5);
        need("accent", "tint", 4.5);
      }
      await call("design_direction", { direction: id, facts, brand_color: "#FFD400" });
      await call("design_direction", { direction: id, facts });
      assert((await raw("design_direction", { direction: id })).isError);
    }
    assert.deepEqual(low, []);
    for (const scene of Object.keys(SCENES)) assert((await call("design_direction", { direction: Object.keys(DIRECTIONS[pack.id])[0], facts, scene })).content[0].text.includes(`色彩来源：${SCENES[scene].name}`));
    assert(!(await call("design_direction", { direction: Object.keys(DIRECTIONS[pack.id])[0], facts, scene: "aurora", brand_color: "#7C3AED" })).content[0].text.includes("色彩来源"));
    await call("design_direction", {});
    const everything = (await call("interaction_spec", { components: [...new Set([...PARTS[pack.id].map((p) => p.id), ...Object.keys(COMPONENTS)])] })).content[0].text;
    assert(everything.includes("代码没有给") && !everything.includes("```css") && everything.split("**动效**").length === PARTS[pack.id].length + 1, "组件规则不全");
    ok("视觉方向：全部配色达到对比度要求，任意品牌色可用");

    const plan = { task: "把临时加的单排到车上", steps_now: ["点击一单", "输入车号", "等待保存"], frequency: "constant" };
    for (const k of Object.keys(MOMENTS)) { const t = (await call("interaction_design", { ...plan, kind: [k] })).content[0].text; assert(t.includes(MOMENTS[k].idea) && t.includes("现在 3 步，其中 1 步要用户填或选") && t.includes("没写完的内容"), t); }
    const feelTip = (await call("interaction_design", { ...plan, kind: ["brush"] })).content[0].text;
    assert(FEEL_RULES.every((r) => feelTip.includes(r)) && feelTip.includes("function spring(") && feelTip.includes("function grab("), "交互设计里缺手感规则或代码");
    assert((await raw("interaction_design", { ...plan, kind: [] })).isError);
    ok("交互设计：人性化、方便、惊艳");

    const rate = (n) => Object.fromEntries(Object.keys(RUBRIC).map((k) => [k, { score: n, evidence: "首屏截图中主按钮清晰可见", improve: "缩短标题" }]));
    const gate = async (a) => (await call("quality_gate", { round: 1, audited: true, flow_tested: true, open_severe_issues: 0, ai_look_issues: 0, presence_issues: 0, workbench_issues: 0, feel_issues: 0, expert_failures: 0, unmet_acceptance: 0, scores: rate(4), ...a })).content[0].text;
    assert(/轮：通过/.test(await gate({})));
    for (const a of [{ scores: rate(3) }, { audited: false }, { flow_tested: false }, { open_severe_issues: 1 }, { ai_look_issues: 1 }, { presence_issues: 1 }, { feel_issues: 1 }, { expert_failures: 1 }, { unmet_acceptance: 1 }]) assert((await gate(a)).includes("未通过"));
    assert((await gate({ scores: rate(5) })).includes("最弱的三处"));
    ok("质量关卡");

    for (const role of ["ux", "ui"]) {
      const e = EXPERTS[role];
      assert(e.review.length === { ux: 11, ui: 8 }[role] && (await call("expert_method", { role })).content[0].text.includes(e.part["方法"]));
      assert((await call("expert_review", { role })).content[0].text.includes(e.review.at(-1).question));
      const say = async (answers) => (await call("expert_review", { role, answers })).content[0].text;
      const all = e.review.map((q) => ({ key: q.key, pass: true, evidence: "右侧面板第二行能看到依据" }));
      assert((await say(all)).includes("评审：通过"));
      assert((await say(all.slice(1))).includes("没有通过，1 条"));
      assert((await raw("expert_review", { role, answers: [{ ...all[0], key: "乱写" }] })).isError);
    }
    assert((await call("design_brief", { product: "测试", user_goal: "登录", platforms: ["pc-web"] })).content[0].text.includes("列依据表"));
    // 不读 instructions 的客户端，也要能从第一个工具拿到完整顺序
    const brief = (await call("design_brief", { product: "测试", user_goal: "登录", platforms: ["pc-web"] })).content[0].text;
    for (const n of ["## 交互：人性化、方便、惊艳", "interaction_design", "expert_method", "ue_spec", "design_direction", "audit_page", "check_ai_look", "check_design_presence", "test_flow", "check_feel", "expert_review", "quality_gate"]) assert(brief.includes(n), `design_brief 缺 ${n}`);
    ok("体验师和 UI 设计师的方法与评审");

    const lint = async (markdown) => (await call("check_ue_spec", { markdown })).content[0].text;
    for (const flow of [undefined, ...Object.keys(pack.flows)]) {
      const s = (await call("ue_spec", { feature: "测试", goal: "完成测试", platforms: PLATFORM_IDS, flow })).content[0].text;
      const draft = s.slice(s.indexOf("# UE 功能规格"));
      const r = await lint(draft);
      assert(r.includes("处没有填写") && !r.includes("缺少章节"), r);
      const filled = await lint(draft.replace(/【[^】]*】/g, "提交失败时"));
      assert(!/没有填写|缺少章节|是空的|状态没有写|异常处理没有写/.test(filled), filled);
    }
    assert((await lint("## 1. 功能目标\n\n给出友好提示")).match(/缺少章节“验收标准”[\s\S]*含糊说法：友好提示/));
    if (pack.id === "tob") {
      const spec = await readFile(path.join(here, "../examples/tob-refunds.ue.md"), "utf8");
      const good = await lint(spec);
      assert(good.includes("结构完整") && !good.includes("建议改进") && good.includes("AC-9"), good);
      assert((await lint(spec.replace(/^\| 登录过期.*\n/m, ""))).includes("登录过期"));
      assert((await lint(spec.replace("AC-2", "AC-1"))).includes("编号重复"));
    }
    ok("UE 功能规格");

    const c = (await call("check_contrast", { foreground: "#777777", background: "#fff" })).content[0].text;
    assert.match(c, /4\.47:1[\s\S]*正文（4\.5:1）：不达标[\s\S]*3:1）：达标/);
    assert((await raw("check_contrast", { foreground: "red", background: "#fff" })).isError);
    ok("对比度");

    const issue = { location: "a", evidence: "b", fix: "c", area: "UX" };
    const p = (await call("prioritize_issues", { issues: [{ ...issue, title: "小问题", severity: 1, reach: 3 }, { ...issue, title: "大问题", severity: 4, reach: 2 }] })).content[0].text;
    assert(p.indexOf("大问题") < p.indexOf("小问题") && p.includes("不建议上线"));
    ok("问题排序");

    const bad = await call("audit_page", { platform: "pc-web", url: page("bad.html") });
    const t = bad.content[0].text;
    for (const s of ["文字对比度不足", "小于 12px", "横向滚动", "小于 24×24", "没有名称", "没有标签", "假按钮", "没有真实地址", "没有 alt", "没有可见的 h1", "没有声明页面语言", "看不出焦点位置", "换屏幕宽度", "渐变文字", "表情符号", "transition: all"]) assert(t.includes(s), `PC 漏报：${s}\n${t}`);
    assert.equal(t.includes("数字列没有右对齐"), pack.id === "tob");
    assert.equal(bad.content[1].type, "image");
    ok("PC 问题页全部检出");

    const m = (await call("audit_page", { platform: "mobile-web", url: page("bad.html") })).content[0].text;
    for (const s of ["禁止了用户缩放", "小于 16px", "44×44"]) assert(m.includes(s), `手机漏报：${s}\n${m}`);
    ok("手机问题页全部检出");

    for (const platform of ["pc-site", "pc-web", "mobile-web"]) {
      const g = (await call("audit_page", { platform, url: page("good.html") })).content[0].text;
      assert(g.includes("没有发现问题"), `误报：\n${g}`);
    }
    ok("正常页没有误报");

    const dark = (await call("audit_page", { platform: "pc-web", url: page("good.html"), dark: true })).content[0].text;
    assert(dark.includes("没有发现问题"));

    const shown = pack.id === "toc"
      ? [["toc-water", "pc-site"], ["toc-water", "mobile-web"], ["toc-plants", "mobile-web"], ["toc-scenery", "pc-site"], ["toc-scenery", "mobile-web"], ["windows-rename", "pc-web"], ["mac-notes", "pc-web"], ["toc-coffee", "mobile-web"], ["toc-paywall", "mobile-web"], ["toc-motion", "pc-site"], ["toc-motion", "mobile-web"], ["toc-components", "pc-site"], ["toc-components", "mobile-web"]]
      : [["tob-theatre", "pc-web"], ["tob-components", "pc-web"], ["tob-refunds", "pc-web"], ["tob-stores", "pc-web"], ["tob-dispatch", "pc-web"]];
    const examples = shown.map(([f, p]) => [`../examples/${f}.html`, p]);
    for (const [f, platform] of examples) for (const dark of [false, true]) {
      const t = (await call("audit_page", { platform, url: page(f), dark })).content[0].text;
      assert(t.includes("没有发现问题"), `${f} ${platform}\n${t}`);
    }
    ok(`${shown.length} 个示例画面没有检出问题`);

    const look = async (a) => (await call("check_ai_look", a)).content[0].text;
    const ai = await look({ url: page("ai.html"), platform: "pc-site" });
    for (const s of ["紫蓝", "到处是彩色渐变", "毛玻璃", "等分的图标卡片", "带底色方块", "彩色竖条", "小标签", "全大写", "两个并排按钮", "一排大数字", "大圆角加阴影", "都居中", "文案空话", "万能句式", "抒情", "套话按钮", "像编的数据"]) assert(ai.includes(s), `AI 味漏报：${s}\n${ai}`);
    for (const [f, p] of [["good.html", "pc-web"], ...examples]) {
      const t = await look({ url: page(f), platform: p });
      assert(t.includes("没有发现常见线索"), `${f}\n${t}`);
    }
    const s1 = await look({ url: page("showy-web.html") }), s2 = await look({ url: page("showy-client.html") });
    for (const s of ["超大文字", "大圆角悬浮白面板", "深色实心胶囊"]) assert(s1.includes(s), `漏报 ${s}\n${s1}`);
    for (const s of ["超大文字", "底部悬浮工具条"]) assert(s2.includes(s), `漏报 ${s}\n${s2}`);
    const run = async (f, platform, steps) => { const t = (await raw("test_flow", { platform, url: page("../examples/" + f.split("?")[0]) + (f.includes("?") ? "?" + f.split("?")[1] : ""), steps })).content[0].text; assert(t.includes("走通了") && !t.includes("需要注意"), `${f}\n${t}`); };
    if (pack.id === "toc") {
      await run("toc-scenery.html", "pc-site", [{ action: "click", target: "#year button:nth-child(2)", expect: "h1:has-text('乌尤尼盐沼')" }, { action: "press", value: "ArrowRight", expect: "h1:has-text('冰岛')" }, { action: "click", target: "#save", expect: "text=收藏 1" }]);
      await run("toc-coffee.html?fail", "mobile-web", [{ action: "click", target: "#again" }, { action: "click", target: "#pay", expect: "text=没有付成功" }, { action: "click", target: "#pay", expect: "text=A137" }]);
      await run("toc-coffee.html", "mobile-web", [{ action: "click", target: ".item >> nth=1", expect: "#p-name:has-text('冰拿铁')" }, { action: "click", target: "label:has-text('燕麦奶')" }, { action: "click", target: "#add", expect: "#count:has-text('1 件，¥24')" }, { action: "reload", expect: "#count:has-text('1 件，¥24')" }, { action: "click", target: ".item >> nth=1", expect: "label:has-text('燕麦奶'):has(:checked)" }]);
      await run("toc-scenery.html", "pc-site", [{ action: "drag", target: "#year button:nth-child(3)", to: "#year button:nth-child(7)", expect: "h1:has-text('塞南克修道院')" }, { action: "click", target: "#wall button:nth-child(5)", expect: "h1:has-text('卡帕多奇亚')" }]);
      await run("mac-notes.html", "pc-web", [{ action: "fill", target: "#q", value: "影子", expect: "mark" }, { action: "fill", target: "#q", value: "" }, { action: "click", target: "#del", expect: "text=已删除" }, { action: "click", target: "#undo", expect: "text=已恢复" }]);
    } else {
      await run("tob-stores.html", "pc-web", [{ action: "click", target: "#rows tr:nth-child(2)", expect: "#name:has-text('滨康')" }, { action: "press", value: "ArrowDown", expect: "#name:has-text('文涛')" }, { action: "click", target: "#send", expect: "text=已发给丁一鸣" }, { action: "click", target: "#undo", expect: "#msg:focus" }]);
      await run("tob-stores.html", "pc-web", [{ action: "drag", target: "tr:nth-child(1) .cell[data-h='3']", to: "tr:nth-child(1) .cell[data-h='6']", expect: "text=10 点到 14 点，少" }, { action: "click", target: "tr:nth-child(2) .cell[data-h='1']", expect: "#name:has-text('滨康')" }]);
      const d = (await raw("test_flow", { platform: "pc-web", url: page("../examples/tob-dispatch.html"), steps: [{ action: "drag", target: ".job >> nth=0", to: "[data-no='5']", expect: "text=排给了 5 号车" }, { action: "press", value: "Control+z", expect: "text=已撤销" }, { action: "press", value: "1", expect: "text=排给了 1 号车" }, { action: "click", target: "#auto", expect: "text=4 单都排好了" }] })).content[0].text;
      assert(d.includes("走通了") && !d.includes("需要注意") && d.includes("4 次操作（点击 1，拖动 1，按键 2，输入 0 个字）") && /过渡：\d+ 毫秒/.test(d), d);
      await run("tob-dispatch.html", "pc-web", [{ action: "click", target: ".job >> nth=0", expect: ".slot.best" }, { action: "click", target: ".slot.best", expect: "text=排给了 5 号车" }, { action: "click", target: "#undo", expect: "text=已撤销" }]);
      const qty = (r) => `#goods tbody tr:nth-child(${r}) td:nth-child(6)`;
      await run("tob-components.html", "pc-web", [{ action: "click", target: qty(1) }, { action: "press", value: "4" }, { action: "press", value: "0" }, { action: "press", value: "Enter", expect: "h1:has-text('4 样订得不对')" }, { action: "press", value: "Control+z", expect: "h1:has-text('5 样订得不对')" }, { action: "click", target: "#ok", expect: "#name:has-text('西兰花')" }, { action: "press", value: "Control+Enter", expect: "text=剩下 4 样要看一眼" }]);
      await run("tob-dispatch.html", "pc-web", [{ action: "click", target: "#alarm", expect: ".fix" }, { action: "click", target: ".fix .main", expect: "text=已发短信给 2 家客户" }]);
    }
    ok("新示例能走通主要操作");

    // 每个组件取出来的 HTML、CSS、JS 单独放进空页面，要能跑，不缺样式也不报错
    {
      const dir = await mkdtemp(path.join(tmpdir(), "uiux-")), browser = await chromium.launch({ channel: "msedge" }).catch(() => chromium.launch({ channel: "chrome" }));
      try {
        for (const p of PARTS[pack.id]) {
          const t = (await call("interaction_spec", { components: [p.id], colors: "sample" })).content[0].text, part = (k) => [...t.matchAll(new RegExp("```" + k + "\\n([\\s\\S]*?)\\n```", "g"))].map((m) => m[1]).join("\n");
          assert(pack.id === "tob" ? t.includes("控件 32px") && t.includes("--h: 32px") : t.includes('data-tone="soft"') && t.includes("--h: 52px"), p.id);
          const file = path.join(dir, "part.html"), tab = await browser.newPage(), errors = [];
          await writeFile(file, `<!DOCTYPE html><meta charset="utf-8"><style>${part("css")}</style>${part("html")}<script>${part("js")}</script>`);
          tab.on("pageerror", (e) => errors.push(e.message)); await tab.goto(pathToFileURL(file).href);
          for (const b of (await tab.$$("button:visible")).slice(0, 2)) await b.click({ timeout: 1000 }).catch(() => {});
          await tab.waitForTimeout(80); assert.deepEqual(errors, [], p.id);
          assert(await tab.evaluate(() => [...document.querySelectorAll("button")].every((b) => getComputedStyle(b).borderTopStyle !== "outset")), `${p.id} 还有默认样子的按钮`);
          await tab.close();
        }
        // 倒计时的细线不算过渡，真的慢过渡照样要报
        const slow = async (h) => { const file = path.join(dir, "slow.html"); await writeFile(file, `<!DOCTYPE html><meta charset="utf-8"><style>@keyframes a{to{transform:scaleX(0)}} .on{height:${h}px;background:#333;animation:a 4s linear forwards}</style><button onclick="this.nextElementSibling.className=\x27on\x27">开始</button><div></div>`); return (await raw("test_flow", { platform: "pc-web", url: pathToFileURL(file).href, steps: [{ action: "click", target: "button" }] })).content[0].text; };
        assert(!(await slow(3)).includes("过渡偏长")); assert((await slow(60)).includes("过渡偏长"));
      } finally { await browser.close(); await rm(dir, { recursive: true, force: true }); }
      const mapped = (await call("interaction_spec", { components: ["button"], direction: Object.keys(DIRECTIONS[pack.id])[1] })).content[0].text;
      assert(mapped.includes("--fill: var(--accent)") && mapped.includes(pack.id === "tob" ? "tob-components.html" : 'data-tone="bold"'), mapped);
      ok(`${PARTS[pack.id].length} 个组件的代码单独取出来都能运行`);
    }

    if (pack.id === "toc") {
      await run("toc-components.html", "pc-site", [{ action: "click", target: "#day .days button >> nth=11", expect: "text=5 月 12 日，4:50 到酒店接" }, { action: "click", target: "#people button >> nth=1", expect: "text=3,840 元" }, { action: "click", target: "#t2", expect: "#p2" }, { action: "click", target: "#select .ui-select" }, { action: "press", value: "ArrowDown" }, { action: "press", value: "Enter", expect: "#select .ui-select:has-text('于尔居普')" }, { action: "click", target: "#list button >> nth=0", expect: ".ui-toasts:has-text('移除了一个地方')" }, { action: "click", target: ".ui-toasts button", expect: "#list li:has-text('桂林')" }]);
      const all = (await call("motion_effects", {})).content[0].text, soft = (await call("motion_effects", { tone: "gentle" })).content[0].text;
      assert(all.includes("## 炫酷") && all.includes("## 温和") && !soft.includes("## 炫酷"), all);
      // 给出去的代码单独拿出来要能运行
      for (const id of [...all.matchAll(/^- (\w+)（/gm)].map((m) => m[1])) {
        const code = (await call("motion_effects", { pick: [id], moment: "测试用的一个时刻" })).content[0].text.match(/```js\n([\s\S]*?)\n```/)[1];
        assert.equal(typeof new Function(`${code}; return ${id};`)(), "function", id);
      }
      assert((await call("motion_effects", { pick: ["grow", "tiles"], moment: "点照片看大图" })).content[0].text.includes("同一页只留一个"));
      assert((await raw("motion_effects", { pick: ["grow"] })).isError);
      await run("toc-motion.html", "pc-site", [{ action: "click", target: ".list button >> nth=3" }, { action: "click", target: ".btn.main", expect: "text=梦莲湖，想去" }, { action: "press", value: "ArrowLeft", expect: "text=河口湖，下次再说" }, { action: "click", target: ".list button >> nth=5" }, { action: "click", target: ".btn.main", expect: "[aria-label='1,311']" }, { action: "click", target: ".list button >> nth=8" }, { action: "click", target: ".pick .btn >> nth=1", expect: "text=今年要去的，1 个" }]);
      ok("动效：规则分两类，代码能单独运行，样片能操作");
    }

    if (pack.id === "tob") {
      // 按示例规格的验收标准实际操作
      const ue = async (steps) => { const t = (await raw("test_flow", { platform: "pc-web", url: page("../examples/tob-refunds.html"), steps })).content[0].text; assert(t.includes("走通了") && !t.includes("需要注意"), t); };
      await ue([{ action: "press", value: "j" }, { action: "press", value: "a", expect: "text=已通过 SO-20431" }, { action: "click", target: "#undo", expect: "[aria-selected=true]:has-text('禾木咖啡')" }]);
      await ue([{ action: "press", value: "r" }, { action: "press", value: "Control+Enter", expect: "text=请写明原因" }, { action: "fill", target: "#reason:focus", value: "请补充照片" }, { action: "press", value: "Control+Enter", expect: "text=已驳回 SO-20418" }, { action: "press", value: "/" }, { action: "fill", target: "#q:focus", value: "不存在", expect: "text=清除搜索" }]);
      await ue([{ action: "press", value: "s", expect: "#reason:focus" }, { action: "press", value: "Control+Enter", expect: "text=已请客户补充 SO-20418" }, { action: "click", target: "[data-f=ask]", expect: "text=等客户补充" }]);
      await ue([{ action: "hover", target: ".checks button >> nth=1", expect: "figure.lit >> nth=0" }, { action: "press", value: "r" }, { action: "fill", target: "#reason", value: "写了一半" }, { action: "click", target: "#cancel" }, { action: "press", value: "r", expect: "#reason:focus" }, { action: "press", value: "Control+Enter", expect: "text=已驳回 SO-20418" }]);
      await ue([{ action: "click", target: "#pass", expect: "text=通过 6 笔，一共退" }, { action: "click", target: "#batch-list input >> nth=1", expect: "text=通过 5 笔，一共退" }, { action: "click", target: "#batch-ok", expect: "text=已通过 5 笔" }, { action: "press", value: "Control+z", expect: "[data-f=todo]:has-text('10')" }, { action: "press", value: "s", expect: "#reason:focus" }]);
      ok("示例规格的验收标准");
    }
    assert((await look({ text: "一站式平台，让管理更简单" })).includes("发现 2 类"));
    assert((await look({ text: "浦沿店 8,992\t+1%" })).includes("没有发现"), "相邻两格数字被当成编的数据");
    assert((await look({ text: "已有 10,000+ 用户" })).includes("像编的数据"));
    assert((await look({ text: "订单已发货，预计周三送到。电量 80%，共 12 件。" })).includes("没有发现"));
    assert((await raw("check_ai_look", {})).isError);
    ok("AI 味检查：典型页面全部检出，正常页面没有误报");

    // 单薄的旧设计要被指出来，重新设计过的不能误报
    const presence = async (f, p, dark) => (await call("check_design_presence", { url: page(f), platform: p, dark })).content[0].text;
    for (const f of ["plain-web.html", "plain-client.html"]) { const t = await presence(f, "pc-web", false); assert(/单薄，缺 [3-7] 样/.test(t) && t.includes("没有主体"), `${f}\n${t}`); }
    for (const [f, p] of examples) for (const dark of [false, true]) {
      const t = await presence(f, p, dark);
      // 摘录只给自己写的话用红色，是有意的，只允许这一条提示
      if (f.includes("mac-notes")) assert(t.includes("几乎没有颜色") && !t.includes("没有主体"), t);
      else assert(t.includes("没有发现单薄"), `${f}\n${t}`);
    }
    const stock = await presence("plain-controls.html", "pc-web", false);
    assert(stock.includes("还是浏览器默认的样子") && stock.includes("没有任何过渡"), stock);
    assert((await raw("check_design_presence", { platform: "windows" })).isError);
    ok("设计感检查：单薄的界面检出，示例没有误报");

    if (pack.id === "tob") {
      const work = async (f) => (await call("check_workbench", { url: page(f) })).content[0].text;
      const poor = await work("poor-workbench.html");
      for (const s of ["项不符合，最醒目的按钮却是“通过", "按方向键没有反应", "看不到快捷键", "主按钮在屏幕外", "大片空白", "近黑色的导航条", "次要按钮描着深色边", "红、黄、绿的小字", "点线下划线"]) assert(poor.includes(s), `企业交互漏报：${s}\n${poor}`);
      for (const [f] of examples) { const t = await work(f); assert(t.includes("没有发现问题"), `${f}\n${t}`); }
      assert((await gate({ workbench_issues: 1 })).includes("企业交互还有 1 处"));
      assert(brief.includes("## 企业交互底线"));
      ok("企业交互检查：差的页面检出，示例没有误报");
    }

    const flow = (steps, extra) => raw("test_flow", { platform: "pc-web", url: page("flow.html"), steps, ...extra });
    const f1 = await flow([
      { action: "click", target: "#fast", expect: "text=已保存" },
      { action: "click", target: "#slow" },
      { action: "click", target: "#dead" },
      { action: "click", target: "#native" },
      { action: "click", target: "#broken" },
    ]);
    const ft = f1.content[0].text;
    for (const s of ["走通了", "反馈偏慢", "没有检测到页面内容变化", "原生对话框", "页面报错"]) assert(ft.includes(s), `操作测试漏报：${s}\n${ft}`);
    assert(/1\. 正常/.test(ft), ft);
    assert.equal(f1.content.length, 6);
    const f2 = (await flow([{ action: "click", target: "#none" }, { action: "press", value: "Enter" }])).content[0].text;
    assert(f2.includes("没有走通") && f2.includes("后面 1 步没有执行"));
    assert((await flow([{ action: "drag", target: "#fast" }])).content[0].text.includes("drag 需要 to"));
    assert((await flow([{ action: "wait" }], { url: "https://example.com" })).isError);
    ok("真实操作测试");

    // 手感：好的例子全部通过，生硬的页面每一条都要查出来
    const feel = async (f, a) => (await call("check_feel", { url: page(f), platform: "pc-web", action: "drag", ...a })).content[0].text;
    const stiff = await feel("stiff.html", { target: "#card", by: [-200, 0], result: "#now" });
    for (const n of ["按下有反应", "跟手", "不会误选文字", "松手不跳", "做错能撤回", "键盘也能做"]) assert(stiff.includes(`没有通过 **${n}**`), `手感漏报：${n}\n${stiff}`);
    const smooth = async (f, a) => { const t = await feel(`../examples/${f}.html`, a); assert(t.includes("# 手感：顺手"), `${f} ${a.target}\n${t}`); };
    if (pack.id === "toc") {
      await smooth("toc-water", { platform: "pc-site", target: "#stage", by: [-300, 0], follow: "#strip", result: "#name", undo: { press: "ArrowLeft" }, keys: ["ArrowRight"] });
      await smooth("toc-plants", { platform: "mobile-web", action: "hold", hold_ms: 1700, target: "#pot", result: "#why", undo: { click: "#later" }, keys: [" "] });
      await smooth("toc-plants", { platform: "mobile-web", target: "#pot", by: [-220, 0], follow: "#row", result: "#name", undo: { press: "ArrowLeft" }, keys: ["ArrowRight"] });
    } else {
      await smooth("tob-theatre", { target: "#hall", by: [160, 40], follow_kind: "change", result: "#go", undo: { press: "Control+z" }, keys: ["ArrowLeft", "ArrowLeft"] });
      await smooth("tob-theatre", { target: "#pill", by: [0, 60], result: "#pill", undo: { press: "Control+z" }, keys: ["ArrowDown"] });
    }
    assert((await raw("check_feel", { platform: "pc-web", url: page("stiff.html"), action: "drag", target: "#card" })).content[0].text.includes("drag 需要 by"));
    assert((await raw("check_feel", { platform: "pc-web", url: "https://example.com", action: "hold", target: "body" })).isError);
    ok("手感：生硬的页面检出，示例全部顺手");

    const go = async (f, platform, steps) => { const t = (await raw("test_flow", { platform, url: page(`../examples/${f}.html`), steps })).content[0].text; assert(t.includes("走通了") && !t.includes("需要注意"), `${f}\n${t}`); };
    if (pack.id === "toc") {
      await go("toc-water", "pc-site", [{ action: "press", value: "ArrowRight", expect: "#name:has-text('鸣门')" }, { action: "click", target: "ol button >> nth=1" }, { action: "press", value: "Escape" }, { action: "click", target: "#book", expect: ".book" }, { action: "click", target: ".book .cta", expect: "text=付了 120 元" }, { action: "reload", expect: "text=看我的票" }]);
      await go("toc-plants", "mobile-web", [{ action: "click", target: "#go", expect: "text=刚喝了 250 毫升" }, { action: "click", target: "#later", expect: "text=土干透了" }, { action: "click", target: "#go" }, { action: "reload", expect: "text=今天还有 3 盆渴了" }]);
    } else await go("tob-theatre", "pc-web", [{ action: "click", target: "#go", expect: "#go:has-text('发布')" }, { action: "press", value: "Control+Enter", expect: "text=新价发布了" }, { action: "press", value: "Control+z", expect: "text=撤销了" }, { action: "click", target: ".tips button >> nth=1", expect: "#name:has-text('左侧')" }, { action: "press", value: "Control+z", expect: "#name:has-text('右侧')" }]);
    ok("三个手感示例的操作");

    assert((await raw("audit_page", { platform: "windows" })).isError);
    assert((await raw("audit_page", { platform: "windows", cdp_url: "http://example.com:9222" })).isError);
    assert((await raw("audit_page", { platform: "pc-web", url: "javascript:1" })).isError);
    ok("错误输入会被拒绝");

    // 用带调试端口的浏览器模拟网页内核客户端
    const dir = await mkdtemp(path.join(tmpdir(), "uiux-"));
    const port = pack.id === "toc" ? 19333 : 19334;
    const app = await chromium.launchPersistentContext(dir, { channel: "msedge", headless: true, args: [`--remote-debugging-port=${port}`] });
    try {
      await app.pages()[0].goto(page("bad.html"));
      const w = (await call("audit_page", { platform: "windows", cdp_url: `http://127.0.0.1:${port}`, url: "bad.html" })).content[0].text;
      assert(w.includes("文字对比度不足"));
      assert.equal(await app.pages()[0].title(), "有问题的页面");
      ok("客户端调试端口检测，检测后窗口仍在");
    } finally {
      await app.close();
      await rm(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
    }

    // 深色客户端要按深色检测，不能被改成浅色
    const dir2 = await mkdtemp(path.join(tmpdir(), "uiux-"));
    const app2 = await chromium.launchPersistentContext(dir2, { channel: "msedge", headless: true, colorScheme: null, args: [`--remote-debugging-port=${port + 10}`, "--force-dark-mode"] });
    try {
      const p2 = app2.pages()[0];
      await p2.goto(page("dark-only.html"));
      assert(await p2.evaluate(() => matchMedia("(prefers-color-scheme: dark)").matches), "测试环境没有进入深色");
      const d = (await call("audit_page", { platform: "windows", cdp_url: `http://127.0.0.1:${port + 10}`, url: "dark-only" })).content[0].text;
      assert(d.includes("只有深色模式才看不清"), d);
      await p2.goto(page("../examples/windows-rename.html"));
      const w2 = (await call("audit_page", { platform: "windows", cdp_url: `http://127.0.0.1:${port + 10}`, url: "windows-rename" })).content[0].text;
      assert(w2.includes("没有发现问题"), w2);
      assert((await call("check_design_presence", { platform: "windows", cdp_url: `http://127.0.0.1:${port + 10}`, url: "windows-rename" })).content[0].text.includes("没有发现单薄"));
      ok("深色客户端按深色检测，Windows 示例没有问题");
    } finally {
      await app2.close();
      await rm(dir2, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
    }
    if (pack.id === "toc") {
      const win = async (steps) => { const t = (await raw("test_flow", { platform: "pc-web", url: page("../examples/windows-rename.html"), steps })).content[0].text; assert(t.includes("走通了") && !t.includes("需要注意"), t); };
      await win([{ action: "click", target: "#go", expect: "text=已改名 18 张，跳过 1 张" }, { action: "press", value: "Control+z", expect: "text=已恢复原来的文件名" }]);
      await win([{ action: "drag", target: "[data-name='DSC_4107.JPG']", to: "#nav a:nth-child(6)", expect: "text=1 张移到了桂林" }, { action: "press", value: "Control+z", expect: "text=已撤销" }, { action: "press", value: "Enter", expect: "#zoom[open]" }, { action: "press", value: "ArrowRight" }, { action: "press", value: "Escape" }]);
      await win([{ action: "fill", target: "#name", value: "环球?", expect: "#err:has-text('不能有')" }, { action: "fill", target: "#name", value: "环球" }, { action: "click", target: "#clear", expect: "text=把照片拖到这里" }]);
      ok("Windows 示例操作");
    }
  } finally {
    await client.close();
  }
}
console.log(`\n全部通过：${passed} 组`);
