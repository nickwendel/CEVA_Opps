/* File status for the Data upload tab: one card per file the tools need, with when it was last loaded.
   A file loaded more than 24 hours ago is flagged as aging. The cost file and the part number report change rarely, so they
   age after 31 days (`days`).

   Each file is followed through one small-as-possible document the shared loader writes on every load (file, byName, at).
   If this person's group cannot read that document, the next one in `docs` is tried. Six single-document listeners in all,
   so the status changes by itself when someone loads a file. No collection is read. */
import { QUOTA, isQuota } from "./access.js";

const HOUR = 3600000, AGING_AFTER = 24 * HOUR;
export const FILES = [
  { id: "tasks", name: "SAP warehouse task export", feeds: "Warehouse transactions, Task release times, Inventory differences, Putaway audit, Picking audit, Bin to bin move audit, Inbound flow, picks in the Inventory view", docs: [["wt", "open"], ["invview", "picks"]] },
  { id: "stock", name: "SAP stock export", feeds: "HU consolidation, stock on hand on the dashboard, Inventory view", docs: [["hucons", "current"], ["invview", "stock"]] },
  { id: "bins", name: "SAP storage bin export", feeds: "Inventory view locations and map, the empty bin check, count requests", docs: [["invview", "bins"]] },
  { id: "counts", name: "SAP physical inventory export", feeds: "Cycle count resolution, cycle counts on the dashboard, count request results", docs: [["cchist", "current"], ["ccount", "current"]] },
  { id: "cost", name: "Cost file", days: 31, feeds: "Unit cost and value in the inventory tools", docs: [["cost", "current"]] },
  { id: "parts", name: "Lenovo part number report", days: 31, where: "Loads in Part number lookup, not here.", feeds: "Part number lookup, Microsoft part number on the labels, commodity in the Inventory view", docs: [["partsmeta", "current"]] }
];

const p2 = n => String(n).padStart(2, "0");
const when = t => { const d = new Date(t); return p2(d.getMonth() + 1) + "/" + p2(d.getDate()) + "/" + d.getFullYear() + " " + p2(d.getHours()) + ":" + p2(d.getMinutes()); };
export function ago(ms) {
  const m = Math.max(0, Math.floor(ms / 60000));
  if (m < 1) return "just now";
  if (m < 60) return m + (m === 1 ? " minute ago" : " minutes ago");
  const h = Math.floor(m / 60);
  if (h < 48) return h + (h === 1 ? " hour ago" : " hours ago");
  return Math.floor(h / 24) + " days ago";
}
/* state: undefined = still reading, null = nothing loaded, false = no access, object = the load */
export function statusOf(state, now, days) {
  if (state === undefined) return { cls: "wait", label: "Checking…" };
  if (state === false) return { cls: "off", label: "No access" };
  if (!state || !(+state.at > 0)) return { cls: "none", label: "Not loaded" };
  return now - state.at > (days ? days * 24 * HOUR : AGING_AFTER) ? { cls: "aging", label: "Aging" } : { cls: "ok", label: "Current" };
}

export function mount(host, { Fs, fs }) {
  const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; };
  const state = {}, unsubs = [];
  let quota = false;
  host.classList.add("dstat");

  function draw() {
    const now = Date.now();
    const cards = FILES.map(f => {
      const s = state[f.id], st = statusOf(s, now, f.days);
      const card = el("div", "dfile " + st.cls);
      const head = el("div", "dhead"); head.append(el("b", "", f.name), el("span", "dbadge", st.label));
      card.append(head);
      if (s && +s.at > 0) {
        card.append(el("div", "dwhen", "Loaded " + ago(now - s.at) + ", " + when(+s.at) + (s.byName ? " by " + String(s.byName).slice(0, 40) : "")));
        if (st.cls === "aging") card.append(el("div", "dnote", f.days ? "More than " + f.days + " days old. Load a new copy." : "More than 24 hours old. Load a new export."));
        if (s.file) card.append(el("div", "dsub", String(s.file).slice(0, 80)));
      } else if (s === null) card.append(el("div", "dwhen", "This file has not been loaded yet."));
      else if (s === false) card.append(el("div", "dwhen", "Your user group cannot see this file’s status."));
      if (f.where) card.append(el("div", "dsub", f.where));
      card.append(el("div", "dsub", "Feeds: " + f.feeds));
      return card;
    });
    const seen = FILES.filter(f => state[f.id] !== false);          // the files this person's group can see
    const aging = seen.filter(f => ["aging", "none"].includes(statusOf(state[f.id], now, f.days).cls)).length;
    const known = FILES.every(f => state[f.id] !== undefined);
    const sum = el("div", "dsum " + (quota ? "bad" : !known ? "" : aging ? "bad" : "good"),
      quota ? QUOTA : !known ? "Checking the files…" : aging ? aging + " of " + seen.length + (aging === 1 ? " files needs" : " files need") + " a new load" : "All " + seen.length + " files are current");
    const grid = el("div", "dgrid"); grid.append(...cards);
    host.replaceChildren(sum, grid);
  }

  function follow(f, i) {
    if (i >= f.docs.length) { state[f.id] = false; draw(); return; }
    const [col, id] = f.docs[i];
    let moved = false;
    const un = Fs.onSnapshot(Fs.doc(fs, col, id),
      snap => { const d = snap.exists() ? (snap.data() || {}) : null; state[f.id] = d ? { at: +d.at || 0, byName: d.byName || "", file: d.file || "" } : null; draw(); },
      e => { if (isQuota(e)) { quota = true; draw(); return; } if (!moved) { moved = true; follow(f, i + 1); } });
    unsubs.push(un);
  }
  FILES.forEach(f => follow(f, 0));
  draw();
  const tick = setInterval(draw, 60000);            // ages move on without a reload
  return () => { clearInterval(tick); unsubs.forEach(u => { try { u(); } catch (_) { } }); };
}
