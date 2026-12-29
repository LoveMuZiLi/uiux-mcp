# uiux-mcp

[简体中文](README.md) | **English**

MCP servers that help AI coding assistants design and check the interface and interaction of desktop web pages, desktop apps and mobile web pages. They work with Claude Code, Cursor, Codex and other tools that support MCP.

There are two: `uiux-toc` for consumer products and `uiux-tob` for business products.

Both include the working methods of two experts (in Chinese), which the AI follows throughout:

- **[UX expert](skills/ux-expert/SKILL.md)**: what people need to decide, whether the evidence is on screen, where the flow gets stuck, and how to make the hardest step easy
- **[UI designer](skills/ui-designer/SKILL.md)**: layout, hierarchy and detail based on real content and comparable products, without the usual AI look

The order of work:

1. List the key decisions and the evidence behind them (`expert_method`), then write a functional spec: flow, fields, states, errors, permissions and acceptance criteria (`ue_spec`, `check_ue_spec`)
2. Decide what the screen is about, compare 3 layouts, then choose colors and type (`design_direction`)
3. Count the steps, remove what is not needed, and decide what to remember for people and which action they will remember (`interaction_design`). Get everyday components such as buttons, switches, tabs and dialogs with their styles, motion and code (`interaction_spec`). For consumer products, also pick one special motion effect (`motion_effects`). Then build the screen
4. Open it and measure what is hard to read, hard to tap or off the screen, then look for signs of AI templates and for screens that feel bare (`audit_page`, `check_ai_look`, `check_design_presence`). For business screens, also check that people can work through a list without stopping and that the most prominent button does not contradict the evidence (`check_workbench`)
5. Click, drag and type like a user. Check that every step responds, how many actions it took, and what is still there after a reload (`test_flow`)
6. Have both experts review it, then score it against the acceptance criteria, and go back if it fails (`expert_review`, `quality_gate`)

Each server has 19 tools. The design rules draw on public material from Linear, Microsoft, Apple, Google, Ant Design and others ([sources](docs/design-sources.md), in Chinese).

The guidance and reports are written in Chinese. You can prompt in English and ask your assistant to translate.

## Examples

Nine examples in three groups: a showcase site, consumer products and business products. Each is plain HTML and JS with no libraries.

An AI made them using this project's design directions, automatic checks and click-through tests, and revised them over several rounds. Not every one went through the full expert review. They are in Chinese. Companies, people and data are fictional. All photos are CC0 or public domain and free to use ([sources](examples/img/CREDITS.md)). The quoted text shows how you might ask. Results will differ each time.

The links open source code. Download the repository and open the files in a browser to try them.

### Showcase site

#### When to go: a place to see each month

> Use uiux-toc to build a desktop website about where in the world to go in each of the twelve months. People should want to go as soon as it opens

![A full-screen sunrise photo of Moraine Lake, with the place name at the bottom left and a January to December bar along the bottom](docs/scenery.webp)

![Sliding along the month bar changes the picture with your hand. Further down, a photo on the wall grows to full screen and shrinks back](docs/scenery-use.webp)

**UX**: It opens on the current month, so there is nothing to choose first. It also says what time of day to go and what could make the trip a waste.

**UI**: The photo fills the screen and text stays in the bottom left corner. The twelve photos come from twelve places, and the whole picture changes with the month.

**Interaction**: Hold the month bar and slide, like flipping a calendar. Click a photo on the wall and it grows from its place to full screen. Going back shrinks it into place. On phones, swipe.

[Page](examples/toc-scenery.html), which also works on phones.

### Consumer products

#### Renaming travel photos, Windows app

> Use uiux-toc to build a Windows app that renames photos from a trip around the world in bulk. They come from cameras, phones and WeChat. Number them by place and time taken, and let people undo mistakes

![Photo renaming app: seven places and photos that need attention on the left, a wall of photos filling the window, each with its new file name](docs/photos.webp)

**UX**: Cameras often stay on home time while travelling, which puts photos on the wrong day, so times are converted to local time and the camera's original date is shown. Photos from WeChat have no capture time and are flagged. Ctrl+Z goes back one step at a time. Photos filed under the wrong place can be dragged to the right one, and the numbers update.

**UI**: Photos fill the window, with each new name written on its photo. The settings fit in two rows at the top instead of a whole panel.

[Screen file](examples/windows-rename.html). This is a screen for Electron-style apps. It is not packaged as an installer and does not touch real files.

#### Reading notes, Mac app

> Use uiux-toc to build a Mac app for collecting sentences I underline in books, with my own thoughts beside them, so I can find them later by what I thought

![Reading notes app: a list of excerpts in the middle, and on the right a classical Chinese passage with underlining and the reader's own thoughts in red below](docs/notes.webp)

**UX**: Months later, a sentence alone does not tell you why you marked it, so the surrounding text, page number and your thoughts are kept. Search covers both the book's words and yours. Paste a passage with ⌘V and the title and page are filled in, so only your thought is left to write.

**UI**: The book is set in a serif face and your words are red, like notes in a margin. Only your words have color. That is deliberate, and the automatic check does point out the lack of color.

[Screen file](examples/mac-notes.html)

#### Ordering coffee, mobile web

> Use uiux-toc to build a mobile web page where regulars of a corner coffee shop order for pickup. Most are on the way to work with one hand free

<p>
  <img src="docs/coffee-menu.webp" width="250" alt="Home page: “The usual?” on yellow with a button to reorder an iced americano, and the menu below">
  <img src="docs/coffee-pick.webp" width="250" alt="Choosing size, milk and sugar for an iced latte, with extra costs on the options and the total on the button">
  <img src="docs/coffee-check.webp" width="250" alt="Checking each drink, the quantity and the total before paying, with the amount and pickup time on the button">
</p>

**UX**: Regulars mostly order the same drink, so the first button is "one more". Extra costs are written on the options. Your last size, milk and sugar are remembered, and the bag survives a reload. If payment fails, the order is still there to pay again.

**UI**: Large blocks of yellow and an oversized cup make the shop easy to remember. The main button is within reach of the thumb.

[Page](examples/toc-coffee.html). The example has no real payment.

#### Sleep app paywall, mobile web

> Use uiux-toc to build a membership page for mobile web. The free version stops after 30 minutes, and members can listen until the morning alarm. People mostly see it lying in bed

<p>
  <img src="docs/sleep-paywall.webp" width="250" alt="Paywall: over a photo of northern lights in Iceland it says the sound stops at 23:30, with four places to choose from, two plans and a pay button">
  <img src="docs/sleep-paid.webp" width="250" alt="Payment success: a photo of Lake Kawaguchi, playing until 6:40, with the amount paid and renewal date">
</p>

**UX**: A white page is harsh at bedtime, so it is always dark. The price, renewal date and how to cancel are right above the pay button.

**UI**: The place being played fills the screen, and tapping another place spreads the new picture out from your finger. The main color comes from the northern lights.

[Page](examples/toc-paywall.html). The example has no real audio or payment.

#### Motion samples, desktop web

> Use uiux-toc to build a page of motion samples, with bold and gentle effects kept apart. I want to try each one by hand and in slow motion

![Motion samples: a photo grows from its place, a new picture spreads from the pointer, a card is thrown away, tiles flip to a new scene, an item settles into a list, water rises in a glass](docs/motion-use.webp)

**UX**: Names alone do not help you choose, so each effect comes with something people would really use it for. You can slow it down or see what is left when motion is turned off.

**UI**: Six bold effects: grow in place, spread from the finger, tilt, throw, flipping tiles and rolling numbers. Use one per page at most. Six gentle ones for everyday use: breathe, dissolve, settle, draw, pour and unfold.

[Page](examples/toc-motion.html) · [Code](examples/motion.js). Each function can be copied on its own, and `motion_effects` returns this same code.

#### Component samples, desktop web

> Use uiux-toc to build every everyday component with complete styles and motion, switchable in character, and put a real booking page at the top made from them

![Component samples: pick a date and add a person and the total changes, the button turns into progress and then a check mark, a pressed button turns square while its neighbours give way, a menu grows from its button, code digits drop in, a date range fills](docs/components-use.webp)

**UX**: A component is more than its looks. All 43 say when to use them, how they work from the keyboard and what happens when something goes wrong.

**UI**: Shape does the talking. Buttons are round, turn square when pressed, and their neighbours give way; a selected item changes shape and then fills with solid color. No inner shadows, gloss or gray outlines. One set of durations and corners drives them all, in a gentle or a bold character.

[Page](examples/toc-components.html) · [Styles](examples/components.css) · [Code](examples/components.js) · [Rules](examples/components-list.js) (in Chinese). No libraries needed, and `interaction_spec` returns this same code.

### Business products

#### Ordering stock, desktop web

> Use uiux-tob to build a stock ordering screen for a shop, desktop web. Every evening the manager checks more than twenty items, wants to edit them directly as in Excel, and submit them all at once

![Stock ordering: type to change a quantity, fill a whole column, filter by a condition, tick some rows and submit them together, and the one that fails stays behind](docs/order-use.webp)

**UX**: The system checks everything first, puts items that are over- or under-ordered at the top and suggests a number. Arrow keys move, typing edits, Enter saves. You can paste from Excel and undo, so nothing asks "Are you sure?".

**UI**: Controls are 32px high and about 20 rows fit on a screen. Days of stock is drawn as a bar, with the part that will be thrown away in red. Changes are immediate; only popups and "saved" move.

[Page](examples/tob-components.html) · [Styles](examples/components-work.css) · [Code](examples/components-work.js) (in Chinese). "组件" at the bottom left lets you try each component, and `interaction_spec` returns this same code.

#### Refund approvals, desktop web

> Use uiux-tob to build a refund approval page for desktop web. Managers go through refunds one by one all day and should not need the mouse

![Refund approvals: a queue with check results on each row, packing and unboxing photos in the middle with a strip showing the problem happened at the warehouse, and two failed checks on the right, where the most prominent button asks the customer for more](docs/refunds.webp)

**UX**: Managers are deciding whether a refund is justified, so the system checks first and writes a suggestion with a reason. When evidence is missing, the most prominent button is "ask the customer", not "approve". Refunds that pass every check can be approved together: they are listed first, and one undo brings them all back.

**UI**: The evidence gets the most space and changes with the reason: photos, a two-column comparison or a temperature curve. A strip below shows who had the goods for how long, and where it went wrong.

**Interaction**: Point at a check and its evidence lights up. A approves, S asks for more, R rejects, and the next one comes up by itself.

[Page](examples/tob-refunds.html) · [Functional spec](examples/tob-refunds.ue.md)

#### Yesterday's stores, desktop web

> Use uiux-tob to build a performance page for a coffee chain, desktop web. An area manager runs 12 stores and wants to know each morning which one is off, why, and whether to contact the store manager

![Store performance: one row per store and one cell per hour, coral where sales were below usual. Dragging across four cells shows how much was lost, next to a chart, clues and a message to the store manager](docs/stores-use.webp)

**UX**: The manager needs to know which stores need attention, so the title says three sold clearly less. "Usual" is the average of the last four Sundays, so a Sunday is never compared with a Saturday. Clues from equipment, delivery and refunds sit together, with a message to the store manager right below.

**UI**: Twelve stores and fifteen hours fit in one picture. Coral is less than usual, blue is more, and normal hours nearly fade out. Pine green is kept for the selected store and the button to press. A broken grinder or a late opening shows at a glance.

**Interaction**: Drag across the hours to see the difference for that stretch. Click a clue to mark its time on the chart.

[Page](examples/tob-stores.html)

#### Delivery scheduling, desktop web

> Use uiux-tob to build a delivery scheduling page for desktop web. Dispatchers watch it all day, fit late orders into 8 trucks and deal with delays

![Delivery scheduling: an order is carried across the trucks, showing the departure time and extra distance live and turning red where there is no freezer. It is dropped, then the rest are scheduled in one click](docs/dispatch-use.webp)

**UX**: Dispatchers look for gaps, so each truck's free time is written out and finished stops shrink to "2 delivered". Delays sit at the very top and open into an action: text the customers.

**UI**: It reads like an open calendar. Stops to deliver are pale blue, places that fit are green, and only late stops are solid red, so they are seen first. It follows the system's light or dark mode.

**Interaction**: Carry an order across the trucks and the departure time and detour change as you go. Trucks that cannot take it say why. You can also click, press the truck number, or schedule everything at once. All of it can be undone.

[Page](examples/tob-dispatch.html)

## Install

You need [Node.js](https://nodejs.org) 20 or later, Git, and Edge or Chrome.

**1. Install it on your computer.** This takes about a minute:

```sh
npm install -g github:LoveMuZiLi/uiux-mcp
```

**2. Add it to your tool.** The commands are the same on Windows, macOS and Linux. You can add just one of the two.

Claude Code:

```sh
claude mcp add --scope user uiux-toc uiux-toc
claude mcp add --scope user uiux-tob uiux-tob
```

Codex:

```sh
codex mcp add uiux-toc uiux-toc
codex mcp add uiux-tob uiux-tob
```

Cursor: open or create `~/.cursor/mcp.json` and add this. If the file already lists other servers, add only the two middle lines.

```json
{
  "mcpServers": {
    "uiux-toc": { "command": "uiux-toc" },
    "uiux-tob": { "command": "uiux-tob" }
  }
}
```

Windsurf, Antigravity, Gemini CLI, Kiro, Cline, Qwen Code and Trae use the same block in a different file. VS Code Copilot and OpenCode differ slightly. See [setup for each tool](docs/guide.md#各个工具怎么装) (in Chinese, but the paths and snippets are easy to follow).

Restart the tool and look for `uiux-toc` and `uiux-tob`. Claude Code, Codex and Cursor have been connected on Windows. The others follow their documentation and have not been tried yet.

To update, run the `npm install` command again and restart your tool. If the download keeps failing, clone the repository, then run `npm install` and `npm install -g .` inside it, and keep the folder.

## More ways to use it

Name the server and say what you want.

> Use uiux-tob to write a UX functional spec for stocktaking on desktop web, and ask me about any unclear business rules

> Use uiux-tob to check `http://localhost:3000/orders` as a desktop web app, and rank the issues

> Use uiux-toc to add some gentle motion to this page

To check an Electron app, start it with `--remote-debugging-port=9222`, then ask:

> Use uiux-toc to check the Windows app, cdp_url is `http://127.0.0.1:9222`

For native apps such as WPF, WinUI or SwiftUI, send the AI a screenshot:

> Review this screenshot with the uiux-tob Windows checklist

To design a whole product:

> Use uiux-toc to design all the screens for my product, for mobile web and desktop web

In Claude Code you can also type `/mcp__uiux-toc__design_product`.

It asks for three things that are true only of your product. Be specific, such as "drivers leave at 4 a.m. and tap the screen with gloves on". If you write "simple and efficient", the result will look like everyone else's.

## What it checks

- Contrast, text size, tap targets, labels, keyboard focus, and overflow at several screen widths
- Response time, layout shift, focus, errors and number of actions while clicking and dragging through a flow
- Signs of AI-made design, such as purple gradients, rows of equal icon cards and buzzwords
- Screens that feel bare: no clear subject, flat type sizes or large empty areas
- Business screens where "approve" stands out although checks failed, the main button is off a small screen, or the list ignores arrow keys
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

[AGPL-3.0](LICENSE). Commercial use is allowed. The example photos are CC0 or public domain. If you distribute a modified version or run one as an online service, you must publish its source. Designing your own product with it is not affected.
