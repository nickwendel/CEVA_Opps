# CEVA Ops

One web app for the site tools, with tabs in place of separate pages. It uses the same Firebase project as the current
CEVA tools (`ceva-tools`), so the sign-in, the user groups and every saved record are the same. Nothing is copied or moved.

The repository is public. Never commit site data, names or exports here; data lives in Firestore behind sign-in.

## How it is built

- `index.html` is the frame: sign-in, the tab bar, the sub tabs.
- `assets/app.js` handles sign-in, reads the person's access once per visit and draws the tabs they may see.
- `assets/access.js` holds the user group rules (none, view, edit, full per tool). Keep it in step with the current tools.
- `assets/tabs.js` lists the tabs and sub tabs. A sub tab with `legacy` shows the tool's page from the current tools site in a
  frame that fills the working area, so the person works in the tool without leaving the app. Both sites share one web
  address, so the tool is already signed in. The app hides the tool's own logo and Sign out button, and keeps the last four
  tools loaded so going back to one does not read its data again.
  When a tool is rebuilt inside the app, give it `module` (a file in `tools/` that exports `render(host, ctx)`) instead.
- `assets/data-status.js` draws the file status above the Data upload tool: one card per file the tools need (SAP warehouse
  task, stock, storage bin and physical inventory exports), with when it was last loaded, by whom and from which file.
  A file loaded more than 24 hours ago shows as Aging. It follows four single documents, never a whole collection.
- `w2w-control/` is the wall to wall count control (Inventory tab): CEVA's control book beside the SAP count, with progress,
  value, variances, reconciliation, Lenovo's open actions and the audit file. It lives only in this app, is open to the CEVA
  White Collar group and admins only (`ONLY` in `assets/access.js`, and the same check in the security rules), and saves to
  the `w2wc` collection. It holds two warehouses (US04 components, US06 finished goods), each with its own baseline, counts and sign-offs, and prints a 4 x 2 inch counted label per handling unit and location. A sub tab with `page` shows a page of this repository in a frame. `w2w-control/index.html` is built:
  change the files in `w2w-control/source/` and run `node w2w-control/source/build.js hosted .`.
- `posting-changes/` is Posting change value (Inventory tab): it reads the SAP posting change export (the warehouse task list
  with the Stock Type column), matches the two lines of each posting change, prices it with the unit cost and shows who made
  it and what it did to available, blocked and quality stock, with trend charts, a list by user, the full log and the stock
  put on hold and later released. It lives only in this app, is open to the CEVA White Collar group and admins only, and
  saves to the `postchg` collection (a new export replaces the saved one). `posting-changes/index.html` is built: change the
  files in `posting-changes/source/` and run `node posting-changes/source/build.js hosted .`.
- `assets/w2w-status.js` draws that tool's file cards on Admin, File status, beside the daily files. A sub tab with `panels`
  shows app panels on a page of their own.
- `assets/app.css` is the shared look: the standard dark look of the CEVA tools.
- No build step. GitHub Pages serves the repository as it is.

Links look like `#/inventory/differences`, so any screen can be bookmarked or sent.

## Phases

1. Frame: sign-in, user groups, tabs, every tab showing its tool in place (done).
2. Data upload with the status page, shared loader, charts, Overview.
3. Read mostly tools: transactions, differences, inventory view, cycle count resolution, part numbers, overtime.
4. Working tools: audits, HU consolidation, count requests, action tracker, wall to wall.
5. Live boards and the rest: dock board, inbound exceptions, rewards, training, access.
6. Switch: the current pages forward to the matching tab.

## Turn on the site

Repository Settings > Pages > Source "Deploy from a branch", branch `main`, folder `/ (root)`.
The app is then at https://nickwendel.github.io/CEVA_Opps/.
