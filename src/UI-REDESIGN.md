# UI redesign notes

New files (all in `public/`): `ui.css` (design system, replaces `app.css` + Bootstrap), `theme.js` (appearance engine, loaded in `<head>`), `shell.js` (sidebar/tabs, Approvals inbox, pagination, appearance panel).
Edited: `index.html`, `sw.js`, and small hooks in `app.js` (new `tbl()` markup, header, `Workspace.mount()`, `WS` data capture for Approvals). No server changes.

- **Layout**: sidebar sections (Overview, Approvals, Dispatch, Finance, Fleet & people, Network, Reports, Settings, Account) with one panel shown at a time via tabs. Mobile: drawer + bottom bar.
- **Maker / checker**: Maker|Checker switch in the top bar, Approvals inbox (To review, My submissions, All pending, Recently decided), maker/checker chips, self-approval locked, approval trail drawer, "Your duties" card. The server rule (recorder cannot approve) is unchanged.
- **Pagination**: every table and long list (fee receivables, trips, users, applications, notifications, ...) is paginated with filter, page numbers and rows-per-page; tables scroll inside their panel; below 40rem tables become stacked cards (5 per page).
- **Appearance panel**: theme, accent colour, 7 fonts, text size 80-140%, density, shape (square/soft/round/pill), content width, rows per page, high contrast; saved per device.
