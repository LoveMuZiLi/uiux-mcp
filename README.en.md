# uiux-mcp

[简体中文](README.md) | **English**

Helps AI coding assistants think through the interaction before building a screen, then open the real page and check it afterwards.

Many design MCP servers focus on how a screen looks. uiux-mcp covers **UI and UX** together, and splits into two servers because consumer and business users need different things:

| | `uiux-toc` | `uiux-tob` |
|---|---|---|
| **For** | Consumer products | Business products |
| **Users** | Choose to come, can leave at any time | Use it for work, every day |
| **Focus** | Fast value, little typing, honest pricing, easy exit | Roles, efficiency, error prevention, traceability |
| **Built-in flows** | Onboarding, sign-in, search, checkout, paywall, permissions, settings and account deletion, feed | Workspace setup, SSO, dashboard, data table, batch actions, complex forms, approvals, roles, data import, audit log |

> **Language:** the guidance and reports these servers return are written in Chinese. Your assistant can translate them, and you can prompt it in English.

## Quick start

You need [Node.js](https://nodejs.org) 20 or later, Git, and Edge or Chrome. You can install just one of the two servers.

**Claude Code (macOS / Linux)**

```sh
claude mcp add uiux-toc --scope user -- npx -y -p github:LoveMuZiLi/uiux-mcp uiux-toc
claude mcp add uiux-tob --scope user -- npx -y -p github:LoveMuZiLi/uiux-mcp uiux-tob
```

**Claude Code (Windows)**

```sh
claude mcp add uiux-toc --scope user -- cmd /c npx -y -p github:LoveMuZiLi/uiux-mcp uiux-toc
claude mcp add uiux-tob --scope user -- cmd /c npx -y -p github:LoveMuZiLi/uiux-mcp uiux-tob
```

<details>
<summary><b>Other MCP clients (JSON config)</b></summary>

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

On Windows, set `command` to `"cmd"` and put `"/c", "npx"` at the start of `args`.

</details>

<details>
<summary><b>Run from a local copy</b></summary>

```sh
git clone https://github.com/LoveMuZiLi/uiux-mcp.git
cd uiux-mcp
npm install
```

Then point your client at `node /your/path/uiux-mcp/bin/toc.js` or `bin/tob.js`.

</details>

The first start is slower because it downloads dependencies. Restart your session, then ask in plain language:

> Use uiux-toc to design a membership paywall for mobile web

> Use uiux-tob to check http://localhost:3000/orders as a desktop web app, and rank the issues

## Tools

Both servers have the same tools with different content.

| Stage | Tool | What it does |
|---|---|---|
| **Before** | `design_brief` | Principles, flow, required states and acceptance criteria |
| | `platform_rules` | UI and interaction rules for one platform |
| | `flow_pattern` | Steps, must-haves and common mistakes for one flow |
| **Checking** | `audit_page` | Measures the page in a real browser and returns issues with a screenshot |
| | `review_checklist` | A walkthrough checklist for what cannot be measured |
| | `check_contrast` | Contrast ratio of two colors |
| **After** | `prioritize_issues` | Ranks issues by severity and reach, and says whether to ship |

`audit_page` checks contrast, text size, line length, horizontal overflow, target size, input labels, button names, image alt text, keyboard focus and mobile zoom. The ToB server also checks table headers and number alignment. It never clicks page content or submits forms.

## Platforms

| Platform | Value | Rules and checklist | Automated audit |
|---|---|:---:|---|
| Desktop websites | `pc-site` | ✅ | ✅ |
| Desktop web apps | `pc-web` | ✅ | ✅ |
| Mobile web | `mobile-web` | ✅ | ✅ Browser emulation, not a real device |
| Windows apps | `windows` | ✅ | Web-based only (Electron, WebView2) |
| macOS apps | `macos` | ✅ | Chromium-based only (such as Electron) |

For native apps (WinUI, WPF, SwiftUI, AppKit), give your assistant screenshots and use `review_checklist`.

<details>
<summary><b>Auditing an Electron app</b></summary>

Start the app with a debugging port:

```sh
your-app --remote-debugging-port=9222
```

Then ask: "Use uiux-tob to check the Windows app, cdp_url is http://127.0.0.1:9222".

While the port is open, other programs on your computer can control the app, so close it when you are done. The tool only connects to local addresses.

</details>

## Good to know

- **It does not replace testing with real users.** The audit only finds what can be measured.
- **Pages behind a login are not supported yet.** Each audit uses a fresh browser with no session.
- **One page state at a time.** Check dialogs and error states separately.
- **Contrast is skipped on complex backgrounds** such as images, gradients and transparency. The report says how many were skipped.
- **Screenshots are sent to the AI you connect.** Keep this in mind for pages with sensitive data.
- **Only tested on Windows so far.** Please open an issue if something breaks on macOS or Linux.

The rules summarize platform conventions and WCAG. They are not official documentation, so check the source for important decisions.

## Contributing

[Issues](https://github.com/LoveMuZiLi/uiux-mcp/issues) and pull requests are welcome, especially false positives, missed problems and inaccurate rules.

| To change | Edit |
|---|---|
| Platform rules and screen states | `src/platforms.js` |
| ToC / ToB principles and flows | `src/toc.js`, `src/tob.js` |
| Audit checks | `src/audit.js` |
| Tool inputs and output | `src/server.js` |

Run `npm test` before submitting (requires Edge). For a new check, add an example that triggers it to `test/bad.html` and make sure `test/good.html` stays clean.

## License

[AGPL-3.0](LICENSE) © 2026 LoveMuZiLi

You may use, modify and sell it. If you distribute a modified version, or offer one to others over a network, you must publish its source under the same license. Using it to design and check your own product does not require you to open-source that product. This is only a summary; the license text is what applies.
