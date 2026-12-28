// UE 功能规格：生成框架，检查完整性
import { PLATFORMS, STATES } from "./platforms.js";

const COMMON_ERRORS = ["断网或请求超时", "重复点击、重复提交", "登录过期", "数据在操作期间已变化或被删除", "输入超长、为空或含特殊字符", "中途离开后回来"];
const EXTRA = {
  toc: {
    who: ["用户与场景", "| 用户 | 从哪里来 | 想完成什么 | 可能在哪里放弃 |\n|---|---|---|---|\n| 【】 | 【】 | 【】 | 【】 |"],
    errors: ["切到其他应用后返回", "拒绝系统权限", "已扣款但没有收到结果（涉及支付时）"],
    special: ["退出与找回", "- 跳过或关闭后去哪里：【】\n- 已填内容保留多久：【】\n- 以后从哪里重新进入：【】\n- 取消、退订或退款的入口（涉及付费时）：【】"],
  },
  tob: {
    who: ["角色与权限", "| 角色 | 能看到的数据范围 | 可以做 | 不可以做 | 无权限时的表现 |\n|---|---|---|---|---|\n| 【】 | 【】 | 【】 | 【】 | 【】 |"],
    errors: ["多人同时处理同一条数据", "批量操作部分失败", "处理人离职、休假或权限被收回"],
    special: ["协作与追溯", "- 通知谁、什么时候、通过什么渠道：【】\n- 记录哪些操作日志（人、时间、改动前后）：【】\n- 批量上限与导出范围：【】\n- 对上下游系统的影响：【】"],
  },
};
const errorsOf = (id) => [...COMMON_ERRORS, ...EXTRA[id].errors];
export const sectionsOf = (id) => ["功能目标", "范围", EXTRA[id].who[0], "入口与前置条件", "操作流程", "页面元素与交互", "字段与校验", "状态", "异常处理", EXTRA[id].special[0], "提示文案", "平台差异", "数据埋点", "验收标准", "待确认"];

export function specTemplate(pack, { feature, goal, platforms, flow }) {
  const x = EXTRA[pack.id], f = flow && pack.flows[flow];
  const body = {
    "功能目标": `- 用户要完成：${goal}\n- 现在的问题：【有数据写数据，没有就写“假设”】\n- 怎样算成功：【指标、目标值、观察时间】`,
    "范围": "- 这次做：【】\n- 这次不做：【】",
    [x.who[0]]: x.who[1],
    "入口与前置条件": "| 入口 | 位置 | 出现条件 | 进入后停在哪里 |\n|---|---|---|---|\n| 【】 | 【】 | 【】 | 【】 |\n\n前置条件不满足时：【】",
    "操作流程": `**主流程**${f ? `（参考“${f.name}”的常见步骤，按实际业务增删）` : ""}\n\n| 编号 | 用户操作 | 系统响应 | 下一步 |\n|---|---|---|---|\n${(f ? f.steps : ["【】", "【】", "【】"]).map((s, i) => `| F${i + 1} | ${f ? `【${s}】` : s} | 【】 | 【】 |`).join("\n")}\n\n**分支**\n\n- 【从哪一步离开主流程 → 条件 → 去哪里 → 怎么回来】`,
    "页面元素与交互": "| 元素 | 默认 | 触发方式（点击、键盘、手势） | 反馈与时长 | 不可用条件与说明 |\n|---|---|---|---|---|\n| 【】 | 【】 | 【】 | 【】 | 【】 |\n\n- 替用户记住或预填：【内容、从哪里来、保存多久】\n- 让人记住的操作：【哪一个，省了什么力】\n- 不用拖动、关掉动画时怎么完成：【】",
    "字段与校验": "| 字段 | 必填 | 类型与范围 | 默认值 | 校验时机 | 错误提示 |\n|---|---|---|---|---|---|\n| 【】 | 【】 | 【】 | 【】 | 【】 | 【】 |\n\n没有输入字段时写“无”。",
    "状态": `| 状态 | 什么时候出现 | 显示什么 | 用户能做什么 |\n|---|---|---|---|\n${STATES.map((s) => `| ${s.split("：")[0]} | 【】 | 【】 | 【】 |`).join("\n")}`,
    "异常处理": `| 异常 | 系统怎么处理 | 用户看到什么 | 怎么恢复，内容是否保留 |\n|---|---|---|---|\n${errorsOf(pack.id).map((e) => `| ${e} | 【】 | 【】 | 【】 |`).join("\n")}`,
    [x.special[0]]: x.special[1],
    "提示文案": "| 场景 | 原文 |\n|---|---|\n| 【主按钮】 | 【】 |\n| 【成功】 | 【】 |\n| 【失败】 | 【】 |",
    "平台差异": platforms.map((p) => `- ${PLATFORMS[p].name}：【布局、快捷键或手势、返回方式的差别；没有就写“无特殊处理”】`).join("\n"),
    "数据埋点": "| 事件 | 触发时机 | 参数 | 用来回答什么问题 |\n|---|---|---|---|\n| 【】 | 【】 | 【】 | 【】 |",
    "验收标准": "每条只验证一件事，覆盖主流程、分支和异常：\n\n- AC-1：当【条件和操作】时，应【看得见、能测量的结果】\n- AC-2：当【】时，应【】\n- AC-3：当【】时，应【】",
    "待确认": "- 【问题、谁来确认、不确认会影响什么；没有就写“无”】",
  };
  return `# UE 功能规格：${feature}

| 项目 | 内容 |
|---|---|
| 面向 | ${pack.title} |
| 平台 | ${platforms.map((p) => PLATFORMS[p].name).join("、")} |
| 版本 | 0.1 草稿 |

${sectionsOf(pack.id).map((s, i) => `## ${i + 1}. ${s}\n\n${body[s]}`).join("\n\n")}
`;
}

const VAGUE = /友好(?:的)?提示|适当(?:的|地)?|合理(?:的|地)?(?:时间|数量|范围|提示)|尽快|尽量|若干|相关(?:提示|信息|人员)|正常(?:显示|跳转|处理|使用)|体验(?:良好|流畅)|待定|TBD|TODO|以此类推|等等/g;

export function checkSpec(id, markdown) {
  const must = [], better = [], parts = new Map();
  for (const m of markdown.matchAll(/^##\s+(?:\d+[.、]\s*)?(.+?)\s*\n([\s\S]*?)(?=^##\s|(?![\s\S]))/gm)) parts.set(m[1].trim(), m[2].trim());
  for (const s of sectionsOf(id)) {
    const t = parts.get(s);
    if (t === undefined) must.push(`缺少章节“${s}”`);
    else if (!t.replace(/[|\-:\s]/g, "")) must.push(`“${s}”是空的`);
    else if (/【[^】]*】/.test(t)) must.push(`“${s}”还有 ${t.match(/【[^】]*】/g).length} 处没有填写`);
  }
  const rows = (t) => (t || "").split("\n").filter((l) => /^\s*\|/.test(l) && !/^[\s|:-]+$/.test(l)).slice(1);
  const flow = parts.get("操作流程") || "";
  if (parts.has("操作流程") && !/\bF1\b/.test(flow)) must.push("操作流程没有编号（F1、F2……），无法引用和验收");
  if (parts.has("操作流程") && !/分支/.test(flow)) must.push("操作流程只有主流程，没有分支");
  const states = parts.get("状态") || "";
  for (const [n, re] of [["空", /空/], ["加载", /加载/], ["错误", /错误|失败/], ["无权限或未登录", /权限|未登录/], ["离线或弱网", /离线|弱网|断网/]]) if (states && !re.test(states)) must.push(`状态没有写“${n}”；确实不适用也要写明原因`);
  const errors = parts.get("异常处理") || "";
  for (const [n, re] of [["断网或超时", /断网|超时/], ["重复提交", /重复/], ["登录过期", /过期/], ["数据已变化", /变化|被删除|已处理|已被/], ["中途离开", /离开|返回|切到/], ...(id === "tob" ? [["多人同时处理", /多人|同时/], ["部分失败", /部分失败/]] : [])]) if (errors && !re.test(errors)) must.push(`异常处理没有写“${n}”；确实不适用也要写明原因`);
  const criteria = [...(parts.get("验收标准") || "").matchAll(/^\s*-\s*(?:\[[ x]\]\s*)?(AC-\d+)[：:]\s*(.+)$/gm)].map((m) => ({ id: m[1], text: m[2] }));
  if (parts.has("验收标准")) {
    if (criteria.length < 3) must.push(`验收标准只有 ${criteria.length} 条，至少 3 条，格式为“AC-1：当……时，应……”`);
    const dup = criteria.map((c) => c.id).filter((c, i, a) => a.indexOf(c) !== i);
    if (dup.length) must.push(`验收编号重复：${[...new Set(dup)].join("、")}`);
    const loose = criteria.filter((c) => !/当.+应/.test(c.text));
    if (loose.length) must.push(`${loose.map((c) => c.id).join("、")} 没有写清条件和结果（当……时，应……）`);
    if (criteria.length && !criteria.some((c) => /失败|错误|超时|断网|过期|为空|没有|重复|无权限|撤销|取消/.test(c.text))) must.push("验收标准只覆盖正常情况，没有异常或取消的情况");
  }
  for (const [s, t] of parts) {
    const v = [...new Set(t.match(VAGUE) || [])];
    if (v.length) better.push(`“${s}”有含糊说法：${v.join("、")}。换成具体的条件、数值或原文`);
  }
  const n = rows(flow).length;
  if (n > 9) better.push(`主流程有 ${n} 步，检查能否合并或去掉`);
  return { must, better, criteria };
}
