/* 企业工具才用的组件：表格、筛选、批量操作。配合 components-work.css，先引入 motion.js 和 components.js。
   标准是手不离开键盘也能做完：方向键走，直接打字就改，粘贴一整列，做错了 Ctrl+Z。 */

// 表格。columns 是 [{ key, name, width, num, edit, show(值, 行), check(值, 行), options }]，check 返回为什么不行。
// save(行, key) 返回 Promise，失败时抛错；pick(选中的行) 和 open(当前行) 在变化时调用
function table(root, { columns, rows, save = async () => {}, pick = () => {}, open = () => {}, idle = "" }) {
  const box = root.querySelector("table"), head = box.createTHead(), body = box.createTBody(), foot = root.querySelector("output"), why = make("div", { className: "why", hidden: true }), chosen = new Set(), past = [], bad = new Map();
  let view = [...rows], keep = () => true, sort = null, at = null, from = null, last = null, input = null, seen = null; root.append(why); why.setAttribute("role", "alert"); box.setAttribute("role", "grid"); box.setAttribute("aria-multiselectable", "true"); box.setAttribute("aria-rowcount", rows.length + 1);
  const at_ = (r, c) => body.rows[r]?.cells[c + 1], spot = (td) => ({ r: td.parentNode.sectionRowIndex, c: td.cellIndex - 1 }), value = (row, col) => bad.get(row)?.[col.key]?.value ?? row[col.key];
  const tick = (label) => { const i = make("input", { type: "checkbox", tabIndex: -1 }); i.setAttribute("aria-label", label); return make("label", { className: "ui-check" }, i); };

  const all = tick("全选"); head.append(make("tr", {}, make("th", { className: "pick" }, all), ...columns.map((col) => {
    const arrow = icon("down"), by = make("button", { type: "button", onclick: () => order(col) }, col.name, arrow), size = make("i"), th = make("th", { scope: "col", className: col.num ? "num" : "" }, by, size); if (col.width) th.style.width = `${col.width}px`;
    size.onpointerdown = (e) => { e.preventDefault(); const x = e.clientX, w = th.offsetWidth; size.setPointerCapture(e.pointerId); size.classList.add("on"); size.onpointermove = (m) => { th.style.width = `${Math.max(56, w + m.clientX - x)}px`; }; size.onpointerup = () => { size.onpointermove = null; size.classList.remove("on"); }; };
    size.ondblclick = () => { const i = th.cellIndex, pen = document.createElement("canvas").getContext("2d"); pen.font = getComputedStyle(body).font; th.style.width = `${Math.ceil(Math.max(...[...body.rows].map((r) => pen.measureText(r.cells[i].textContent).width), pen.measureText(col.name).width + 14)) + 28}px`; }; return th;
  }))); all.firstChild.onchange = (e) => { view.forEach((r) => e.target.checked ? chosen.add(r) : chosen.delete(r)); marks(); };

  // 只改变了的格子，不重画整张表
  function fill(td, row, col) { const v = value(row, col), w = bad.get(row)?.[col.key]; td.replaceChildren(w ? `${v}` : col.show ? col.show(v, row) : `${v ?? ""}`); td.classList.toggle("wrong", !!w); w ? td.setAttribute("aria-invalid", "true") : td.removeAttribute("aria-invalid"); }
  function draw_() {
    view = rows.filter(keep); if (sort) view.sort((a, b) => { const [x, y] = [a, b].map((r) => sort.col.sort?.(r) ?? r[sort.col.key]); return (typeof x === "number" ? x - y : `${x}`.localeCompare(`${y}`, "zh-CN")) * sort.dir; });
    body.replaceChildren(...view.map((row) => { const tr = make("tr", {}, make("td", { className: "pick" }, tick("选中这一行")), ...columns.map((col) => { const td = make("td", { tabIndex: -1, className: [col.num && "num", col.edit && "can"].filter(Boolean).join(" ") }); td.setAttribute("role", "gridcell"); if (!col.edit) td.setAttribute("aria-readonly", "true"); fill(td, row, col); return td; })); return tr; }));
    root.querySelector(".none")?.remove(); if (!view.length) root.querySelector(".body").append(make("p", { className: "none" }, "没有符合条件的")); const r = view.indexOf(seen); at = from = null; go(Math.max(0, r), 0, { still: true }); marks();
  }
  const refresh = (row) => { const tr = body.rows[view.indexOf(row)]; if (tr) columns.forEach((col, c) => fill(tr.cells[c + 1], row, col)); };
  function order(col) { sort = sort?.col !== col ? { col, dir: col.num ? -1 : 1 } : sort.dir === (col.num ? -1 : 1) ? { col, dir: -sort.dir } : null; [...head.rows[0].cells].slice(1).forEach((th, i) => { sort && columns[i] === sort.col ? th.setAttribute("aria-sort", sort.dir > 0 ? "ascending" : "descending") : th.removeAttribute("aria-sort"); }); draw_(); }

  // 选中的行：复选框，按住 Shift 选一段；筛选或排序以后还在
  function marks() { [...body.rows].forEach((tr, i) => { const on = chosen.has(view[i]); tr.setAttribute("aria-selected", on); tr.cells[0].querySelector("input").checked = on; }); const n = view.filter((r) => chosen.has(r)).length, i = all.firstChild; i.checked = !!n && n === view.length; i.indeterminate = !!n && n < view.length; pick([...chosen]); }
  const toggle = (r, line = false) => { const on = !chosen.has(view[r]); const [a, b] = line && last !== null ? [Math.min(last, r), Math.max(last, r)] : [r, r]; for (let i = a; i <= b; i++) on ? chosen.add(view[i]) : chosen.delete(view[i]); last = r; marks(); };

  // 当前格和选中的一块
  const area = () => !at ? [] : [Math.min(at.r, from.r), Math.max(at.r, from.r), Math.min(at.c, from.c), Math.max(at.c, from.c)], cells = () => { const [a, b, c, d] = area(), list = []; for (let r = a; r <= b; r++) for (let k = c; k <= d; k++) list.push({ row: view[r], col: columns[k], td: at_(r, k) }); return list; };
  function go(r, c, { more = false, still = false } = {}) {
    r = Math.max(0, Math.min(view.length - 1, r)); c = Math.max(0, Math.min(columns.length - 1, c)); body.querySelectorAll(".at, .in").forEach((e) => { e.classList.remove("at", "in"); e.tabIndex = -1; }); const td = at_(r, c); if (!td) return tell(); at = { r, c }; if (!more) from = { r, c }; td.classList.add("at"); td.tabIndex = 0; if (!still) td.focus();
    const list = cells(); if (list.length > 1) list.forEach((x) => x.td.classList.add("in")); if (view[r] !== seen) { seen = view[r]; open(seen); } tell(list);
  }
  function tell(list = []) {
    const nums = list.filter((x) => x.col.num).map((x) => x.row[x.col.key]).filter((v) => typeof v === "number"), n = (v) => v.toLocaleString("zh-CN", { maximumFractionDigits: 1 }), sum = nums.reduce((a, b) => a + b, 0); if (foot) foot.textContent = list.length > 1 ? `选了 ${list.length} 格${nums.length > 1 ? `，合计 ${n(sum)}，平均 ${n(sum / nums.length)}` : ""}` : idle;
    const w = at && bad.get(view[at.r])?.[columns[at.c].key]; why.hidden = !w; if (w) { why.textContent = w.why; const a = at_(at.r, at.c).getBoundingClientRect(), b = root.getBoundingClientRect(); Object.assign(why.style, { top: `${a.bottom - b.top + 4}px`, left: `${Math.max(4, Math.min(a.left - b.left, b.width - why.offsetWidth - 4))}px` }); }
  }

  // 写进去：先显示，再存；没过的留着填的内容；一次粘贴算一步，能一起撤销
  async function put(list, undo = false) {
    list = list.filter((x) => x.col.edit && view.includes(x.row)); if (!list.length) return; if (!undo) past.push(list.map((x) => ({ row: x.row, col: x.col, value: value(x.row, x.col) })));
    const jobs = list.map(async ({ row, col, value: raw }) => {
      const v = col.num ? +`${raw}`.replace(/[,，\s¥元]/g, "") : `${raw}`.trim(), w = col.num && (`${raw}`.trim() === "" || Number.isNaN(v)) ? "这里要填数字" : col.check?.(v, row); const was = bad.get(row) ?? {};
      if (w) { bad.set(row, { ...was, [col.key]: { value: raw, why: w } }); return refresh(row); } delete was[col.key]; if (!Object.keys(was).length) bad.delete(row); if (row[col.key] === v) return refresh(row);
      const old = row[col.key]; row[col.key] = v; refresh(row); const td = () => at_(view.indexOf(row), columns.indexOf(col)), slow = setTimeout(() => td()?.classList.add("saving"), 300);
      try { await save(row, col.key); clearTimeout(slow); const e = td(); if (e) { e.classList.remove("saving", "saved"); void e.offsetWidth; e.classList.add("saved"); setTimeout(() => e.classList.remove("saved"), 1500); } } catch (err) { clearTimeout(slow); row[col.key] = old; bad.set(row, { ...bad.get(row), [col.key]: { value: raw, why: err.message || "没存上，回车再试一次" } }); refresh(row); td()?.classList.remove("saving"); }
    }); tell(cells()); await Promise.all(jobs); tell(cells());
  }
  const back = () => { const step = past.pop(); if (!step) return; put(step, true); const r = view.indexOf(step[0].row); if (r >= 0) go(r, columns.indexOf(step[0].col)); };

  // 改一格：打字直接盖掉，回车或双击接着改。回车存好并往下走，Tab 往右走，Esc 不改了
  function edit(first) {
    const { r, c } = at, row = view[r], col = columns[c], td = at_(r, c); if (!col.edit) return; if (col.options) { why.hidden = true; return pickOne(td, col.options(row), row[col.key], (v) => put([{ row, col, value: v }]), () => at_(at.r, at.c).focus()); }
    let done = false; input = make("input", { value: first ?? `${value(row, col) ?? ""}`, inputMode: col.num ? "decimal" : "text" }); input.setAttribute("aria-label", col.name); td.append(input); input.focus(); if (first == null) input.select();
    const end = (ok, dr = 0, dc = 0) => { if (done) return; done = true; const v = input.value; input.remove(); input = null; if (ok && v !== `${value(row, col) ?? ""}`) put([{ row, col, value: v }]); if (dr || dc || !ok) go(r + dr, c + dc); else if (ok === 1) go(r, c); };
    input.onblur = () => end(true); input.onpointerdown = (e) => e.stopPropagation(); input.onkeydown = (e) => { e.stopPropagation(); if (e.isComposing) return; if (e.key === "Enter") { e.preventDefault(); r === view.length - 1 ? end(1) : end(true, e.shiftKey ? -1 : 1); } if (e.key === "Tab") { e.preventDefault(); end(true, 0, e.shiftKey ? -1 : 1); } if (e.key === "Escape") { e.preventDefault(); end(false); } };
  }

  body.addEventListener("keydown", (e) => {
    if (input || !at || e.isComposing) return; const cmd = e.ctrlKey || e.metaKey, step = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1], Home: [cmd ? -1e6 : 0, -1e6], End: [cmd ? 1e6 : 0, 1e6], PageUp: [-10, 0], PageDown: [10, 0] }[e.key], stop = () => e.preventDefault();
    if (step) { stop(); const far = cmd && e.key.startsWith("Arrow") ? 1e6 : 1; return go(at.r + step[0] * far, at.c + step[1] * far, { more: e.shiftKey }); }
    if (cmd) { const k = e.key.toLowerCase(); if (k === "z") { stop(); back(); } if (k === "a") { stop(); view.forEach((r) => chosen.add(r)); marks(); } if (k === "d") { stop(); const [a, , c, d] = area(), top = columns.slice(c, d + 1).map((col) => view[a][col.key]); put(cells().filter((x) => x.row !== view[a]).map((x) => ({ ...x, value: top[columns.indexOf(x.col) - c] }))); } return; }
    if (e.key === " ") { stop(); toggle(at.r); } else if (e.key === "Enter" || e.key === "F2") { stop(); edit(); } else if (e.key === "Escape") { if (from.r !== at.r || from.c !== at.c) go(at.r, at.c); else if (chosen.size) { chosen.clear(); marks(); } } else if (e.key.length === 1 && !e.altKey && columns[at.c].edit && !columns[at.c].options) { stop(); edit(e.key); }
  });
  body.addEventListener("copy", (e) => { if (input) return; e.preventDefault(); const [a, b, c, d] = area(); e.clipboardData.setData("text/plain", view.slice(a, b + 1).map((r) => columns.slice(c, d + 1).map((col) => r[col.key]).join("\t")).join("\n")); });
  // 从 Excel 复制一列过来，从当前格往下填；只复制了一个值时，填满选中的一块
  body.addEventListener("paste", (e) => { if (input) return; e.preventDefault(); const text = e.clipboardData.getData("text/plain").replace(/\r?\n$/, "").split(/\r?\n/).map((l) => l.split("\t")), [a, , c] = area(), one = text.length === 1 && text[0].length === 1; put(one ? cells().map((x) => ({ ...x, value: text[0][0] })) : text.flatMap((l, i) => l.map((v, k) => ({ row: view[a + i], col: columns[c + k], value: v })).filter((x) => x.row && x.col))); });
  body.addEventListener("pointerdown", (e) => { const td = e.target.closest("td"); if (!td || e.button) return; if (td.classList.contains("pick")) { e.preventDefault(); return toggle(td.parentNode.sectionRowIndex, e.shiftKey); } if (e.target === input) return; e.preventDefault(); input?.blur(); const p = spot(td); go(p.r, p.c, { more: e.shiftKey }); });
  body.addEventListener("click", (e) => { if (e.target.closest(".pick")) e.preventDefault(); }); body.addEventListener("dblclick", (e) => { if (e.target.closest("td.can")) edit(); });
  body.addEventListener("pointerover", (e) => { const td = e.target.closest("td:not(.pick)"); if (e.buttons === 1 && at && td && !input) { const p = spot(td); if (p.r !== at.r || p.c !== at.c) go(p.r, p.c, { more: true }); } });
  root.querySelector(".body").addEventListener("scroll", () => { if (!why.hidden) tell(cells()); }, { passive: true }); draw_();
  return { show: (test) => { keep = test; draw_(); return view.length; }, put: (list) => put(list.map((x) => ({ ...x, col: columns.find((k) => k.key === x.key) }))), refresh, back, clear: () => { chosen.clear(); marks(); }, choose: (list) => { chosen.clear(); list.forEach((r) => chosen.add(r)); marks(); }, focus: () => at && at_(at.r, at.c).focus(), get view() { return view; } };
}

// 在一个格子或按钮旁边选一个值。options 是 ["名称"] 或 [{ value, name, why }]，why 是现在不能选的原因
function pickOne(by, options, now, pick, end = () => {}) {
  const pop = make("div", { className: "ui-pop ui-menu", popover: "auto" }), all = options.map((o) => { const x = typeof o === "object" ? o : { value: o, name: o }, e = make("div", { tabIndex: -1 }, make("span", {}, x.name), ...(x.why ? [make("small", {}, x.why)] : [])); e.setAttribute("role", "option"); e.setAttribute("aria-selected", x.value === now); if (x.why) e.setAttribute("aria-disabled", "true"); e.onclick = () => { if (x.why) return; pop.hidePopover(); if (x.value !== now) pick(x.value); }; return e; });
  pop.setAttribute("role", "listbox"); pop.append(...all); document.body.append(pop); pop.onkeydown = (e) => { e.stopPropagation(); rove(all, e); if (e.key === "Enter" || e.key === " ") { e.preventDefault(); document.activeElement.click(); } if (e.key === "Tab") { e.preventDefault(); pop.hidePopover(); } };
  pop.addEventListener("toggle", (e) => { if (e.newState === "closed") { end(); setTimeout(() => pop.remove(), 300); } }); pop.showPopover(); place(pop, by, 4); (all.find((e) => e.getAttribute("aria-selected") === "true") ?? all[0]).focus();
}

// 筛选。fields 是 [{ name, of(行) }]，选项和条数从 rows 里数出来；change(test) 在条件变化时调用，test(行) 说这一行留不留
function filter(root, { fields, rows, change, start = [] }) {
  const on = new Map(start.map(([name, list]) => [fields.find((f) => f.name === name), new Set(list)])), test = (row, skip) => [...on].every(([f, set]) => f === skip || !set.size || set.has(f.of(row)));
  const add = make("button", { type: "button", className: "add" }, icon("plus"), "加条件"), clear = make("button", { type: "button", className: "add clear", onclick: () => { on.clear(); done(); add.focus(); } }, "清空"); add.setAttribute("aria-haspopup", "menu"); root.setAttribute("role", "group"); root.setAttribute("aria-label", "筛选条件");
  add.onclick = () => pickOne(add, fields.map((f) => ({ value: f, name: f.name, why: on.has(f) ? "已经有了" : "" })), null, (f) => { on.set(f, new Set()); paint(); values(f); });
  const paint = () => { root.replaceChildren(...[...on].map(([f, set]) => { const off = make("button", { type: "button", onclick: () => { on.delete(f); done(); add.focus(); } }, icon("close")), one = make("div", { className: "one" }, make("button", { type: "button", onclick: () => values(f) }, f.name, make("b", {}, [...set].join("、") || "不限")), off); one.dataset.name = f.name; off.setAttribute("aria-label", `去掉“${f.name}”这个条件`); return one; }), add, ...(on.size ? [clear] : [])); };
  const done = () => { paint(); change((row) => test(row)); };
  // 每个选项后面写着选了它会有几条：按其他条件算，所以不会点进空的结果
  function values(f) {
    const set = on.get(f), by = () => root.querySelector(`[data-name="${f.name}"] button`), count = new Map([...new Set(rows.map(f.of))].map((v) => [v, 0])); rows.forEach((r) => { if (test(r, f)) count.set(f.of(r), count.get(f.of(r)) + 1); });
    const list = make("div", { className: "all" }, ...[...count].sort((a, b) => b[1] - a[1]).map(([v, n]) => { const i = make("input", { type: "checkbox", checked: set.has(v), onchange: () => { i.checked ? set.add(v) : set.delete(v); done(); place(pop, by(), 4); } }); return make("label", { className: "ui-check" }, i, make("span", {}, v), make("small", {}, `${n}`)); }));
    const find = make("input", { type: "text", placeholder: `找${f.name}`, oninput: () => [...list.children].forEach((e) => { e.hidden = !e.textContent.includes(find.value.trim()); }) }), pop = make("div", { className: "ui-pop ui-options", popover: "auto" }, ...(count.size > 6 ? [find] : []), list); find.setAttribute("aria-label", `找${f.name}`); pop.setAttribute("role", "dialog"); pop.setAttribute("aria-label", f.name);
    pop.onkeydown = (e) => { const d = { ArrowDown: 1, ArrowUp: -1 }[e.key], all = [...pop.querySelectorAll("input")].filter((i) => i.offsetParent); if (d) { e.preventDefault(); all[(all.indexOf(document.activeElement) + d + all.length) % all.length].focus(); } if (e.key === "Enter") { e.preventDefault(); pop.hidePopover(); } };
    pop.addEventListener("toggle", (e) => { if (e.newState === "closed") { if (!set.size && on.has(f)) { on.delete(f); done(); add.focus(); } else by()?.focus(); setTimeout(() => pop.remove(), 300); } }); document.body.append(pop); pop.showPopover(); place(pop, by(), 4); pop.querySelector("input").focus();
  }
  done();
}

// 批量操作。show(选中的行) 换上或收起；run(行, 一条怎么做) 一条条做，没过的说原因，返回 { ok, bad }
function bulk(root, { say = (rows) => `选了 ${rows.length} 条`, clear = () => {} } = {}) {
  const bar = root.querySelector(".acts"), text = bar.querySelector("b"), acts = [...bar.querySelectorAll("button")]; let rows = [], busy_ = false; bar.setAttribute("role", "toolbar"); bar.setAttribute("aria-label", "批量操作"); text.setAttribute("role", "status"); bar.querySelector("[data-clear]").onclick = () => clear();
  const show = (list) => { if (busy_) return; rows = list; root.classList.toggle("on", !!list.length); if (list.length) text.textContent = say(list); };
  async function run(job, doing = "正在处理") {
    if (busy_ || !rows.length) return { ok: [], bad: [] }; const list = [...rows], ok = [], bad = []; busy_ = true; acts.forEach((b) => { b.style.visibility = "hidden"; });
    for (const [i, row] of list.entries()) { text.textContent = `${doing}，${i + 1} / ${list.length}`; bar.style.setProperty("--p", (i + 1) / list.length); try { await job(row); ok.push(row); } catch (e) { bad.push({ row, why: e.message }); } }
    busy_ = false; acts.forEach((b) => { b.style.visibility = ""; }); bar.style.removeProperty("--p"); return { ok, bad };
  }
  return { show, run, get rows() { return rows; } };
}
