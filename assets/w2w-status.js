/* File status for the wall to wall count control (Admin, File status): one card per file that tool needs, with when it was last
   loaded and whether it needs a new load. Everything comes from one document (w2wc/meta), followed with one listener.

   The baseline (storage bins, stock, cost) is loaded once at the freeze, so it only shows as missing, never as old.
   While the count runs, the count documents age after 4 hours and the task export after 24. Lenovo's open actions workbook
   ages 7 days after its own snapshot date. Once the count is signed off, nothing ages.
   The tool holds two warehouses. US04 sits at the top level of the document and US06 under `sites`; the cost file and
   Lenovo's workbook serve both. US06 cards appear once something has been loaded for it. */
import { QUOTA, isQuota } from "./access.js";
import { ago } from "./data-status.js";

const HOUR = 3600000;
export const FILES = [
  { id: "bins", name: "Storage bin export (baseline)", need: true, feeds: "Every location, so empty ones are in the count too. Loaded once, at the freeze." },
  { id: "stock", name: "Stock export (baseline)", need: true, feeds: "The book quantity of every location at the freeze. Loaded once, at the freeze." },
  { id: "cost", name: "Cost file", need: true, feeds: "Value of the stock, the counts and the variances. Loaded once, at the freeze." },
  { id: "counts", name: "Physical inventory export (count documents)", need: true, hours: 4, feeds: "Progress, variances and reconciliation. Load a new export through the count." },
  { id: "tasks", name: "Warehouse task export", hours: 24, feeds: "The freeze check: tasks confirmed after the count started. Optional." },
  { id: "lenovo", name: "Lenovo open actions workbook", snapDays: 7, feeds: "Lenovo’s open counts beside ours. Optional." }
];
const p2 = n => String(n).padStart(2, "0");
const when = t => { const d = new Date(t); return p2(d.getMonth() + 1) + "/" + p2(d.getDate()) + "/" + d.getFullYear() + " " + p2(d.getHours()) + ":" + p2(d.getMinutes()); };
const day = t => { const d = new Date(t); return p2(d.getMonth() + 1) + "/" + p2(d.getDate()) + "/" + d.getFullYear(); };

/* meta: undefined = still reading, false = no access, null = nothing saved, object = the document */
export function statusOf(f, meta, now) {
  if (meta === undefined) return { cls: "wait", label: "Checking…" };
  if (meta === false) return { cls: "off", label: "No access" };
  const m = meta && meta.fmeta && meta.fmeta[f.id];
  if (!m || !(+m.at > 0)) return f.need ? { cls: "none", label: "Not loaded", note: "" } : { cls: "off", label: "Not loaded" };
  if (f.snapDays) {
    const base = +m.snap > 0 ? +m.snap : +m.at;
    return now - base > f.snapDays * 24 * HOUR ? { cls: "aging", label: "Aging", note: "Lenovo’s snapshot is more than " + f.snapDays + " days old. Ask for a new copy and load it." } : { cls: "ok", label: "Current" };
  }
  if (!f.hours) return { cls: "ok", label: "Loaded" };
  if (meta.done) return { cls: "ok", label: "Count signed off" };
  const started = +meta.start > 0 && now >= +meta.start;
  if (!started) return { cls: "ok", label: "Loaded" };
  return now - m.at > f.hours * HOUR ? { cls: "aging", label: "Aging", note: "More than " + f.hours + " hours old while the count is running. Load a new export." } : { cls: "ok", label: "Current" };
}

export function mount(host, { Fs, fs }) {
  const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; };
  let meta, quota = false;
  host.classList.add("dstat");
  const OWN = ["bins", "stock", "counts", "tasks"];
  function draw() {
    const now = Date.now();
    /* one row of cards per warehouse: [label, the facts of that warehouse, its files] */
    const us06 = meta && meta.sites && meta.sites.US06, has06 = !!(us06 && us06.fmeta && Object.keys(us06.fmeta).length);
    const groups = [["US04", meta, FILES]];
    if (has06) groups.push(["US06", us06, FILES.filter(f => OWN.includes(f.id))]);
    const list = groups.flatMap(([site, m, fs]) => fs.map(f => ({ f, m, site: has06 ? (OWN.includes(f.id) ? site + " · " : "Both warehouses · ") : "" })));
    const st = list.map(x => statusOf(x.f, x.m, now));
    const cards = list.map((x, i) => {
      const f = Object.assign({}, x.f, { name: x.site + x.f.name }), s = st[i], m = x.m && x.m.fmeta && x.m.fmeta[f.id];
      const card = el("div", "dfile " + s.cls);
      const head = el("div", "dhead"); head.append(el("b", "", f.name), el("span", "dbadge", s.label));
      card.append(head);
      if (m && +m.at > 0) {
        card.append(el("div", "dwhen", "Loaded " + ago(now - m.at) + ", " + when(+m.at) + (m.byName ? " by " + String(m.byName).slice(0, 40) : "")));
        if (f.snapDays && +m.snap > 0) card.append(el("div", "dwhen", "Lenovo’s snapshot date: " + day(+m.snap)));
        if (s.note) card.append(el("div", "dnote", s.note));
        if (m.file) card.append(el("div", "dsub", String(m.file).slice(0, 80)));
      } else if (meta === false) card.append(el("div", "dwhen", "Your user group cannot see this file’s status."));
      else if (meta !== undefined) card.append(el("div", "dwhen", f.need ? "This file has not been loaded yet." : "Not loaded. It is optional."));
      card.append(el("div", "dsub", f.feeds));
      return card;
    });
    const due = st.filter(s => s.cls === "aging" || s.cls === "none").length;
    const empty = meta === null || (meta && !meta.fmeta);
    const sum = el("div", "dsum " + (quota ? "bad" : meta === undefined || meta === false || empty ? "" : due ? "bad" : "good"),
      quota ? QUOTA : meta === undefined ? "Checking the files…" : meta === false ? "Your user group cannot see this tool’s files."
        : empty ? "No count is set up yet. The files are loaded in Inventory, Wall to wall count control, under Data."
        : (meta.start > 0 ? "Count start " + when(+meta.start) + ". " : "The count start is not set yet. ") + (due ? due + (due === 1 ? " file needs" : " files need") + " a load. Load them in Inventory, Wall to wall count control, under Data." : "Nothing needs a new load."));
    const grid = el("div", "dgrid"); grid.append(...cards);
    host.replaceChildren(sum, grid);
  }
  const un = Fs.onSnapshot(Fs.doc(fs, "w2wc", "meta"),
    snap => { meta = snap.exists() ? (snap.data() || {}) : null; draw(); },
    e => { if (isQuota(e)) quota = true; else meta = false; draw(); });
  draw();
  const tick = setInterval(draw, 60000);
  return () => { clearInterval(tick); try { un(); } catch (_) { } };
}
