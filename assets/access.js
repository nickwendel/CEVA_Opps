/* Access by user group. Same rules as assets/access.js in the current tools and as firestore.rules there:
   every account (roles/{uid}) is in one group, a group (groups/{id}) sets none, view, edit or full per tool,
   Admin has full access everywhere, and accounts with no group yet fall back to their old role.
   Keep in step with the current tools until they are retired.

   The app reads the account and its group once per visit (two reads), not with a listener per page. */
export const LEVELS = ["none", "view", "edit", "full"];
export const LEVEL_LABEL = { none: "No access", view: "View", edit: "Edit", full: "Full" };
export const ADMIN = "admin";
const ROLE_LABEL = { viewer: "Viewer", user: "User", supervisor: "Supervisor", admin: "Admin" };
/* Tools closed to every group not listed, whatever level is set (the overtime tracker holds pay data; the wall to wall count
   control is CEVA's own control book for the count and is not for the customer; posting change value names users against
   stock value and is for CEVA White Collar only). */
const ONLY = { overtime: ["ceva-white"], w2wctl: ["ceva-white"], postchg: ["ceva-white"] };

const closedTo = (key, groupId) => !!ONLY[key] && groupId !== ADMIN && !ONLY[key].includes(groupId);
function legacyLevel(d, key) {
  const r = d.role;
  if (ONLY[key]) return r === "admin" ? "full" : "none";
  if (key === "training" && d.company === "partner") return "none";
  return r === "admin" ? "full" : r === "supervisor" ? "edit" : r === "user" ? (key === "inbound" ? "edit" : "view") : r === "viewer" ? "view" : "none";
}
/* d: the roles document (or null). group: that person's groups document (or null). */
export function levelOf(d, group, key) {
  if (!d) return "none";
  if (d.group === ADMIN) return "full";
  if (d.group && closedTo(key, d.group)) return "none";
  if (d.group) { const l = group && group.tools && group.tools[key]; return LEVELS.includes(l) ? l : "none"; }
  return legacyLevel(d, key);
}
export const canDo = (l, need) => LEVELS.indexOf(l) >= LEVELS.indexOf(need);
export const hasAccount = d => !!d && (!!d.group || !!ROLE_LABEL[d.role]);
export const isAdmin = d => !!d && (d.group === ADMIN || (!d.group && d.role === "admin"));
export function groupLabel(d, group) {
  if (!d) return "";
  if (d.group === ADMIN) return "Admin";
  if (d.group) return group && group.name ? String(group.name).slice(0, 40) : "Unknown group";
  return ROLE_LABEL[d.role] ? ROLE_LABEL[d.role] + " (no group yet)" : "";
}
export const QUOTA = "The tools’ database has reached its free usage limit, so it is refusing reads and saves until the limit resets (the daily limits reset at midnight Pacific time). Your connection is fine. Tell the tool owner.";
export const isQuota = e => !!e && e.code === "resource-exhausted";

/* Reads roles/{uid} and, when the account is in a group, groups/{id}. Returns what the app needs to show tabs. */
export async function loadAccess(Fs, fs, uid) {
  const r = await Fs.getDoc(Fs.doc(fs, "roles", uid));
  const d = r.exists() ? (r.data() || {}) : null;
  let group = null;
  if (d && d.group && d.group !== ADMIN) {
    try { const g = await Fs.getDoc(Fs.doc(fs, "groups", String(d.group))); group = g.exists() ? (g.data() || {}) : null; }
    catch (e) { if (isQuota(e)) throw e; }
  }
  return {
    known: hasAccount(d), admin: isAdmin(d), name: d && d.name ? String(d.name).slice(0, 60) : "",
    groupName: groupLabel(d, group), level: key => levelOf(d, group, key)
  };
}
