# uiux-mcp

给 AI 编程助手用的 UI & UX 工具，分成两个 MCP 服务：

| 服务 | 面向 | 侧重 |
|---|---|---|
| `uiux-toc` | 个人用户产品 | 快速获得价值、少输入、付费诚实、容易退出 |
| `uiux-tob` | 企业产品 | 角色与权限、效率、批量、防错、可追溯 |

## 支持的平台

| 平台 | 设计规范与走查 | 自动实测 |
|---|---|---|
| PC 网站 `pc-site` | 支持 | 支持 |
| PC 网页应用 `pc-web` | 支持 | 支持 |
| 手机网页 `mobile-web` | 支持 | 支持（用 Chromium 模拟，不等于真机） |
| Windows 客户端 `windows` | 支持 | 仅 Electron / WebView2 等网页内核 |
| macOS 客户端 `macos` | 支持 | 仅 Electron 等 Chromium 内核 |

原生客户端（WinUI、WPF、SwiftUI、AppKit 等）用截图加 `review_checklist` 走查。

## 安装

需要 Node.js 20 以上，以及 Edge 或 Chrome。

```sh
git clone https://github.com/LoveMuZiLi/uiux-mcp.git
cd uiux-mcp
npm install
npm test
```

`npm test` 会用 Edge 模拟客户端，因此测试需要装有 Edge；日常使用不需要。

接入 Claude Code（把路径换成你的实际位置）：

```sh
claude mcp add uiux-toc --scope user -- node /path/to/uiux-mcp/bin/toc.js
claude mcp add uiux-tob --scope user -- node /path/to/uiux-mcp/bin/tob.js
```

其他 MCP 客户端：

```json
{
  "mcpServers": {
    "uiux-toc": { "command": "node", "args": ["/path/to/uiux-mcp/bin/toc.js"] },
    "uiux-tob": { "command": "node", "args": ["/path/to/uiux-mcp/bin/tob.js"] }
  }
}
```

## 工具

| 工具 | 用途 |
|---|---|
| `design_brief` | 动手前生成设计要求、状态清单和验收标准 |
| `platform_rules` | 查询平台的界面与交互规范 |
| `flow_pattern` | 查询常见流程的步骤、必须项和常见错误 |
| `review_checklist` | 生成走查清单 |
| `audit_page` | 在真实浏览器里测量页面，返回问题和截图 |
| `check_contrast` | 计算颜色对比度 |
| `prioritize_issues` | 问题排序，并给出能否上线的结论 |

**ToC 流程**：新用户引导、注册登录、搜索、支付、付费墙、权限请求、设置与注销、内容流

**ToB 流程**：企业开通、企业登录与 SSO、仪表盘、数据表格、批量操作、复杂表单、审批、角色权限、数据导入、操作日志

## 使用示例

- “用 uiux-toc 设计手机网页的会员付费页”
- “用 uiux-tob 检查 http://localhost:3000/orders ，按 PC 网页应用走查并排序问题”

检测 Electron 客户端时，先用调试端口启动它，再把地址交给 `audit_page`：

```sh
your-app --remote-debugging-port=9222
```

调试端口打开期间，本机其他程序也能控制这个客户端，用完请关闭。

## 限制

- 自动实测只能发现可测量的问题，不能判断流程是否合理，也不能代替真实用户测试。
- 每次只检测当前一个页面状态，使用全新的浏览器环境，没有登录状态。
- 背景是图片、渐变或半透明时不判断对比度，数量会写在统计里。
- 规范是对各平台设计指南和 WCAG 的归纳，正式发布前请以官方文档为准。
- 截图会返回给所连接的 AI，检测含敏感数据的页面前请留意。

## 参与贡献

欢迎提交 Issue 和 Pull Request。平台规范在 `src/platforms.js`，业务流程在 `src/toc.js` 和 `src/tob.js`，自动检测在 `src/audit.js`。提交前请运行 `npm test`。

## 许可证

[MIT](LICENSE)
