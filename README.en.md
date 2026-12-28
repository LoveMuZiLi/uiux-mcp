# uiux-mcp

[简体中文](README.md) | **English**

MCP servers that help AI coding assistants get the interface and the interaction right.

The AI first writes down how a feature works, then builds the screen, then opens it in a browser to measure it, click through it and look at screenshots. If something is wrong, it keeps fixing.

![Refund approval console: pending list on the left, amount details and approval buttons on the right](docs/tob-light.png)

An AI made this refund approval console with it. It can be used entirely from the keyboard. The [page source](examples/tob-refunds.html) and [functional spec](examples/tob-refunds.ue.md) (in Chinese) are in this repo. The data is fictional.

The guidance and reports are written in Chinese. You can prompt in English and ask your assistant to translate.

## Install

You need [Node.js](https://nodejs.org) 20 or later, Git, and Edge or Chrome.

Use `uiux-toc` for consumer products, `uiux-tob` for business products, or both.

macOS / Linux:

```sh
claude mcp add uiux-toc --scope user -- npx -y -p github:LoveMuZiLi/uiux-mcp uiux-toc
claude mcp add uiux-tob --scope user -- npx -y -p github:LoveMuZiLi/uiux-mcp uiux-tob
```

Windows:

```powershell
claude mcp add uiux-toc --scope user "--" cmd /c npx -y -p github:LoveMuZiLi/uiux-mcp uiux-toc
claude mcp add uiux-tob --scope user "--" cmd /c npx -y -p github:LoveMuZiLi/uiux-mcp uiux-tob
```

Run `claude mcp list` and look for Connected, then restart your session.

If the first connection times out while downloading, connect again. To update, restart your session.

For other MCP clients, run `npx -y -p github:LoveMuZiLi/uiux-mcp uiux-toc` (or `uiux-tob`) as a stdio server. So far it has only been tried in Claude Code.

## Use

Name the server and say what you want.

Write a functional spec:

> Use uiux-tob to write a UX functional spec for stocktaking on desktop web, and ask me about any unclear business rules

Design a page:

> Use uiux-toc to design a membership paywall for mobile web, following the full workflow

Check a page:

> Use uiux-tob to check `http://localhost:3000/orders` as a desktop web app, and rank the issues

To design a whole product, run one of these in Claude Code:

```text
/mcp__uiux-toc__design_product
/mcp__uiux-tob__design_product
```

It asks for three things that are true only of your product. Be specific, such as "drivers leave at 4 a.m. and tap the screen with gloves on". If you write "simple and efficient", the result will look like everyone else's.

## What it checks

- Contrast, text size, tap targets, labels, keyboard focus, and overflow at several screen widths
- Response time, layout shift, focus and errors while clicking through a flow
- Signs of AI-made design, such as purple gradients, rows of equal icon cards and buzzwords
- Missing states, missing error handling and vague wording in functional specs

<p>
  <img src="docs/toc-light.png" width="260" alt="Sleep app paywall, light">
  <img src="docs/toc-dark.png" width="260" alt="Sleep app paywall, dark">
</p>

Another example: a [sleep app paywall](examples/toc-paywall.html). The bars are drawn to real time. Gray is the free 30 minutes, and the rest is what members can hear.

## Platforms

Desktop websites, desktop web apps, mobile web, Windows apps and macOS apps.

Web pages can be checked automatically. Among apps, only web-based ones such as Electron can. For native apps, give the AI screenshots to review.

## Limits

- Pages that need a login cannot be checked automatically
- It does not replace testing with real users, and the quality scores are the AI grading itself
- It has only been tested on Windows. If something breaks on macOS or Linux, please open an [issue](https://github.com/LoveMuZiLi/uiux-mcp/issues)

Screenshots taken during checks are sent to the AI you use, so remove sensitive data first.

## More

- [User guide](docs/guide.md) (in Chinese): all tools, platform options, built-in flows and troubleshooting
- [Contributing](CONTRIBUTING.md) (in Chinese)

## License

[AGPL-3.0](LICENSE). Commercial use is allowed. If you distribute a modified version or run one as an online service, you must publish its source. Designing your own product with it is not affected.
