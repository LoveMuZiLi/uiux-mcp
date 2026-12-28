# uiux-mcp

[简体中文](README.md) | **English**

MCP servers that help AI coding assistants design and check the interface and interaction of desktop web pages, desktop apps and mobile web pages.

There are two: `uiux-toc` for consumer products and `uiux-tob` for business products.

With them installed, the AI works in this order:

1. Write a functional spec: flow, fields, states, errors, permissions and acceptance criteria (`ue_spec`, `check_ue_spec`)
2. Choose colors, type and component behavior that fit your product (`design_direction`, `interaction_spec`)
3. Build the screen
4. Open it and measure what is hard to read, hard to tap or off the screen, then look for signs of AI templates (`audit_page`, `check_ai_look`)
5. Click and type like a user, and check that every step responds (`test_flow`)
6. Score it against the acceptance criteria, and go back if it fails (`quality_gate`)

The guidance and reports are written in Chinese. You can prompt in English and ask your assistant to translate.

## Examples

An AI made these screens and revised them over several rounds. They are in Chinese, and all companies, people and data are fictional. The quoted text shows how you might ask. Results will differ each time.

### Desktop web: refund approvals

> Use uiux-tob to build a refund approval page for desktop web. Managers go through refunds one by one all day and should not need the mouse

![Refund approval console: pending list on the left, amount details and approval buttons on the right](docs/tob-light.png)

- Press A to approve or R to reject, and the next refund opens by itself
- The right side shows how the amount was calculated and how often this customer asked for refunds
- Mistakes can be undone for 8 seconds, and rejecting without a reason shows an error

[Page](examples/tob-refunds.html) · [Functional spec](examples/tob-refunds.ue.md)

### Desktop app: batch photo renaming

> Use uiux-toc to build a Windows app that renames photos in bulk. They come from cameras, phones and WeChat. Number them by the time they were taken, and let people undo mistakes

![Photo renaming app: naming options on the left, old and new file names side by side on the right](docs/windows-light.png)

- Every new name is shown before anything changes, and name clashes are marked and skipped
- Characters Windows does not allow, such as `?`, are pointed out right away
- Ctrl+Z restores all the old names

[Screen file](examples/windows-rename.html). This is a screen for Electron-style apps. It is not packaged as an installer and does not touch real files.

To check your own Electron app, start it with `--remote-debugging-port=9222`, then ask:

> Use uiux-toc to check the Windows app, cdp_url is `http://127.0.0.1:9222`

For native apps such as WPF, WinUI or SwiftUI, send the AI a screenshot:

> Review this screenshot with the uiux-tob Windows checklist

### Mobile web: sleep app paywall

> Use uiux-toc to build a membership page for mobile web. The free version stops after 30 minutes, and members can listen until the morning alarm

<p>
  <img src="docs/toc-light.png" width="260" alt="Sleep app paywall, light">
  <img src="docs/toc-dark.png" width="260" alt="Sleep app paywall, dark">
</p>

- The bars are drawn to real time: gray is the free 30 minutes, and the rest is what members can hear
- The price, renewal date and how to cancel are right above the pay button

[Page](examples/toc-paywall.html)

## Install

You need [Node.js](https://nodejs.org) 20 or later, Git, and Edge or Chrome.

You can install just one of the two.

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

## More ways to use it

Name the server and say what you want.

> Use uiux-tob to write a UX functional spec for stocktaking on desktop web, and ask me about any unclear business rules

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

## Platforms

| Platform | Rules and review | Automatic checks |
|---|---|---|
| Desktop websites and web apps | Yes | Yes |
| Mobile web | Yes | Yes, using a browser that emulates a phone |
| Windows apps | Yes | Web-based apps such as Electron and WebView2 |
| macOS apps | Yes | Chromium-based apps such as Electron |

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
