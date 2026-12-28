# uiux-mcp

**简体中文** | [English](README.en.md)

一套给 AI 编程助手用的 MCP，帮它把界面和交互做好。

AI 会先写清楚功能怎么运作，再写界面，然后打开浏览器测量、点击、看截图，有问题就接着改。

![退款审批台：左侧是待处理列表，右侧是金额明细和审批按钮](docs/tob-light.png)

这是 AI 用它做的退款审批台，可以全程用键盘操作。[网页源码](examples/tob-refunds.html)和 [UE 功能规格](examples/tob-refunds.ue.md)都在仓库里，数据是虚构的。

## 安装

需要 [Node.js](https://nodejs.org) 20 以上、Git，以及 Edge 或 Chrome。

个人用户产品装 `uiux-toc`，企业产品装 `uiux-tob`，也可以都装。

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

## 使用

在对话里说出服务名和你要做的事。

写功能规格：

> 用 uiux-tob 给“库存盘点”写 UE 功能规格，PC 网页，不清楚的业务规则先问我

设计页面：

> 用 uiux-toc 设计手机网页的会员付费页，走完整流程

检查页面：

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

<p>
  <img src="docs/toc-light.png" width="260" alt="助眠应用付费页，浅色">
  <img src="docs/toc-dark.png" width="260" alt="助眠应用付费页，深色">
</p>

另一个例子：[助眠应用的付费页](examples/toc-paywall.html)。竖条按真实时长画，灰色是免费的 30 分钟，其余是会员能听的时间。

## 支持哪些平台

PC 网站、PC 网页应用、手机网页、Windows 客户端和 macOS 客户端。

网页可以自动检测。客户端只有 Electron 这类网页内核的能自动检测，原生客户端要发截图给 AI 走查。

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
