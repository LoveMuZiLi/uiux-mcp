// 两位专家的方法写在 skills/*/SKILL.md 里，这里只读取，保证 MCP 和单独安装的 skill 内容一致
import { readFileSync } from "node:fs";

const load = (dir, name) => {
  const md = readFileSync(new URL(`../skills/${dir}/SKILL.md`, import.meta.url), "utf8").replace(/\r\n/g, "\n").replace(/^---\n[\s\S]*?\n---\n+/, "");
  const part = Object.fromEntries(md.split(/^## /m).slice(1).map((s) => { const i = s.indexOf("\n"); return [s.slice(0, i).trim(), s.slice(i).trim()]; }));
  const review = part["评审"].split("\n").filter((l) => l.startsWith("- ")).map((l) => { const [, key, question] = l.match(/^- ([^：]+)：(.+)$/); return { key, question }; });
  return { name, text: md.trim(), intro: md.split(/^## /m)[0].replace(/^# .*\n+/, "").trim(), part, review };
};

export const EXPERTS = { ux: load("ux-expert", "体验师"), ui: load("ui-designer", "UI 设计师") };

// 每个问题都要有回答和依据，漏答按没通过算
export function judgeReview(role, answers) {
  const { review } = EXPERTS[role];
  return review.map((q) => {
    const a = answers.find((x) => x.key === q.key);
    return { ...q, pass: !!a?.pass, evidence: a?.evidence ?? "没有回答", fix: a?.fix ?? "" };
  });
}
