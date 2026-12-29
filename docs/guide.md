# 使用手册

[返回首页](../README.md)

- [工具](#工具)
- [平台](#平台)
- [内置流程](#内置流程)
- [视觉方向](#视觉方向)
- [组件](#组件)
- [动效](#动效)
- [企业交互底线](#企业交互底线)
- [两位专家](#两位专家)
- [质量关卡](#质量关卡)
- [检测 Electron 客户端](#检测-electron-客户端)
- [各个工具怎么装](#各个工具怎么装)
- [更新和卸载](#更新和卸载)
- [常见问题](#常见问题)

## 工具

每个服务有 20 个工具，其中 19 个相同，另外 `motion_effects` 只在 `uiux-toc`，`check_workbench` 只在 `uiux-tob`。平时不用记名字，AI 会按顺序调用。

设计前：

| 工具 | 用途 |
|---|---|
| `expert_method` | 读体验师或 UI 设计师的完整方法 |
| `design_brief` | 列出原则、流程和必须设计的状态 |
| `ue_spec` | 生成 UE 功能规格的框架，共 15 节 |
| `check_ue_spec` | 找出规格里漏写和含糊的地方，列出验收项 |
| `design_direction` | 选视觉方向，返回配色、字体、间距等变量。至少要给 3 条产品事实，可以传品牌色，或从世界各地的风光里取色 |
| `interaction_design` | 数清现在要几步，返回怎么删步骤、替用户记住什么，以及浏览、凑近看、控制多少、安排、核对等 13 类事情里可以做的一个让人记住的操作。附手感规则和能直接用的拖动、按住、弹簧代码 |
| `interaction_spec` | 取日常组件的样式、动效和 HTML + CSS + JS 代码，以及什么时候用、键盘操作和异常处理。面向个人 43 种，面向企业 37 种 |
| `motion_effects` | 仅 `uiux-toc`。选炫酷或温和的动效，返回能直接用的 HTML + JS 代码 |
| `platform_rules` | 查某个平台的规范 |
| `flow_pattern` | 查某个流程的步骤和常见错误 |

检查时：

| 工具 | 用途 |
|---|---|
| `audit_page` | 打开网页测量，返回问题和截图。不点击、不提交 |
| `check_ai_look` | 找界面和文案里的模板痕迹 |
| `check_design_presence` | 找单薄的地方：没有主体、字号拉不开、大块空白、只有一层底、全靠细线分隔等 |
| `check_workbench` | 仅 `uiux-tob`。查最醒目的按钮和核对结果是否矛盾、主按钮在小屏幕上看不看得见、列表能不能用方向键、文字有没有被截、空白多不多，样式像不像老后台。只按一次向下键，不点击 |
| `test_flow` | 按步骤点击、拖动、输入和刷新，测反馈时间、过渡时间、跳动、焦点和报错，并统计用户一共操作了几次 |
| `check_feel` | 上手拖一次或按住一次，量手感：按下有没有反应、落后手多少像素、卡不卡、松手跳不跳、多久停稳、半路抓不抓得住、能不能撤回、键盘能不能做 |
| `review_checklist` | 生成人工走查清单 |
| `check_contrast` | 算两个颜色的对比度 |

交付前：

| 工具 | 用途 |
|---|---|
| `expert_review` | 体验师问 11 个问题，UI 设计师问 8 个，要写出依据，漏答算没通过 |
| `prioritize_issues` | 给问题排先后 |
| `quality_gate` | 按证据评分，决定通过还是再改 |

`test_flow` 和 `check_feel` 会真的触发页面功能，默认只能操作本机地址。请用开发或测试环境。

## 平台

| 平台 | 参数 | 自动检测 |
|---|---|---|
| PC 网站：官网、电商、内容站 | `pc-site` | 支持 |
| PC 网页应用：工具、后台 | `pc-web` | 支持 |
| 手机网页 | `mobile-web` | 支持，浏览器模拟，不等于真机 |
| Windows 客户端 | `windows` | 只支持 Electron、WebView2 等网页内核 |
| macOS 客户端 | `macos` | 只支持 Electron 等 Chromium 内核 |

五个平台都有规范和走查清单。WinUI、WPF、SwiftUI、AppKit 这类原生客户端，把截图发给 AI，用 `review_checklist` 走查。

## 内置流程

- `uiux-toc`：新用户引导、注册登录、搜索、支付、付费墙、权限请求、设置与注销、内容流
- `uiux-tob`：企业开通、SSO 登录、仪表盘、数据表格、批量操作、复杂表单、审批、排班与调度、角色权限、数据导入、操作日志

## 视觉方向

- `uiux-toc`：编辑版面、明快色块、安静专注、强烈动感、精密工具
- `uiux-tob`：高密度操作台、清爽协作、稳重可信、专业创作

规则的来源见[设计依据](design-sources.md)。

每个方向都有浅色和深色配色，并通过了对比度测试。传入的品牌色如果太浅或太深，会调整到文字能看清。

没有品牌色时，可以从真实风景照里取色：冰岛极光、冰岛冰瀑、土耳其卡帕多奇亚、玻利维亚盐沼、加拿大梦莲湖、中国桂林。也可以让 AI 找你指定的地方。

## 组件

两个服务各有一套样子。面向个人 43 种，重在手感，能在[组件样片](../examples/toc-components.html)里亲手试；面向企业 37 种，重在看得清、改得快，常用的在[订货表格](../examples/tob-components.html)里试，左下角的“组件”能逐个看。`interaction_spec` 每次最多给 6 个的代码。

| 类别 | 组件 |
|---|---|
| 操作 | 按钮、收藏、悬浮按钮 |
| 导航 | 标签页、底部导航、步骤条、页内目录、菜单 |
| 输入 | 输入框、验证码、搜索、下拉选择、分段选择、单选、多选、开关、滑动选择、数量、评分、日期、上传 |
| 展示 | 卡片、列表、头像、数字角标、标签与筛选、折叠、轮播、图片、时间线 |
| 浮层 | 文字提示、气泡卡片、弹窗、抽屉、分步引导 |
| 反馈 | 轻提示、通知、页内提醒、进度、骨架屏、等待、空状态、结果 |
| 只有企业的 | 表格、筛选、批量操作 |

企业那套没有收藏、悬浮按钮、底部导航、滑动选择、评分、卡片、轮播、图片和分步引导。按钮、菜单、输入框、下拉、搜索、分段、单选、多选、开关是单独设计的，其余的沿用同一份代码，换成小尺寸和短时长。

面向个人的气质写在 `<html data-tone="…">`：`soft` 温和，`bold` 炫酷。面向企业的只有一种，不用写。颜色接 `design_direction` 给的变量，不用另外配。

已经在用 Ant Design、Element 这类组件库时，不用换掉它，让 AI 把这里的尺寸、状态和动效写进主题。样式用到了较新的 CSS，请用近两年的浏览器；旧浏览器里功能照常，部分过渡会没有。

直接说就行：

> 这一页的按钮和标签页太普通了，用 uiux-toc 的组件规则改一遍，要温和一点

## 动效

只在 `uiux-toc`。十二种，都能在[动效样片](../examples/toc-motion.html)里亲手试，代码在 [motion.js](../examples/motion.js)。

| 气质 | 动效 | 用多少 |
|---|---|---|
| 炫酷 | 原位长大、从指尖铺开、跟手倾斜、甩出去、翻牌换景、数字滚动 | 一页最多一处，放在用户最在意的那一下 |
| 温和 | 呼吸、慢慢溶解、轻轻落位、一笔画成、水位上涨、展开 | 可以常用，每次都短 |

纯 JS，不依赖任何库。系统设置了减弱动态效果时，直接显示结果。

直接说就行：

> 用 uiux-toc 给照片墙加一个炫酷的动画，点开照片时用

## 企业交互底线

只在 `uiux-tob`，每一条都附带怎么验证：

1. 建议：先核对，给出建议和理由，最醒目的按钮跟着建议走
2. 接续：处理完自动到下一条
3. 次数：最常见的一条不超过 2 次操作，用撤销代替确认框
4. 批量：都正常的先挑出来，看一眼就能一起处理
5. 键盘：方向键换行，主要动作有单键
6. 依据：指到结论，依据亮起来
7. 全局：对象多时先给一张图，标题写结论
8. 提前说：做不了的，动手之前就说明原因
9. 剩余：写还剩多久，不只写已经多久
10. 空间：做完的收起来，没有大片空白
11. 样式：浅色底框加白色工作面，不像老后台

### 企业界面的样式怎么搭

- 底框很浅，带主色的色相；上面放一到三块白色工作面，导航和列表直接放在底框上
- 灰色往主色偏一点，不用死灰；每个产品从自己的行业里取主色
- 状态用浅底配同色相的深字，说明文字不染色；实心艳色一屏只有一处
- 主按钮实心，次要按钮用浅填充，只有输入框有边框
- 默认跟随系统深浅色

`check_workbench` 会查出黑色导航条、描深色边的次要按钮、大片饱和色块、满屏彩色小字和虚线下划线。

## 两位专家

方法写在 [skills/ux-expert](../skills/ux-expert/SKILL.md) 和 [skills/ui-designer](../skills/ui-designer/SKILL.md)，MCP 直接读取这两个文件。

不装 MCP 也能单独用：把这两个文件夹复制到 `~/.claude/skills/`，在 Claude Code 里输入 `/ux-expert` 或 `/ui-designer`。

这是把常见的专业做法整理成步骤，不代表有真人专家看过你的界面。

## 质量关卡

评分分 10 项：目标与层级、流程与效率、反馈与状态、防错与恢复、人性化与方便、惊艳、视觉完成度、辨识度、文案、可用与适配。

通过需要同时满足：

- 每项至少 4 分，满分 5 分
- 没有阻断或严重问题
- 没有说不出保留理由的模板痕迹
- 没有说不出理由的单薄之处
- 企业界面做到了上面的交互底线
- 两位专家的评审全部通过
- UE 规格里的验收标准逐条通过
- 最后一次修改后，重新检测和操作过

分数是 AI 自己打的，只用来决定要不要继续改。

## 检测 Electron 客户端

用调试端口启动客户端：

```sh
your-app --remote-debugging-port=9222
```

然后对 AI 说：

> 用 uiux-tob 检查 Windows 客户端，cdp_url 是 `http://127.0.0.1:9222`

端口打开期间，本机其他程序也能控制这个客户端，用完请关闭。

## 各个工具怎么装

先装到电脑上，所有工具共用这一份：

```sh
npm install -g github:LoveMuZiLi/uiux-mcp
```

再把下面这段写进对应的文件。文件里已经有别的服务时，只加中间两行。

```json
{
  "mcpServers": {
    "uiux-toc": { "command": "uiux-toc" },
    "uiux-tob": { "command": "uiux-tob" }
  }
}
```

`~` 是你的用户文件夹，Windows 上是 `C:\Users\你的用户名`。

| 工具 | 写到哪里 | 实测 |
|---|---|---|
| Claude Code | 不用改文件，运行 `claude mcp add --scope user uiux-toc uiux-toc` | 已连接 |
| Codex | 不用改文件，运行 `codex mcp add uiux-toc uiux-toc` | 已连接 |
| Cursor | `~/.cursor/mcp.json`；只给一个项目用时写 `.cursor/mcp.json` | 已连接 |
| Antigravity | `~/.gemini/config/mcp_config.json` | 未实测 |
| Windsurf | 在设置的 Cascade 里打开 MCP 的原始配置文件 | 未实测 |
| Gemini CLI | `~/.gemini/settings.json` | 未实测 |
| Kiro | `~/.kiro/settings/mcp.json` | 未实测 |
| Cline | 点面板上的 MCP Servers，在 Configure 里点 Configure MCP Servers | 未实测 |
| Qwen Code | `~/.qwen/settings.json` | 未实测 |
| Trae | 在设置的 MCP 里选手动添加，粘贴上面的配置 | 未实测，没能打开官方文档核对 |

“已连接”是指在 Windows 上连上服务，并读到了全部工具。Codex 和 Claude Code 的命令里，把 `uiux-toc` 换成 `uiux-tob` 再运行一次，就能加上另一个服务。

下面两个工具的写法不同，都没有实测。

VS Code Copilot，写到 `~/.copilot/mcp-config.json`：

```json
{
  "mcpServers": {
    "uiux-toc": { "type": "stdio", "command": "uiux-toc", "tools": ["*"] },
    "uiux-tob": { "type": "stdio", "command": "uiux-tob", "tools": ["*"] }
  }
}
```

OpenCode，写到 `~/.config/opencode/opencode.json`：

```json
{
  "mcp": {
    "servers": {
      "uiux-toc": { "type": "local", "command": ["uiux-toc"] },
      "uiux-tob": { "type": "local", "command": ["uiux-tob"] }
    }
  }
}
```

没列出来的工具，只要支持本地（stdio）MCP，命令填 `uiux-toc` 或 `uiux-tob`，不用参数。

写好后重开工具。Cursor 等工具会先问你是否允许这个服务，允许后才能用。

想改源码，可以下载到本地，把命令换成 `node`，参数写 `/你的路径/uiux-mcp/bin/toc.js`：

```sh
git clone https://github.com/LoveMuZiLi/uiux-mcp.git
cd uiux-mcp
npm install
```

## 更新和卸载

更新：再运行一次安装命令，然后重开工具。

```sh
npm install -g github:LoveMuZiLi/uiux-mcp
```

卸载：先从工具里删掉这两个服务，再运行 `npm uninstall -g uiux-mcp`。Claude Code 用 `claude mcp remove uiux-toc --scope user`，Codex 用 `codex mcp remove uiux-toc`，其他工具删掉配置里的那两行。

## 常见问题

**连接失败或超时**

先在终端运行 `uiux-toc`。没有报错、光标停住，说明已经装好，按 Ctrl+C 退出，再检查配置。

提示找不到命令时，确认 `node -v` 是 20 以上，并重新运行安装命令。终端里能用、工具里找不到，多半是工具读不到同样的路径：运行 `where.exe uiux-toc`（Windows）或 `which uiux-toc`，把查到的完整路径填进 `command`。

以前用 `npx` 装的，每次启动都要等十几秒，Codex 这类只等 10 秒的工具会连不上。请换成上面的装法。

**安装时提示 `npm error network` 或 `ECONNRESET`**

连 GitHub 的网络断了，再运行一次安装命令。还不行，就先用 git 下载，再从国内镜像装依赖：

```sh
git clone --depth 1 https://github.com/LoveMuZiLi/uiux-mcp.git
cd uiux-mcp
npm install --registry=https://registry.npmmirror.com
npm install -g .
```

这样装的，文件夹要留着，不能删。

**README 里的图片显示不出来**

图片存在 `raw.githubusercontent.com`，网络不稳时会断开。刷新页面，或者换一个网络、代理节点。

**macOS 或 Linux 安装时提示没有权限**

Node.js 装在系统目录时会这样。用 nvm 等工具把 Node.js 装到自己的用户文件夹，再安装一次。

**AI 没有用这些工具**

在要求里写明“用 uiux-toc”或“用 uiux-tob”。还不行，就看工具的 MCP 设置里这个服务有没有打开。

**显示 `Not checked (folder not trusted)`**

当前目录还没被 Claude Code 信任。在这个目录运行一次 `claude`，确认信任即可。

**找不到浏览器**

页面检测需要本机装有 Edge 或 Chrome，其他工具不需要。

**对比度没有结果**

文字在图片、渐变或半透明背景上时算不准，会跳过，数量写在结果的统计里。
