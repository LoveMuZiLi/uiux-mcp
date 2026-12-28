// 动效的说明和代码都来自 examples/motion.js，样片页面用的也是同一份，保证给出去的代码是真的跑过的
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";

const source = readFileSync(new URL("../examples/motion.js", import.meta.url), "utf8").replace(/\r\n/g, "\n");
export const EFFECTS = runInNewContext(`${source};EFFECTS`, {});
const helper = source.slice(source.indexOf("const calm"), source.indexOf("const EFFECTS")).trim();
export const codeOf = (id) => {
  const at = source.indexOf(`\nfunction ${id}(`), from = source.lastIndexOf("\n//", at), end = source.indexOf("\n}\n", at) + 2;
  return source.slice(from + 1, end);
};
export const motionCode = (ids) => [helper, ...ids.map(codeOf)].join("\n\n");

export const MOTION_RULES = [
  "先定气质：运动、票务、音乐、活动、揭晓用炫酷的；睡眠、健康、阅读、理财、记录用温和的。拿不准就用温和的",
  "一页最多一处炫酷，放在用户最在意的那一下：打开作品、揭晓结果、表态。其余都用温和的，或者不动",
  "由用户的动作引起，从手指或鼠标的位置开始，到用户要看的地方结束。不要一进页面就满屏淡入上移",
  "动的是用户的内容：照片、票、数字、水位。不用彩带、粒子、光晕这类和内容无关的装饰",
  "时长：常用操作 120–260 毫秒，换画面 300–600 毫秒，揭晓不超过 800 毫秒；只有呼吸、溶解这类让人慢下来的可以更长",
  "随时能打断：动到一半再点，立刻听新的；动画没结束也能点别处",
  "优先动 transform、opacity、clip-path，不卡；高度动画只用在小块内容上",
  "系统关掉动画时直接给结果，功能一样不少",
  "用第十次的眼光看一遍：还想看就留，嫌慢就缩短或删掉",
];

// 每个视觉方向先从这几种里选
export const MOTION_FIT = {
  editorial: ["grow", "dissolve", "unfold"],
  playful: ["fling", "settle", "draw", "pour"],
  calm: ["breathe", "dissolve", "pour", "draw"],
  energetic: ["ripple", "tiles", "tilt", "roll"],
  precise: ["roll", "draw", "unfold"],
};
