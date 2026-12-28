# uiux-mcp

**简体中文** | [English](README.en.md)

给 AI 编程助手用的 UI 和 UX 工具（MCP 服务）。它让 AI 先写清功能怎么运作，再动手设计，然后在真实浏览器里测量、点击、看截图，不达标就继续改。

[快速开始](#快速开始) · [怎么用](#怎么用) · [全部工具](#全部工具) · [UE 功能规格](#ue-功能规格) · [常见问题](#常见问题)

<p>
  <img src="docs/tob-light.png" width="66%" alt="ToB 示例：退款审批台">
  <img src="docs/toc-light.png" width="16%" alt="ToC 示例：助眠应用付费页，浅色">
  <img src="docs/toc-dark.png" width="16%" alt="ToC 示例：助眠应用付费页，深色">
</p>

<sub>示例：[退款审批台](examples/tob-refunds.html)（附 [UE 功能规格](examples/tob-refunds.ue.md)）和[助眠应用付费页](examples/toc-paywall.html)。由 AI 使用本项目的视觉方向和检测工具制作，下载后可以直接打开操作。公司、人物和数据均为虚构。</sub>

## 它解决什么问题

| 直接让 AI 写界面，常见的问题 | uiux-mcp 的做法 |
|---|---|
| 一看就是 AI 做的：紫蓝渐变、等分图标卡片、“一站式赋能” | 先要求提供产品独有的事实，再检查界面和文案里的模板痕迹 |
| 只有正常状态，空、加载、出错都没想过 | 写界面前先写 UE 功能规格，漏写的状态和异常会被指出来 |
| 截图好看，点起来有问题 | 按步骤真实点击和输入，测反馈时间、跳动、焦点和报错 |
| AI 说“已完成”，其实没检查 | 质量关卡要求逐项写出依据，验收标准没通过就不算完成 |

## 两个服务

个人用户和企业用户需要的体验不一样，所以分成两个服务。工具相同，内容不同，可以只装一个。

| | `uiux-toc` | `uiux-tob` |
|---|---|---|
| **面向** | 个人用户产品 | 企业产品 |
| **用户特点** | 自愿来，随时会走 | 为了工作，每天反复用 |
| **侧重** | 快速获得价值、少输入、付费透明、容易退出 | 角色权限、效率、防错、可追溯 |
| **内置流程** | 新用户引导、注册登录、搜索、支付、付费墙、权限请求、设置与注销、内容流 | 企业开通、SSO 登录、仪表盘、数据表格、批量操作、复杂表单、审批、角色权限、数据导入、操作日志 |

## 快速开始

**1. 准备**：[Node.js](https://nodejs.org) 20 以上、Git，以及 Edge 或 Chrome。

**2. 接入 Claude Code**

macOS / Linux：

```sh
claude mcp add uiux-toc --scope user -- npx -y -p github:LoveMuZiLi/uiux-mcp uiux-toc
claude mcp add uiux-tob --scope user -- npx -y -p github:LoveMuZiLi/uiux-mcp uiux-tob
```

Windows（`"--"` 的引号不能省，否则 PowerShell 会报 `unknown option '-y'`）：

```powershell
claude mcp add uiux-toc --scope user "--" cmd /c npx -y -p github:LoveMuZiLi/uiux-mcp uiux-toc
claude mcp add uiux-tob --scope user "--" cmd /c npx -y -p github:LoveMuZiLi/uiux-mcp uiux-tob
```

**3. 确认连接**：运行 `claude mcp list`，两个服务都显示 Connected 就可以了。第一次要下载依赖，会慢一些。

**4. 试一下**：重开 Claude Code 会话，发送：

> 用 uiux-toc 检查 #777777 的文字放在 #FFFFFF 背景上，对比度够不够

应该得到 4.47:1，正文不达标，大字达标。

<details>
<summary><b>其他 MCP 客户端（JSON 配置）</b></summary>

```json
{
  "mcpServers": {
    "uiux-toc": {
      "command": "npx",
      "args": ["-y", "-p", "github:LoveMuZiLi/uiux-mcp", "uiux-toc"]
    },
    "uiux-tob": {
      "command": "npx",
      "args": ["-y", "-p", "github:LoveMuZiLi/uiux-mcp", "uiux-tob"]
    }
  }
}
```

Windows 上把 `command` 改成 `"cmd"`，并在 `args` 最前面加上 `"/c", "npx"`。

</details>

<details>
<summary><b>下载到本地运行</b></summary>

```sh
git clone https://github.com/LoveMuZiLi/uiux-mcp.git
cd uiux-mcp
npm install
```

然后让客户端运行 `node /你的路径/uiux-mcp/bin/toc.js` 或 `bin/tob.js`。

</details>

## 怎么用

直接用自然语言说。最好说出服务名，否则 AI 不一定会主动调用。

| 想做什么 | 可以这样说 |
|---|---|
| **写功能规格** | 用 uiux-tob 给“库存盘点”写 UE 功能规格，PC 网页，不清楚的业务规则先问我 |
| **设计一个页面** | 用 uiux-toc 设计手机网页的会员付费页，走完整流程 |
| **检查现有页面** | 用 uiux-tob 检查 http://localhost:3000/orders，按 PC 网页应用走查，并把问题排序 |
| **去掉 AI 味** | 用 uiux-toc 检查 http://localhost:3000 的 AI 味，改完再查一遍 |
| **检查原生客户端** | （附上截图）用 uiux-tob 的 Windows 客户端清单走查这张图 |

### 设计一整套界面

在 Claude Code 里输入 `/mcp__uiux-toc__design_product`，企业产品用 `/mcp__uiux-tob__design_product`。也可以直接说：

> 用 uiux-toc 给我的产品设计一整套 UI 和 UX。产品是＿＿，平台是＿＿，品牌色是＿＿。只有我们才有的三件事：＿＿、＿＿、＿＿

AI 会写好规格，选定一个视觉方向并记进 `DESIGN.md`，先做最核心的一页给你确认，再按同一套规则完成其余页面。

本项目**没有统一的招牌风格**。你给的产品事实和品牌色越具体，结果越不像模板。例如“司机凌晨四点出车，要戴着手套点屏幕”，就比“操作简单高效”有用得多。

## 工作流程

```mermaid
flowchart LR
  A[写 UE 规格] --> B[选视觉方向] --> C[写界面] --> D[实测并看截图] --> E[去 AI 味] --> F[真实操作] --> G{质量关卡}
  G -->|不达标| C
  G -->|通过| H[交付]
```

质量关卡从 8 个方面评分：目标与层级、流程与效率、反馈与状态、防错与恢复、视觉完成度、辨识度、文案、可用与适配。每一项都要写出看到的依据，同时满足下面几条才算通过：

- 每项至少 4 分（满分 5 分）
- 没有阻断或严重问题，没有说不出理由的 AI 味
- 规格里的验收标准逐条通过
- 最后一次修改之后重新实测和操作过

## 检查结果是什么样

下面节选自对[测试页面](test/bad.html)的实际检测，实际使用时还会附上页面截图：

```text
1. [严重 / UX] 可点击区域小于 24×24px（2 处）
   - 修改：用内边距扩大点击区域
   - 例如：button#dot 16×16；a「空链接」 42×19
2. [严重 / UI] 文字对比度不足（1 处）
   - 修改：加深文字或调整背景，直到达到标注的比例
   - 例如：p.pale「这段文字太浅」 1.92:1，需要 4.5:1
3. [严重 / UI] 页面出现横向滚动（内容宽 2016px，可视区 390px）（1 处）
   - 修改：去掉固定宽度，或让宽内容在自己的容器内滚动
   - 例如：div.wide
```

## 全部工具

| 阶段 | 工具 | 用途 |
|---|---|---|
| **设计前** | `design_brief` | 生成设计要求：原则、流程、必须设计的状态、品质要求 |
| | `ue_spec` | 生成 UE 功能规格框架，共 15 个章节，ToC 和 ToB 各有侧重 |
| | `check_ue_spec` | 检查规格有没有漏写和含糊的地方，列出要验证的验收项 |
| | `design_direction` | 选择视觉方向，得到浅色与深色配色、字体、间距、圆角和动效变量；需要提供至少 3 条产品独有的事实，可以传入品牌色 |
| | `interaction_spec` | 查询 12 类组件的状态、时长、键盘操作和异常处理 |
| | `platform_rules` | 查询某个平台的界面与交互规范 |
| | `flow_pattern` | 查询某个流程的步骤、必须项和常见错误 |
| **检查时** | `audit_page` | 在真实浏览器里测量页面，返回问题和截图 |
| | `check_ai_look` | 找出模板化的界面和空洞的文案，例如紫蓝渐变、等分图标卡片、“一站式赋能”，并给出改法 |
| | `test_flow` | 按步骤真实点击和输入，测量反馈时间、布局跳动、焦点和报错 |
| | `review_checklist` | 生成走查清单，检查工具测不出来的问题 |
| | `check_contrast` | 计算两个颜色的对比度 |
| **交付前** | `prioritize_issues` | 按严重程度和影响面排序，给出能否上线的结论 |
| | `quality_gate` | 举证评分，决定通过还是再改一轮 |

**视觉方向**：ToC 有编辑版面、明快色块、安静专注、强烈动感、精密工具 5 种；ToB 有高密度操作台、清爽协作、稳重可信、专业创作 4 种。每种配色都经过对比度测试，传入的品牌色会自动调整到可读的深浅。

`audit_page` 会检查对比度、字号、行长、横向滚动、点击区域、输入框标签、按钮名称、图片说明、键盘焦点、手机缩放、多种屏幕宽度，以及圆角、字体是否成体系等，支持深色模式；ToB 版另外检查表格的表头和数字对齐。它不会点击页面上的内容，也不会提交表单。

`test_flow` **会真实触发页面功能**，默认只允许操作本机地址，请在开发或测试环境使用。

## UE 功能规格

写界面之前，先把功能怎么运作写清楚。规格包含：功能目标、范围、入口与前置条件、操作流程与分支、页面元素与交互、字段与校验、状态、异常处理、提示文案、平台差异、数据埋点、验收标准和待确认问题。另外：

- **ToC** 增加用户与场景、退出与找回
- **ToB** 增加角色与权限、协作与追溯

完整范例：[退款审批的 UE 规格](examples/tob-refunds.ue.md)，对应的[界面](examples/tob-refunds.html)已按其中的验收标准做过自动操作测试；断网、登录过期等需要后端的情况只写在规格里。工具只能检查写得全不全、清不清楚，业务规则对不对仍需要负责人确认。

## 支持的平台

| 平台 | 参数 | 规范与走查 | 自动检测 |
|---|---|:---:|---|
| PC 网站（官网、电商、内容站） | `pc-site` | ✅ | ✅ |
| PC 网页应用（工具、后台） | `pc-web` | ✅ | ✅ |
| 手机网页 | `mobile-web` | ✅ | ✅ 浏览器模拟，不等于真机 |
| Windows 客户端 | `windows` | ✅ | 仅网页内核（Electron、WebView2） |
| macOS 客户端 | `macos` | ✅ | 仅 Chromium 内核（如 Electron） |

WinUI、WPF、SwiftUI、AppKit 等原生客户端，请把截图交给 AI，用 `review_checklist` 走查。

<details>
<summary><b>怎样检测 Electron 客户端</b></summary>

用调试端口启动客户端：

```sh
your-app --remote-debugging-port=9222
```

然后告诉 AI：“用 uiux-tob 检查 Windows 客户端，cdp_url 是 http://127.0.0.1:9222”。

调试端口打开期间，本机的其他程序也能控制这个客户端，用完请关闭。工具只允许连接本机地址。

</details>

## 常见问题

<details>
<summary><b>怎么更新？</b></summary>

用 `npx` 接入的，推送新版本后重开会话就会用上最新代码。下载到本地的，在项目目录运行 `git pull` 和 `npm install`，再重开会话。

想固定版本，把地址写成 `github:LoveMuZiLi/uiux-mcp#提交编号`。

</details>

<details>
<summary><b>怎么卸载？</b></summary>

```sh
claude mcp remove uiux-toc --scope user
claude mcp remove uiux-tob --scope user
```

</details>

<details>
<summary><b>连接失败或启动超时</b></summary>

1. 运行 `node -v`，确认是 20 以上；运行 `git --version`，确认装了 Git。
2. 第一次下载依赖可能超过等待时间，再连一次通常就好。
3. 仍然超时，改用“下载到本地运行”，启动更快，也不受网络影响。
4. 显示 `Not checked (folder not trusted)`，说明当前目录还没有被信任，在这个目录运行一次 `claude` 并确认信任即可。

</details>

<details>
<summary><b>提示没有找到可用的浏览器</b></summary>

页面检测会依次尝试本机的 Edge 和 Chrome，装好其中一个就行。不检测页面的工具不需要浏览器。

</details>

<details>
<summary><b>需要登录的页面怎么检查？</b></summary>

暂时不能自动检测。可以在本地开发环境里用测试数据绕过登录，或者把截图交给 AI，用 `review_checklist` 走查。

</details>

<details>
<summary><b>可以在 Cursor 等其他工具里用吗？</b></summary>

它使用标准的 MCP 协议（stdio 方式），支持这种方式的客户端按上面的 JSON 配置接入即可。目前只在 Claude Code 里确认过能连接。

</details>

## 使用前请了解

- **不能代替真实用户测试。** 自动检测只能发现可以测量的问题，流程是否合理要靠走查和用户反馈。
- **质量关卡是 AI 自评。** 它能逼着 AI 多看、多改，但评分不等于用户的评价，最终请以你的判断为准。
- **AI 味检查给的是线索。** 它只认得常见的写法，没有发现线索不代表设计就有个性。
- **每次只看一个页面的当前状态。** 弹窗、错误提示等状态需要单独检查。
- **复杂背景不判断对比度。** 文字在图片、渐变或半透明背景上时会跳过，并在统计里写明数量。
- **截图会发给你所连接的 AI。** 检测含敏感数据的页面前请留意。
- **目前只在 Windows 上测试过。** macOS 和 Linux 上遇到问题，欢迎提 Issue。

规范内容归纳自各平台的设计惯例和 WCAG，不是官方文档，重要决定请核对原文。

## 参与贡献

欢迎提交 [Issue](https://github.com/LoveMuZiLi/uiux-mcp/issues) 和 Pull Request，误报、漏报和不准确的规范都很值得反馈。

| 想改什么 | 文件 |
|---|---|
| 平台规范和界面状态 | `src/platforms.js` |
| ToC / ToB 的原则和流程 | `src/toc.js`、`src/tob.js` |
| 视觉方向、组件规格和评分标准 | `src/craft.js` |
| 自动检测规则 | `src/audit.js` |
| UE 规格的章节和检查规则 | `src/uespec.js` |
| AI 味的界面线索和文案词表 | `src/ailook.js` |
| 真实操作测试 | `src/flow.js` |
| 工具的参数和输出 | `src/server.js` |

提交前请运行 `npm test`（需要 Edge）。新增检测规则时，请在 `test/bad.html` 里加一个会触发它的例子，并确认 `test/good.html` 没有误报；AI 味的例子放在 `test/ai.html`。

## 许可证

[AGPL-3.0](LICENSE) © 2026 LoveMuZiLi

可以自由使用、修改和商用。如果你分发修改后的版本，或者通过网络向他人提供修改后的版本，需要以相同许可证公开对应的源代码。用它来设计和检查你自己的产品，不会让你的产品也必须开源。以上只是简要说明，以许可证原文为准。
