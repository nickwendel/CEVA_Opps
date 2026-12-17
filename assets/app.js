/* CEVA Ops: the app frame. Sign-in, access by user group, the tab bar and the sub tabs.
   Links look like #/inventory/differences so a screen can be bookmarked or sent. */
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";
import { getAuth, onAuthStateChanged, signInWithEmailAndPassword, sendPasswordResetEmail, signOut } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";
import * as Fs from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";
import { FIREBASE_CONFIG, LEGACY_BASE } from "./firebase-config.js";
import { TABS } from "./tabs.js";
import { loadAccess, QUOTA, isQuota } from "./access.js";

const $ = id => document.getElementById(id);
const el = (tag, attrs, ...kids) => {
  const n = document.createElement(tag);
  for (const k in attrs || {}) { if (k === "class") n.className = attrs[k]; else if (k === "text") n.textContent = attrs[k]; else n.setAttribute(k, attrs[k]); }
  kids.forEach(c => c != null && n.append(c));
  return n;
};
const show = (id, on) => { $(id).hidden = !on; };

const app = initializeApp(FIREBASE_CONFIG);
const auth = getAuth(app);
const fs = Fs.getFirestore(app);
let access = null;   // set after sign-in: {known, admin, name, groupName, level(key)}
let user = null;

/* ---- what this person can see ---- */
// sub tabs with no key are open to every account, unless admin only; `any` shows the sub tab to whoever has one of those tools
const subLevel = s => s.admin && !access.admin ? "none" : s.any ? (s.any.some(k => access.level(k) !== "none") ? "view" : "none") : s.key ? access.level(s.key) : "view";
const visibleSubs = t => t.subs.filter(s => subLevel(s) !== "none");
const visibleTabs = () => TABS.filter(t => visibleSubs(t).length);
const legacyUrl = s => s.page || LEGACY_BASE + s.legacy;   // `page` is a tool page inside this app, `legacy` one in the current tools site

/* ---- screens ---- */
function screen(which) { ["loading", "gate", "app"].forEach(id => show(id, id === which)); }
function message(text, bad) { return el("div", { class: "msg" + (bad ? " bad" : ""), role: "status", text }); }
const page = (...kids) => el("div", { class: "page" }, ...kids);

function drawTabs(t, s) {
  $("tabs").replaceChildren(...visibleTabs().map(x => {
    const a = el("a", { href: "#/" + x.id + (last[x.id] ? "/" + last[x.id] : ""), text: x.name });   // back to the tool last used on that tab
    if (x === t) a.setAttribute("aria-current", "page");
    return a;
  }));
  const list = visibleSubs(t);
  $("subs").hidden = list.length < 2;
  $("subs").replaceChildren(...list.map(x => {
    const a = el("a", { href: "#/" + t.id + "/" + x.id, text: x.name });
    if (x === s) a.setAttribute("aria-current", "page");
    return a;
  }));
}

/* ---- tools shown from the current tools site ----
   The page sits in a frame that fills the working area. It is on the same web address as the app, so it is already signed in.
   The last few tools opened stay loaded (hidden), so going back to one does not read its data again. */
const KEEP = 4, frames = new Map();   // sub tab id -> {box, used}
const FRAME_CSS = "header.top .logo-plate,header.top .brand>a,header.top .brand>img,#logoImg,#signOut{display:none!important}";
function tidyFrame(f) {              // the app already shows the logo and Sign out, so hide the tool's own
  try { const d = f.contentDocument; if (d && d.head && !d.getElementById("opsFrame")) d.head.append(Object.assign(d.createElement("style"), { id: "opsFrame", textContent: FRAME_CSS })); } catch (_) { }
}
/* Opens a tool on one of its own views: presses that view's button once the tool has drawn it (it appears after sign-in). */
function pressWhenReady(f, selector) {
  let tries = 0;
  const t = setInterval(() => {
    let b = null;
    try { b = f.contentDocument && f.contentDocument.querySelector(selector); } catch (_) { }
    if (b) { b.click(); clearInterval(t); } else if (++tries > 100 || !f.isConnected) clearInterval(t);
  }, 300);
}
/* Hides the frames and removes the page that was showing, stopping whatever that page was listening to. */
let pageStops = [];
function clearMain() {
  const main = $("main");
  pageStops.forEach(stop => { try { stop(); } catch (_) { } }); pageStops = [];
  [...main.children].forEach(c => { if (c.dataset.frame) c.hidden = true; else c.remove(); });
  return main;
}
function showFrame(id, url, title, head, open) {
  const main = clearMain();
  let fr = frames.get(id);
  if (!fr) {
    const wait = el("div", { class: "wait", text: "Loading " + title + "…" });
    const f = el("iframe", { src: url, title });
    f.addEventListener("load", () => { tidyFrame(f); wait.remove(); if (open) pressWhenReady(f, open); }, { once: true });
    const top = head ? el("div", { class: "fhead" }) : null;   // an app panel shown above the tool
    fr = { box: el("div", { "data-frame": id }, top, el("div", { class: "fbody" }, f, wait)) };
    if (head) head(top).then(stop => { if (frames.get(id) === fr) fr.stop = stop; else stop(); }).catch(e => console.error(e));
    frames.set(id, fr); main.append(fr.box);
  }
  fr.used = Date.now(); fr.box.hidden = false;
  [...frames].sort((a, b) => b[1].used - a[1].used).slice(KEEP).forEach(([k, v]) => { closeFrame(v); frames.delete(k); });
}
function closeFrame(v) { v.box.remove(); if (v.stop) { try { v.stop(); } catch (_) { } } }
function dropFrames() { frames.forEach(closeFrame); frames.clear(); }
function showPage(...kids) {
  const main = clearMain();
  main.append(page(...kids));
}

async function drawSub(t, s) {
  if (s.module) {                                   // a tool rebuilt inside the app
    showPage(el("div", { class: "center", text: "Loading…" }));
    try {
      const mod = await import("../tools/" + s.module);
      if (current !== s) return;                    // the person moved on while it loaded
      const host = el("div");
      const main = clearMain();
      main.append(host);
      await mod.render(host, { Fs, fs, user, access, level: subLevel(s) });
    } catch (e) {
      console.error(e);
      showPage(message(isQuota(e) ? QUOTA : "This tool could not be opened. Reload the page to try again.", true));
    }
    return;
  }
  if (s.files) {
    showPage(el("h2", { text: s.name }), el("p", { class: "lead", text: s.desc }),
      el("div", { class: "files" }, ...s.files.map(f => el("a", { href: LEGACY_BASE + f.file, download: "" }, f.name, el("small", { text: "Download" })))));
    return;
  }
  if (s.panels) {                                   // app panels on a page of their own (the file status on Admin)
    const boxes = s.panels.filter(p => !p.key || access.level(p.key) !== "none").map(p => ({ p, host: el("div") }));
    showPage(el("h2", { text: s.name }), el("p", { class: "lead", text: s.desc }), ...boxes.map(b => el("section", { class: "panel" }, el("h3", { text: b.p.title }), b.host)));
    for (const b of boxes) {
      try {
        const stop = (await import("./" + b.p.file)).mount(b.host, { Fs, fs });
        if (current === s) pageStops.push(stop); else stop();
      } catch (e) { console.error(e); b.host.replaceChildren(message("This panel could not be opened. Reload the page to try again.", true)); }
    }
    return;
  }
  const head = s.status ? async top => (await import("./" + s.status)).mount(top, { Fs, fs }) : null;
  showFrame(t.id + "/" + s.id, legacyUrl(s), s.name, head, s.open);
}

let current = null;
const last = {};                                    // tab id -> the sub tab last opened there
function route() {
  if (!access) return;
  const [tabId, subId] = location.hash.replace(/^#\/?/, "").split("/");
  const tabs = visibleTabs();
  if (!tabs.length) { $("tabs").replaceChildren(); $("subs").hidden = true; showPage(message("Your user group does not have access to any tool yet. Ask an admin.")); return; }
  const t = tabs.find(x => x.id === tabId) || tabs[0];
  const subs = visibleSubs(t);
  const s = subs.find(x => x.id === subId) || subs[0];   // a tab opens straight on its first tool
  current = s; last[t.id] = s.id;
  drawTabs(t, s);
  drawSub(t, s);
  const want = "#/" + t.id + "/" + s.id;
  if (location.hash !== want) history.replaceState(null, "", want);
  document.title = s.name + " · CEVA Ops";
}
window.addEventListener("hashchange", route);

/* ---- sign-in ---- */
const gateMsg = (text, ok) => { const m = $("gateMsg"); m.textContent = text || ""; m.classList.toggle("ok", !!ok); };
const AUTH_TEXT = {
  "auth/invalid-credential": "That email and password do not match.", "auth/wrong-password": "That email and password do not match.",
  "auth/user-not-found": "That email and password do not match.", "auth/invalid-email": "Enter a full email address.",
  "auth/too-many-requests": "Too many tries. Wait a few minutes, then try again.", "auth/network-request-failed": "No connection. Check the network, then try again.",
  "auth/user-disabled": "This account has been turned off. Ask an admin."
};
$("requestLink").href = LEGACY_BASE + "access/";
$("signInForm").addEventListener("submit", async ev => {
  ev.preventDefault();
  const email = $("email").value.trim(), pw = $("password").value;
  if (!email || !pw) { gateMsg("Enter your email and password."); return; }
  $("signInBtn").disabled = true; gateMsg("");
  try { await signInWithEmailAndPassword(auth, email, pw); }
  catch (e) { gateMsg(AUTH_TEXT[e.code] || "Sign-in did not work. Try again."); }
  $("signInBtn").disabled = false;
});
$("resetBtn").addEventListener("click", async () => {
  const email = $("email").value.trim();
  if (!email) { gateMsg("Enter your email first, then choose Forgot password."); return; }
  try { await sendPasswordResetEmail(auth, email); gateMsg("If that email has an account, a reset link is on its way.", true); }
  catch (e) { gateMsg(AUTH_TEXT[e.code] || "The reset email could not be sent. Try again."); }
});
$("signOut").addEventListener("click", () => signOut(auth));

onAuthStateChanged(auth, async u => {
  user = u; access = null; current = null; dropFrames(); clearMain();
  show("who", !!u);
  if (!u) { $("password").value = ""; screen("gate"); return; }
  screen("loading");
  $("whoName").textContent = u.email || "";
  $("whoGroup").textContent = "";
  try {
    const a = await loadAccess(Fs, fs, u.uid);
    if (auth.currentUser !== u) return;
    if (a.name) $("whoName").textContent = a.name;
    $("whoGroup").textContent = a.groupName; $("whoGroup").hidden = !a.groupName;
    screen("app");
    if (!a.known) {                                 // signed in, but not approved yet
      $("tabs").replaceChildren(); $("subs").hidden = true;
      showPage(message("Your account does not have access yet. Ask for it on the access page; an admin approves it."),
        el("a", { class: "btn primary", href: LEGACY_BASE + "access/", text: "Request access" }));
      return;
    }
    access = a;
    route();
  } catch (e) {
    console.error(e);
    screen("app");
    $("tabs").replaceChildren(); $("subs").hidden = true;
    showPage(message(isQuota(e) ? QUOTA : "Your access could not be read. Check the network, then reload the page.", true));
  }
});
