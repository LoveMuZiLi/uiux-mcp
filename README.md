# uiux-mcp

**简体中文** | [English](README.en.md)

一套给 AI 编程助手用的 MCP，帮它设计和检查 PC 网页、PC 客户端和手机网页的界面与交互。

分成两个服务：个人用户产品用 `uiux-toc`，企业产品用 `uiux-tob`。

装好后，AI 会按这个顺序做事：

1. 写 UE 功能规格：流程、字段、状态、异常、权限和验收标准（`ue_spec`、`check_ue_spec`）
2. 根据你的产品定配色、字体和组件交互（`design_direction`、`interaction_spec`）
3. 写界面
4. 打开界面测量，找出看不清、点不准、超出屏幕的地方，再查有没有 AI 模板的痕迹（`audit_page`、`check_ai_look`）
5. 像用户一样点击和输入，看每一步有没有反应（`test_flow`）
6. 对照验收标准打分，没通过就回去改（`quality_gate`）

全部 14 个工具见[使用手册](docs/guide.md)。

## 例子

下面的界面由 AI 制作并修改过几轮，公司、人物和数据都是虚构的。引用的文字是提需求的参考写法，每次做出来的结果会不一样。

### PC 网页：退款审批台

可以这样说：

> 用 uiux-tob 做一个退款审批页，PC 网页。主管每天要逐笔判断，希望不用鼠标也能处理完

![退款审批台：左侧是待处理列表，右侧是金额明细和审批按钮](docs/tob-light.png)

- 按 A 通过，按 R 驳回，处理完自动跳到下一笔
- 右侧直接列出金额怎么算的、这位客户最近退过几次
- 点错了可以在 8 秒内撤销；驳回不写原因会提示

[网页](examples/tob-refunds.html) · [UE 功能规格](examples/tob-refunds.ue.md)

### PC 客户端：照片批量改名

可以这样说：

> 用 uiux-toc 做一个 Windows 客户端，给照片批量改名。照片来自相机、手机和微信，要按拍摄时间编号，改错了能恢复

![照片改名客户端：左侧设置新文件名，右侧逐行对照原文件名和新文件名](docs/windows-light.png)

- 改之前就能逐行看到新名字，同名的会标红并跳过
- 输入 `?` 这类 Windows 不允许的字符，会马上指出来
- 改完按 Ctrl+Z 全部恢复

[界面文件](examples/windows-rename.html)。这是给 Electron 这类客户端用的界面，还没有打包成安装程序，也不会改动真实文件。

检查你自己的 Electron 客户端，先带上 `--remote-debugging-port=9222` 启动它，再说：

> 用 uiux-toc 检查 Windows 客户端，cdp_url 是 `http://127.0.0.1:9222`

WPF、WinUI、SwiftUI 这类原生客户端，把截图发给 AI：

> 用 uiux-tob 的 Windows 客户端清单走查这张截图

### 手机网页：助眠应用付费页

可以这样说：

> 用 uiux-toc 做一个手机网页的会员付费页。免费版 30 分钟后会停，会员能响到早上闹钟

<p>
  <img src="docs/toc-light.png" width="260" alt="助眠应用付费页，浅色">
  <img src="docs/toc-dark.png" width="260" alt="助眠应用付费页，深色">
</p>

- 竖条按真实时长画，灰色是免费的 30 分钟，其余是会员能听的时间
- 付款按钮上方写明扣多少钱、哪天续费、在哪里取消

[网页](examples/toc-paywall.html)

## 安装

需要 [Node.js](https://nodejs.org) 20 以上、Git，以及 Edge 或 Chrome。

两个服务可以只装一个。

Windows：

```powershell
claude mcp add uiux-toc --scope user "--" cmd /c npx -y -p github:LoveMuZiLi/uiux-mcp uiux-toc
claude mcp add uiux-tob --scope user "--" cmd /c npx -y -p github:LoveMuZiLi/uiux-mcp uiux-tob
```

macOS / Linux：

```sh
claude mcp add uiux-toc --scope user -- npx -y -p github:LoveMuZiLi/uiux-mcp uiux-toc
claude mcp add uiux-tob --scope user -- npx -y -p github:LoveMuZiLi/uiux-mcp uiux-tob
```

运行 `claude mcp list`，看到 Connected 就装好了。重开会话后生效。

[其他客户端、本地安装和常见问题](docs/guide.md#其他安装方式)

## 更多用法

说出服务名和要做的事就行。

> 用 uiux-tob 给“库存盘点”写 UE 功能规格，PC 网页，不清楚的业务规则先问我

> 用 uiux-tob 检查 `http://localhost:3000/orders`，按 PC 网页走查，把问题排序

设计一整套界面，在 Claude Code 里输入：

```text
/mcp__uiux-toc__design_product
/mcp__uiux-tob__design_product
```

它会问你三件只有你的产品才有的事。请写具体，比如“司机凌晨四点出车，要戴着手套点屏幕”。写“简单高效”，做出来就会和别家一样。

## 检查结果

下面是检查一个[故意做错的页面](test/bad.html)得到的结果，节选前三条：

```text
1. [严重 / UX] 可点击区域小于 24×24px（2 处）
   - 修改：用内边距扩大点击区域
   - 例如：button#dot 16×16；a「空链接」 42×19
2. [严重 / UI] 换屏幕宽度后出现横向滚动（2 处）
   - 修改：检查固定宽度、长文本和不换行的内容
   - 例如：320px 宽时超出 1696px；430px 宽时超出 1586px
3. [严重 / UI] 文字对比度不足（1 处）
   - 修改：加深文字或调整背景，直到达到标注的比例
   - 例如：p.pale「这段文字太浅」 1.92:1，需要 4.5:1
```

除了这些能测量的问题，它还会找紫蓝渐变、等分图标卡片、“一站式赋能”这类一看就是 AI 做的痕迹。

## 支持哪些平台

| 平台 | 设计规范和走查 | 自动检测 |
|---|---|---|
| PC 网站、PC 网页应用 | 支持 | 支持 |
| 手机网页 | 支持 | 支持，用浏览器模拟手机 |
| Windows 客户端 | 支持 | Electron、WebView2 等网页内核 |
| macOS 客户端 | 支持 | Electron 等 Chromium 内核 |

## 目前做不到的

- 不能自动检测需要登录的页面
- 不能代替真实用户测试，质量评分也是 AI 自己打的
- 只在 Windows 上测试过，macOS 和 Linux 有问题请提 [Issue](https://github.com/LoveMuZiLi/uiux-mcp/issues)

检测时的截图会发给你使用的 AI，页面里有敏感数据请先处理。

## 更多

- [使用手册](docs/guide.md)：全部工具、平台参数、内置流程和常见问题
- [参与开发](CONTRIBUTING.md)

## 许可证

[AGPL-3.0](LICENSE)。可以商用。分发修改版，或把修改版做成在线服务时，要公开源代码。用它设计你自己的产品不受影响。
