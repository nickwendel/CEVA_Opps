/* Operations overview: the landing page. A few numbers and trends per area, read from what the tools already save.

   Reads are kept small on purpose (the Firebase project is on the free plan):
   - single summary documents (wt/open, hucons/current, invview/bins, ccount/current, cchist/current),
   - the last 7 loaded days of each daily collection (never the whole collection),
   - server side counts for the boards (one read each, no documents downloaded).
   The result is kept for 10 minutes in this browser tab, so moving around or reloading does not read again.
   A section is only read and shown when the person's user group has access to its tool. */
import { QUOTA, isQuota, canDo } from "../assets/access.js";
import { statusOf, ago } from "../assets/data-status.js";

const KEEP_MS = 10 * 60000, DAYS = 7;
const nf = n => (+n || 0).toLocaleString("en-US");
const pct = (a, b) => b > 0 ? (Math.round(a / b * 1000) / 10).toLocaleString("en-US") + "%" : "";
const mdShort = d => { const p = String(d || "").split("-"); return p.length === 3 ? +p[1] + "/" + +p[2] : String(d || ""); };
const p2 = n => String(n).padStart(2, "0");
const clock = t => { const d = new Date(t); return p2(d.getHours()) + ":" + p2(d.getMinutes()); };

/* ---------- reading ---------- */
async function read(ctx) {
  const { Fs, fs, access } = ctx;
  const can = k => access.level(k) !== "none", loader = canDo(access.level("data"), "edit");
  const safe = async p => { try { return await p; } catch (e) { if (isQuota(e)) throw e; return null; } };
  const one = (col, id) => safe(Fs.getDoc(Fs.doc(fs, col, id)).then(s => s.exists() ? s.data() || {} : null));
  const days = col => safe(Fs.getDocs(Fs.query(Fs.collection(fs, col), Fs.orderBy("date", "desc"), Fs.limit(DAYS)))
    .then(q => q.docs.map(d => { const x = d.data() || {}; return { date: String(x.date || d.id), n: +x.n || 0, units: +x.units || 0 }; }).reverse()));
  const count = (col, ...w) => safe(Fs.getCountFromServer(Fs.query(Fs.collection(fs, col), ...w)).then(s => s.data().count));
  const meta = d => d ? { at: +d.at || 0, byName: d.byName || "", file: d.file || "" } : d;
  const out = { at: Date.now() }, jobs = [];
  const put = (k, p) => jobs.push(p.then(v => { out[k] = v; }));

  if (can("dock")) {
    put("dockAt", count("loads", Fs.where("status", "in", ["arrived", "door", "unloading"])));
    put("dockDue", count("loads", Fs.where("status", "==", "scheduled")));
  }
  if (can("inbound")) put("issues", count("issues", Fs.where("status", "==", "open")));
  if (can("transactions") || loader) {
    put("tasks", days("wtdays"));
    put("open", one("wt", "open").then(d => d && { count: +d.count || 0, ...meta(d) }));
  }
  if (can("differences") || loader) put("diffs", days("invdays"));
  if (can("putaway") || loader) put("puts", days("putdays"));
  if (can("picking") || loader) put("picks", days("pickdays"));
  if (can("consolidation") || loader) put("stock", one("hucons", "current").then(d => d && { lines: +d.lines || 0, bins: +d.bins || 0, hus: +d.hus || 0, skus: +d.n || 0, free: d.free == null ? null : +d.free, ...meta(d) }));
  if (can("invview") || loader) put("bins", one("invview", "bins").then(d => d && { n: +d.n || 0, empty: +d.empty || 0, blocked: +d.blocked || 0, ...meta(d) }));
  if (can("dashboard") || loader) put("counts", one("ccount", "current").then(d => d && { n: +d.n || 0, ok: +d.ok || 0, open: +d.open || 0, ...meta(d) }));
  if (can("cyclecount") || loader) put("hist", one("cchist", "current").then(d => d && { lines: +d.lines || 0, counted: +d.counted || 0, ...meta(d) }));
  if (canDo(access.level("countreq"), "edit")) put("requests", count("ccreq", Fs.where("status", "in", ["Requested", "Scheduled", "Counted"])));
  if (can("tracker")) {
    put("actions", count("atrk", Fs.where("status", "in", ["Not Started", "In Progress", "On Hold", "Blocked"])));
    put("blocked", count("atrk", Fs.where("status", "==", "Blocked")));
  }
  await Promise.all(jobs);
  return out;
}
async function summary(ctx, fresh) {
  const key = "opsOverview:" + ctx.user.uid;
  if (!fresh) { try { const c = JSON.parse(sessionStorage.getItem(key) || "null"); if (c && Date.now() - c.at < KEEP_MS) return c; } catch (_) { } }
  const s = await read(ctx);
  try { sessionStorage.setItem(key, JSON.stringify(s)); } catch (_) { }
  return s;
}

/* ---------- drawing ---------- */
const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; };
const svg = (tag, attrs) => { const n = document.createElementNS("http://www.w3.org/2000/svg", tag); for (const k in attrs) n.setAttribute(k, attrs[k]); return n; };

function tile(label, value, sub, tone) {
  const t = el("div", "otile" + (tone ? " " + tone : ""));
  t.append(el("div", "olabel", label), el("div", "ovalue", value == null ? "–" : value));
  if (sub) t.append(el("div", "osub", sub));
  return t;
}

/* One measure over the last loaded days: thin bars from the baseline, the latest day labelled, every day on hover. */
function bars(title, rows, unit) {
  const box = el("div", "ochart");
  box.append(el("div", "otitle", title));
  if (!rows || !rows.length) { box.append(el("div", "oempty", "Nothing loaded yet")); return box; }
  const W = 320, H = 132, L = 6, R = 6, T = 18, B = 20, max = Math.max(1, ...rows.map(r => r.n));
  const step = (W - L - R) / rows.length, bw = Math.min(26, step - 2), ph = H - T - B;
  const g = svg("svg", { viewBox: `0 0 ${W} ${H}`, role: "img", "aria-label": title + ": " + rows.map(r => mdShort(r.date) + " " + nf(r.n)).join(", ") });
  g.append(svg("line", { x1: L, x2: W - R, y1: H - B + .5, y2: H - B + .5, class: "oaxis" }));
  const tip = el("div", "otip"); tip.hidden = true;
  rows.forEach((r, i) => {
    const cx = L + step * i + step / 2, h = r.n > 0 ? Math.max(2, r.n / max * ph) : 0, x = cx - bw / 2, y = H - B - h, rad = Math.min(4, h, bw / 2);
    if (h > 0) g.append(svg("path", { class: "obar" + (i === rows.length - 1 ? " last" : ""), d: `M${x} ${H - B}V${y + rad}Q${x} ${y} ${x + rad} ${y}H${x + bw - rad}Q${x + bw} ${y} ${x + bw} ${y + rad}V${H - B}Z` }));
    const lab = svg("text", { x: cx, y: H - 6, class: "oxl", "text-anchor": "middle" }); lab.textContent = mdShort(r.date); g.append(lab);
    if (i === rows.length - 1) { const v = svg("text", { x: cx, y: y - 5, class: "oval", "text-anchor": "middle" }); v.textContent = nf(r.n); g.append(v); }
    const hit = svg("rect", { x: L + step * i, y: 0, width: step, height: H, class: "ohit", tabindex: 0 });
    const on = () => { tip.textContent = mdShort(r.date) + ": " + nf(r.n) + " " + unit; tip.hidden = false; tip.style.left = Math.min(Math.max(cx / W * 100, 18), 82) + "%"; };
    hit.addEventListener("pointerenter", on); hit.addEventListener("focus", on);
    hit.addEventListener("pointerleave", () => { tip.hidden = true; }); hit.addEventListener("blur", () => { tip.hidden = true; });
    g.append(hit);
  });
  const wrap = el("div", "oplot"); wrap.append(g, tip); box.append(wrap);
  return box;
}

function section(name, href, ...kids) {
  const s = el("section", "osec"), h = el("h3"), a = el("a", "", name);
  a.href = href; h.append(a); s.append(h);
  const tiles = kids.filter(k => k && k.classList.contains("otile")), charts = kids.filter(k => k && k.classList.contains("ochart"));
  if (tiles.length) { const r = el("div", "otiles"); r.append(...tiles); s.append(r); }
  if (charts.length) { const r = el("div", "ocharts"); r.append(...charts); s.append(r); }
  return s;
}
const last = rows => rows && rows.length ? rows[rows.length - 1] : null;
const has = (s, k) => k in s;                       // the section was read (the group has access)

function draw(host, s, ctx, reload) {
  const now = Date.now(), name = ctx.access.name;
  const head = el("div", "ohead"), left = el("div");
  left.append(el("h2", "", "Operations overview"), el("p", "lead", (name ? "Welcome, " + name + ". " : "") + "Numbers as of " + clock(s.at) + ", read " + ago(now - s.at) + "."));
  const btn = el("button", "btn", "Refresh"); btn.type = "button"; btn.addEventListener("click", () => reload(true));
  head.append(left, btn);
  const out = [head];

  /* data files */
  const files = [["SAP warehouse task export", s.open, "open"], ["SAP stock export", s.stock, "stock"], ["SAP storage bin export", s.bins, "bins"], ["SAP physical inventory export", s.hist && s.hist.at ? s.hist : s.counts || s.hist, has(s, "hist") ? "hist" : "counts"]]
    .filter(f => has(s, f[2]));
  if (files.length) {
    const row = el("a", "ofiles"); row.href = "#/admin/data"; row.title = "Open Data upload";
    row.append(el("span", "olabel", "Data files"));
    files.forEach(([n, d]) => { const st = statusOf(d, now), c = el("span", "ofile " + st.cls); c.append(el("i"), n + ": " + st.label + (d && d.at ? ", " + ago(now - d.at) : "")); row.append(c); });
    out.push(row);
  }

  if (has(s, "dockAt") || has(s, "issues")) out.push(section("Inbound", "#/inbound",
    has(s, "dockAt") ? tile("Trucks at the dock", s.dockAt == null ? null : nf(s.dockAt), "Arrived, at a door or unloading") : null,
    has(s, "dockDue") ? tile("Trucks scheduled", s.dockDue == null ? null : nf(s.dockDue), "On the board, not yet arrived") : null,
    has(s, "issues") ? tile("Open inbound exceptions", s.issues == null ? null : nf(s.issues), "Not yet resolved", s.issues > 0 ? "warn" : "") : null));

  if (has(s, "tasks")) { const t = last(s.tasks); out.push(section("Warehouse activity", "#/reporting/transactions",
    tile("Tasks confirmed", t ? nf(t.n) : null, t ? "On " + mdShort(t.date) + ", the latest day loaded" : "Nothing loaded yet"),
    tile("Units moved", t ? nf(Math.round(t.units)) : null, t ? "On " + mdShort(t.date) : ""),
    tile("Open tasks", s.open ? nf(s.open.count) : null, s.open ? "In the last export" : "Nothing loaded yet"),
    bars("Tasks confirmed per day", s.tasks, "tasks"))); }

  if (has(s, "stock") || has(s, "bins") || has(s, "diffs") || has(s, "actions")) { const d = last(s.diffs); out.push(section("Inventory", "#/inventory",
    has(s, "stock") ? tile("Stock lines", s.stock ? nf(s.stock.lines) : null, s.stock ? "In " + nf(s.stock.bins) + " bins, " + nf(s.stock.hus) + " HUs" : "Nothing loaded yet") : null,
    has(s, "bins") ? tile("Locations in use", s.bins ? pct(s.bins.n - s.bins.empty, s.bins.n) : null, s.bins ? nf(s.bins.n - s.bins.empty) + " of " + nf(s.bins.n) + ", " + nf(s.bins.empty) + " empty" : "Nothing loaded yet") : null,
    has(s, "stock") && s.stock && s.stock.free != null ? tile("HUs that can be freed", nf(s.stock.free), "By consolidating " + nf(s.stock.skus) + " SKUs") : null,
    has(s, "diffs") ? tile("Inventory differences", d ? nf(d.n) : null, d ? "On " + mdShort(d.date) + ", the latest day loaded" : "Nothing loaded yet", d && d.n > 0 ? "warn" : "") : null,
    has(s, "actions") ? tile("Open actions", s.actions == null ? null : nf(s.actions), s.blocked > 0 ? nf(s.blocked) + " blocked" : "None blocked", s.blocked > 0 ? "warn" : "") : null,
    has(s, "diffs") ? bars("Inventory differences per day", s.diffs, "differences") : null)); }

  if (has(s, "counts") || has(s, "hist") || has(s, "requests")) { const c = s.counts; out.push(section("Counts", "#/counts",
    has(s, "counts") ? tile("Count accuracy", c && c.n ? pct(c.ok, c.n) : null, c ? nf(c.ok) + " of " + nf(c.n) + " counted items with no variance" : "Nothing loaded yet") : null,
    has(s, "counts") ? tile("Counts still open", c ? nf(c.open) : null, c ? "In the last export" : "", c && c.open > 0 ? "warn" : "") : null,
    has(s, "hist") ? tile("Count lines saved", s.hist ? nf(s.hist.lines) : null, s.hist ? nf(s.hist.counted) + " counted" : "Nothing loaded yet") : null,
    has(s, "requests") ? tile("Open count requests", s.requests == null ? null : nf(s.requests), "Requested, scheduled or counted, not closed", s.requests > 0 ? "warn" : "") : null)); }

  if (has(s, "puts") || has(s, "picks")) out.push(section("Audits", "#/audits",
    has(s, "puts") ? bars("Putaways to audit per day", s.puts, "putaways") : null,
    has(s, "picks") ? bars("Picks to audit per day", s.picks, "picks") : null));

  if (out.length === 1) out.push(el("div", "msg", "Your user group does not have access to any of the numbers shown here. Use the tabs above."));
  host.replaceChildren(...out);
}

export async function render(host, ctx) {
  host.className = "overview";
  let alive = true, timer = 0;
  async function load(fresh) {
    if (fresh || !host.children.length) host.replaceChildren(el("div", "center", "Reading the numbers…"));
    try { const s = await summary(ctx, fresh); if (alive && host.isConnected) draw(host, s, ctx, load); }
    catch (e) { console.error(e); if (host.isConnected) host.replaceChildren(el("div", "msg bad", isQuota(e) ? QUOTA : "The numbers could not be read. Check the network, then choose Refresh or reload the page.")); }
  }
  await load(false);
  timer = setInterval(() => { if (!host.isConnected) { alive = false; clearInterval(timer); } else load(false); }, 60000);   // re-reads only when the kept copy is over 10 minutes old
}
