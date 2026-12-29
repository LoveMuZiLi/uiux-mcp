# 设计依据

[返回首页](../README.md)

设计感相关的规则是读了下面这些公开资料后归纳的，只取方法，不复制任何一家的样子。数值以原文为准，标“本项目”的是我们自己定的。

| 来源 | 取了什么 |
|---|---|
| Linear：[界面改版](https://linear.app/now/how-we-redesigned-the-linear-ui)、[近期更新](https://linear.app/now/behind-the-latest-design-refresh) | 侧栏比内容暗一档；图标和分隔线更少；结构靠感觉到，不靠画出来 |
| Rauno Freiberg：[交互设计](https://rauno.me/craft/interaction-design) | 每天用几百次的操作不加动画；动作可以被打断；危险操作在手势结束时才触发 |
| Microsoft：[层次](https://learn.microsoft.com/windows/apps/design/signature-experiences/layering)、[动效](https://learn.microsoft.com/windows/apps/design/signature-experiences/motion) | 底层加内容层；层级越高阴影越大；进入 167 / 250 / 333 毫秒，退出 167 毫秒 |
| Apple：[为 macOS 设计](https://developer.apple.com/design/human-interface-guidelines/designing-for-macos)、[布局](https://developer.apple.com/design/human-interface-guidelines/layout) | 大屏多展示内容、少分层级、少用模态；重要的放前面；用留白分组 |
| Google：[M3 Expressive 研究](https://design.google/library/expressive-material-design-google-research) | 用大小、颜色、形状突出关键元素；但不要为此拆掉列表和文字标签 |
| Adobe：[Lightroom 文件名模板](https://helpx.adobe.com/lightroom-classic/help/filename-template-editor-text-template.html) | 文件名由字段拼成，并实时显示示例，用在照片改名的例子里 |
| Ant Design：[设计价值观](https://ant.design/docs/spec/values-cn) | 操作有即时反馈；同类事情用同一种做法 |
| Ant Design：[组件总览](https://ant.design/components/overview-cn)、[动效](https://ant.design/docs/spec/motion-cn) | 日常组件分哪几类、各自什么时候用；动效自然、收起比出现快、克制。样式和代码是重新写的 |
| Google Labs：[stitch-skills](https://github.com/google-labs-code/stitch-skills) | DESIGN.md 分哪几节、气氛用几个刻度打分、先写清不许出现的套路、给生成工具的提示词怎么写。这里的文字和三个示例的说明都是自己写的 |

## 本项目自己定的

- 工具类界面字号 3–4 档，最大 20–24px；展示类页面才用大字
- 主体是用户做判断要看的依据，占内容区最大的一块
- 动手前先比较 3 个构图
- 手感的 10 条规则，和 `check_feel` 的数值：落后手不超过 10 像素，松手后 1100 毫秒内停稳
- 体验师和 UI 设计师的方法与评审问题

`check_design_presence` 的阈值是用这个项目的几个页面校准的：两个旧设计（[网页](../test/plain-web.html)、[客户端](../test/plain-client.html)）要被指出单薄，现在的示例不能误报。`check_ai_look` 里针对工具界面的几条，用另外两个被否掉的设计校准（[网页](../test/showy-web.html)、[客户端](../test/showy-client.html)）。样本很少，结果只作参考。
