/* The tabs and their sub tabs. `key` is the tool key the user groups use (same keys as the current tools).
   `legacy` is the tool's folder in the current tools site: until the tool is rebuilt inside the app, the sub tab shows that page
   in a frame, so the person works in the tool without leaving the app.
   `open` is a button inside that page the app presses once it appears, so the sub tab opens on one view of the tool.
   `status` names a file in assets/ that draws an app panel above the tool (the file status on Data upload).
   `admin: true` shows the sub tab to admins only.
   `page` is a tool page that lives in this app (a folder here), shown in a frame the same way as `legacy`.
   `panels` draws app panels (files in assets/) on a page of their own; `any` shows the sub tab to whoever has one of those tools.
   When a tool is rebuilt, replace `legacy` with `module` (a file in tools/ that draws the sub tab). */
export const TABS = [
  { id: "transactions", name: "Warehouse transactions", blurb: "Tasks by day, type and hour", subs: [
    { id: "transactions", key: "transactions", name: "Warehouse transactions", legacy: "transactions/", desc: "Tasks by day, type and hour from the warehouse task export." },
    { id: "release-times", key: "release", name: "Task release times", legacy: "release-times/", desc: "When work is released and confirmed, by functional area, hour, weekday and shift, to line staffing up with the work." }
  ] },
  { id: "trends", name: "Trends", blurb: "Warehouse transaction trends", subs: [
    { id: "trends", key: "transactions", name: "Trends", legacy: "transactions/", open: '#views button[data-v="trends"]', desc: "The Trends view of Warehouse transactions: lines, units and lines per hour by day or by month." }
  ] },
  { id: "inbound", name: "Inbound", blurb: "Receiving, the inbound flow, non-conforming inbounds and labels", subs: [
    { id: "flow", key: "inflow", name: "Inbound flow", legacy: "inbound-flow/", desc: "Every inbound delivery received as a load, with its pallets, the putaway task of each one and how far the putaway is." },
    { id: "dock", key: "dock", name: "Receiving dock board", legacy: "dock-board/", desc: "Trucks at the dock, door status and notices." },
    { id: "exceptions", key: "inbound", name: "Non-conforming inbound", legacy: "nci-inbound/", desc: "Raise and work problem inbounds, and save the over, short and damage sheet, hold notice and hold label." },
    { id: "labels", key: "labels", name: "Pallet and box labels", legacy: "labels/", desc: "Labels for received pallets and their boxes, from the SAP exports." },
    { id: "pick-labels", key: "picklabels", name: "Pick task labels", legacy: "pick-labels/", desc: "One label per pick task, from the Pulls and task exports." }
  ] },
  { id: "inventory", name: "Inventory", blurb: "Stock on hand, differences, part numbers and counts", subs: [
    { id: "dashboard", key: "dashboard", name: "Inventory dashboard", legacy: "dashboard/", desc: "One page adding up differences, audits, consolidation, actions, stock on hand and cycle counts." },
    { id: "view", key: "invview", name: "Inventory view", legacy: "inventory-view/", desc: "Stock on hand by location, the daily empty bin check, the warehouse map and the opportunities." },
    { id: "differences", key: "differences", name: "Inventory differences", legacy: "inventory-differences/", desc: "Short and over picks from the warehouse task export, kept as a running list." },
    { id: "parts", key: "parts", name: "Part number lookup", legacy: "parts/", desc: "Search the customer part number report." },
    { id: "resolution", key: "cyclecount", name: "Cycle count resolution", legacy: "cycle-counts/", desc: "First pass accuracy, recounts and how variances end." },
    { id: "requests", key: "countreq", name: "Cycle count requests", legacy: "count-requests/", desc: "Ask for a count and follow it to the result." },
    { id: "location-count", key: "loccount", name: "Location count", legacy: "location-count/", desc: "Count by location: sheets with only the locations, enter what was found, issues against the system." },
    { id: "wall-to-wall", key: "w2w", name: "Wall to wall inventory", legacy: "wall-to-wall/", desc: "Full physical inventory: count sheets, control center and close out." },
    { id: "count-control", key: "w2wctl", name: "Wall to wall count control", page: "w2w-control/", desc: "The control book beside the SAP count: progress, value, variances, reconciliation, Lenovo’s open actions and the audit file. CEVA White Collar and admins only." },
    { id: "posting-changes", key: "postchg", name: "Posting change value", page: "posting-changes/", desc: "The two lines of each SAP posting change matched: who made it, its value and what it did to available, blocked and quality stock, with trends over time. CEVA White Collar and admins only." }
  ] },
  { id: "location", name: "Location maintenance", blurb: "Consolidating handling units", subs: [
    { id: "consolidation", key: "consolidation", name: "HU consolidation", legacy: "consolidation/", desc: "SKUs that can go into fewer handling units, with move sheets." }
  ] },
  { id: "quality", name: "Quality", blurb: "Actions, audits and training", subs: [
    { id: "actions", key: "tracker", name: "Action tracker", legacy: "action-tracker/", desc: "Inventory actions, owners and due dates." },
    { id: "putaway", key: "putaway", name: "Putaway audit", legacy: "putaway-audit/", desc: "Audit putaways from the goods receipt zone and record errors by associate." },
    { id: "picking", key: "picking", name: "Picking audit", legacy: "picking-audit/", desc: "Audit picks out of storage bins and record variances by associate." },
    { id: "moves", key: "moves", name: "Bin to bin move audit", legacy: "move-audit/", desc: "Audit moves from one bin to another and record errors by associate." },
    { id: "training", key: "training", name: "Training documents", legacy: "training-docs/", desc: "The training library, with versions." }
  ] },
  { id: "people", name: "People", blurb: "The rewards board and overtime", subs: [
    { id: "rewards", key: "rewards", name: "Rewards board", legacy: "rewards/", desc: "Points for taking part in logged activities, leaderboard and badges." },
    { id: "overtime", key: "overtime", name: "Overtime tracker", legacy: "overtime/", desc: "Weekly overtime hours for billing, from the Kronos export." }
  ] },
  { id: "data", name: "Data uploads", blurb: "Load the SAP data and see what is loaded", subs: [
    { id: "upload", key: "data", name: "Data upload", legacy: "data/", status: "data-status.js", desc: "Load SAP exports once for every tool and see what is loaded." }
  ] },
  { id: "admin", name: "Admin", blurb: "Sign-in, people, user groups and templates", subs: [
    { id: "access", key: null, name: "Access and user groups", legacy: "access/", desc: "Your access per tool. Admins approve requests and manage people and groups." },
    { id: "files", key: null, any: ["data", "w2wctl"], name: "File status", desc: "Every file the tools need, when it was last loaded and which ones need a new load.", panels: [
      { file: "data-status.js", key: "data", title: "SAP files for the daily tools" },
      { file: "w2w-status.js", key: "w2wctl", title: "Wall to wall count control" }
    ] },
    { id: "system-check", key: null, admin: true, name: "System check", legacy: "system-check/", desc: "Tests the rules, access, data and size behind every tool and lists what to do next." },
    { id: "templates", key: null, name: "Templates", desc: "Blank CEVA templates to download, fill in and save as your own copy.", files: [
      { name: "8D report (Word)", file: "templates/CEVA_8D_Report_Template.docx" },
      { name: "8D report (Excel)", file: "templates/CEVA_8D_Report_Template.xlsx" },
      { name: "Action plan (Word)", file: "templates/CEVA_Action_Plan_Template.docx" },
      { name: "Inventory action tracker (Excel)", file: "templates/CEVA_Inventory_Action_Tracker.xlsx" },
      { name: "Weekly staff meeting 4 Block (PowerPoint)", file: "templates/CEVA_Weekly_Staff_Meeting_4_Block.pptx" }
    ] }
  ] }
];
