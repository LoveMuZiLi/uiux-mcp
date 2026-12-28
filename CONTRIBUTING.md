# 参与开发

欢迎提 Issue 和 Pull Request。误报、漏报和写错的规范都值得反馈，最好附上能重现的页面。

```sh
npm install
npm test
```

测试需要装有 Edge。

| 想改什么 | 文件 |
|---|---|
| 平台规范和界面状态 | `src/platforms.js` |
| 原则和流程 | `src/toc.js`、`src/tob.js` |
| 视觉方向、组件规格、评分标准 | `src/craft.js` |
| UE 功能规格 | `src/uespec.js` |
| 页面检测 | `src/audit.js` |
| 体验师和 UI 设计师的方法 | `skills/*/SKILL.md`，评审问题写成“- 名称：问题” |
| 风光取色 | `src/scenes.js` |
| 模板痕迹和文案词表 | `src/ailook.js` |
| 设计感的规则和检测 | `src/presence.js`，来源写进 `docs/design-sources.md` |
| 操作测试 | `src/flow.js` |
| 工具的参数和输出 | `src/server.js` |

新增检测规则时：

1. 在 `test/bad.html` 里加一个会触发它的例子，模板痕迹加在 `test/ai.html`，单薄的例子是 `test/plain-web.html` 和 `test/plain-client.html`，把展示手法用在工具上的例子是 `test/showy-web.html` 和 `test/showy-client.html`
2. 确认 `test/good.html` 和 `examples` 里的示例没有误报

规范归纳自各平台的设计惯例和 WCAG。修改时请附上依据。
