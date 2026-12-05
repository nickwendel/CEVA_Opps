# CEVA Ops

One web app for the site tools, with tabs in place of separate pages. It uses the same Firebase project as the current
CEVA tools (`ceva-tools`), so the sign-in, the user groups and every saved record are the same. Nothing is copied or moved.

The repository is public. Never commit site data, names or exports here; data lives in Firestore behind sign-in.

## How it is built

- `index.html` is the frame: sign-in, the tab bar, the sub tabs.
- `assets/app.js` handles sign-in, reads the person's access once per visit and draws the tabs they may see.
- `assets/access.js` holds the user group rules (none, view, edit, full per tool). Keep it in step with the current tools.
- `assets/tabs.js` lists the tabs and sub tabs. A sub tab with `legacy` opens the tool in the current tools site.
  When a tool is moved into the app, give it `module` (a file in `tools/` that exports `render(main, ctx)`) instead.
- `assets/app.css` is the shared look: CEVA Blue, CEVA Red as a marker, white, Arial.
- No build step. GitHub Pages serves the repository as it is.

Links look like `#/inventory/differences`, so any screen can be bookmarked or sent.

## Phases

1. Frame: sign-in, user groups, tabs, every sub tab opening the current tool (this phase).
2. Data upload with the status page, shared loader, charts, Overview.
3. Read mostly tools: transactions, differences, inventory view, cycle count resolution, part numbers, overtime.
4. Working tools: audits, HU consolidation, count requests, action tracker, wall to wall.
5. Live boards and the rest: dock board, inbound exceptions, rewards, training, access.
6. Switch: the current pages forward to the matching tab.

## Turn on the site

Repository Settings > Pages > Source "Deploy from a branch", branch `main`, folder `/ (root)`.
The app is then at https://nickwendel.github.io/ceva_opps/.
