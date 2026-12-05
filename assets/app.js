/* CEVA Ops: the app frame. Sign-in, access by user group, the tab bar and the sub tabs.
   Links look like #/inventory/differences so a screen can be bookmarked or sent. */
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";
import { getAuth, onAuthStateChanged, signInWithEmailAndPassword, sendPasswordResetEmail, signOut } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";
import * as Fs from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";
import { FIREBASE_CONFIG, LEGACY_BASE } from "./firebase-config.js";
import { TABS } from "./tabs.js";
import { loadAccess, LEVEL_LABEL, QUOTA, isQuota } from "./access.js";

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
const subLevel = s => s.key ? access.level(s.key) : "view";          // sub tabs with no key are open to every account
const visibleSubs = t => t.subs.filter(s => subLevel(s) !== "none");
const visibleTabs = () => TABS.filter(t => t.id === "overview" || visibleSubs(t).length);
const legacyUrl = s => LEGACY_BASE + s.legacy;

/* ---- screens ---- */
function screen(which) { ["loading", "gate", "app"].forEach(id => show(id, id === which)); }
function message(text, bad) { return el("div", { class: "msg" + (bad ? " bad" : ""), role: "status", text }); }

function drawTabs(tabId, subId) {
  const tabs = $("tabs"), subs = $("subs");
  tabs.replaceChildren(...visibleTabs().map(t => {
    const a = el("a", { href: "#/" + t.id, text: t.name });
    if (t.id === tabId) a.setAttribute("aria-current", "page");
    return a;
  }));
  const t = TABS.find(x => x.id === tabId), list = t && t.id !== "overview" ? visibleSubs(t) : [];
  subs.hidden = !list.length;
  subs.replaceChildren(...list.map(s => {
    const a = el("a", { href: "#/" + t.id + "/" + s.id, text: s.name });
    if (s.id === subId) a.setAttribute("aria-current", "page");
    return a;
  }));
}

function tile(t, s) {
  const lvl = subLevel(s);
  return el("a", { class: "tile", href: "#/" + t.id + "/" + s.id },
    el("b", { text: s.name }), el("span", { text: s.desc }), s.key ? el("em", { text: LEVEL_LABEL[lvl] + " access" }) : null);
}

function drawOverview() {
  const main = $("main");
  main.replaceChildren(
    el("h2", { text: access.name ? "Welcome, " + access.name : "Welcome" }),
    el("p", { class: "lead", text: "Every site tool in one place. Pick a tab, or open a tool below." }));
  visibleTabs().forEach(t => {
    const list = visibleSubs(t);
    if (!list.length) return;
    main.append(el("h3", { text: t.name }, el("small", { text: t.blurb })), el("div", { class: "grid" }, ...list.map(s => tile(t, s))));
  });
}

function drawTab(t) {
  $("main").replaceChildren(
    el("h2", { text: t.name }), el("p", { class: "lead", text: t.blurb }),
    el("div", { class: "grid" }, ...visibleSubs(t).map(s => tile(t, s))));
}

async function drawSub(t, s) {
  const main = $("main");
  if (s.module) {                                   // a tool that has been moved into the app
    main.replaceChildren(el("div", { class: "center", text: "Loading…" }));
    try {
      const mod = await import("../tools/" + s.module);
      if (location.hash !== "#/" + t.id + "/" + s.id) return;   // the person moved on while it loaded
      main.replaceChildren();
      await mod.render(main, { Fs, fs, user, access, level: subLevel(s) });
    } catch (e) {
      console.error(e);
      main.replaceChildren(message(isQuota(e) ? QUOTA : "This tool could not be opened. Reload the page to try again.", true));
    }
    return;
  }
  const lvl = subLevel(s);
  main.replaceChildren(el("div", { class: "card panel" },
    el("h2", { text: s.name }),
    el("p", { class: "lead", text: s.desc }),
    s.key ? el("div", {}, "Your access: ", el("span", { class: "chip", text: LEVEL_LABEL[lvl] })) : null,
    el("div", { class: "row" }, el("a", { class: "btn primary", href: legacyUrl(s), target: "_blank", rel: "noopener", text: "Open " + s.name })),
    el("p", { class: "note", text: "This tool has not moved into the app yet. It opens in the current CEVA tools site in a new browser tab, already signed in." })));
}

function route() {
  if (!access) return;
  const [tabId, subId] = location.hash.replace(/^#\/?/, "").split("/");
  const tabs = visibleTabs();
  const t = tabs.find(x => x.id === tabId) || tabs[0];
  const s = subId ? visibleSubs(t).find(x => x.id === subId) : null;
  drawTabs(t.id, s ? s.id : "");
  if (s) drawSub(t, s);
  else if (t.id === "overview") drawOverview();
  else drawTab(t);
  if (subId && !s) $("main").prepend(message("That screen is not there, or your user group does not have access to it."));
  document.title = (s ? s.name : t.name) + " · CEVA Ops";
}
window.addEventListener("hashchange", () => { route(); $("main").focus({ preventScroll: true }); window.scrollTo(0, 0); });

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
  user = u; access = null;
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
      $("main").replaceChildren(message("Your account does not have access yet. Ask for it on the access page; an admin approves it."),
        el("a", { class: "btn primary", href: LEGACY_BASE + "access/", text: "Request access" }));
      return;
    }
    access = a;
    route();
  } catch (e) {
    console.error(e);
    screen("app");
    $("tabs").replaceChildren(); $("subs").hidden = true;
    $("main").replaceChildren(message(isQuota(e) ? QUOTA : "Your access could not be read. Check the network, then reload the page.", true));
  }
});
