/* Workspace shell: navigation, sections/tabs, maker–checker approvals,
   appearance panel and pagination. Loaded before app.js; it only touches
   app.js globals (U, act, tbl, escapeHtml, ...) lazily, at call time. */
(() => {
  'use strict';
  const $id = id => document.getElementById(id);
  const getU = () => (typeof U !== 'undefined' ? U : undefined);
  const esc = v => (typeof escapeHtml === 'function' ? escapeHtml(v) : String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])));
  const el = (tag, cls, html) => { const n = document.createElement(tag); if (cls) n.className = cls; if (html != null) n.innerHTML = html; return n; };
  const prefs = () => window.TransportPrefs.get();
  const store = {
    get(k, d = '') { try { return localStorage.getItem(k) ?? d; } catch { return d; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch { /* ignore */ } },
    sget(k, d = '') { try { return sessionStorage.getItem(k) ?? d; } catch { return d; } },
    sset(k, v) { try { sessionStorage.setItem(k, v); } catch { /* ignore */ } }
  };

  /* ------------------------------------------------------------------ icons */
  const ICONS = {
    home: '<path d="m3 11 9-8 9 8"/><path d="M5 10v10h5v-6h4v6h5V10"/>',
    shield: '<path d="M12 3 4 6v6c0 4.5 3.2 7.8 8 9 4.8-1.2 8-4.5 8-9V6z"/><path d="m9 12 2 2 4-4"/>',
    bus: '<rect x="4" y="3" width="16" height="14" rx="3"/><path d="M4 11h16"/><circle cx="8" cy="19.5" r="1.5"/><circle cx="16" cy="19.5" r="1.5"/>',
    wallet: '<path d="M4 7a2 2 0 0 1 2-2h12v4"/><path d="M4 7v10a2 2 0 0 0 2 2h14V9H6a2 2 0 0 1-2-2z"/><circle cx="16" cy="14" r="1"/>',
    users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c0-3.6 2.9-6 6.5-6s6.5 2.4 6.5 6"/><path d="M16 4.6a3.5 3.5 0 0 1 0 6.8M18 14.3c2.2.7 3.5 2.6 3.5 5.7"/>',
    map: '<path d="M9 4 3 6v14l6-2 6 2 6-2V4l-6 2z"/><path d="M9 4v14M15 6v14"/>',
    chart: '<path d="M4 20V4"/><path d="M4 20h16"/><path d="M8 16v-5M12 16V8M16 16v-8"/>',
    sliders: '<path d="M4 6h8M18 6h2M4 12h2M10 12h10M4 18h12M20 18h0"/><circle cx="15" cy="6" r="2"/><circle cx="8" cy="12" r="2"/><circle cx="18" cy="18" r="2"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 3.6-7 8-7s8 3 8 7"/>',
    bell: '<path d="M6 16v-5a6 6 0 0 1 12 0v5l2 2H4z"/><path d="M10 21h4"/>',
    menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
    search: '<circle cx="11" cy="11" r="6.5"/><path d="m20 20-4.2-4.2"/>',
    palette: '<path d="M12 3a9 9 0 1 0 0 18c1.2 0 1.8-.8 1.8-1.7 0-1.4-1-1.6-1-2.8 0-1 .8-1.7 1.9-1.7H17a4 4 0 0 0 4-4C21 6.7 17 3 12 3z"/><circle cx="7.5" cy="11" r="1"/><circle cx="10" cy="7" r="1"/><circle cx="15" cy="7" r="1"/>',
    refresh: '<path d="M20 11a8 8 0 0 0-14-4L4 9"/><path d="M4 4v5h5"/><path d="M4 13a8 8 0 0 0 14 4l2-2"/><path d="M20 20v-5h-5"/>',
    logout: '<path d="M9 4H5a1 1 0 0 0-1 1v14a1 1 0 0 0 1 1h4"/><path d="m16 8 4 4-4 4M20 12H9"/>',
    left: '<path d="m14 6-6 6 6 6"/>',
    x: '<path d="m6 6 12 12M18 6 6 18"/>',
    lock: '<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
    maker: '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="m13.5 6.5 4 4"/>',
    checker: '<circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    file: '<path d="M7 3h7l5 5v13H7z"/><path d="M14 3v5h5"/>',
    alert: '<path d="M12 3 2.5 20h19z"/><path d="M12 10v4M12 17.2h0"/>',
    ticket: '<path d="M3 9a2 2 0 0 0 0 6v3h18v-3a2 2 0 0 1 0-6V6H3z"/><path d="M13 6v12" stroke-dasharray="2 2"/>',
    clipboard: '<rect x="6" y="4" width="12" height="17" rx="2"/><path d="M9 4h6v3H9zM9 12h6M9 16h4"/>',
    arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
    coin: '<circle cx="12" cy="12" r="9"/><path d="M14.5 9a3 3 0 0 0-5 1.5c0 3 5 1.5 5 4.5a3 3 0 0 1-5 1.5M12 6.5v1.5M12 16v1.5"/>',
    calendar: '<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M9 3v4M15 3v4"/>',
    car: '<path d="M5 16V11l2-5h10l2 5v5"/><path d="M3 16h18v3H3z"/><circle cx="8" cy="16" r="0.5"/><circle cx="16" cy="16" r="0.5"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    id: '<rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="9" cy="11" r="2"/><path d="M6 16c.5-1.5 1.7-2 3-2s2.5.5 3 2M15 10h3M15 14h3"/>',
    dots: '<circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/>'
  };
  const ic = (name, cls = '') => `<svg class="ic ${cls}" viewBox="0 0 24 24" aria-hidden="true" focusable="false">${ICONS[name] || ICONS.dots}</svg>`;

  /* -------------------------------------------------------------- pagination */
  const Pager = (() => {
    const HEADER_LABELS = { ref: 'Ref', id: 'ID', dep_at: 'Departure', reg: 'Reg.', st: 'Start', en: 'End', dow: 'Day', due_at: 'Due', msg: 'Message', at: 'When', created: 'Created', created_at: 'Created', updated_at: 'Updated', docs_ok: 'Docs OK', start_at: 'From', end_at: 'Until', expires_on: 'Expires', route_id: 'Route', amount_pesewas: 'Amount (pesewas)', response_status: 'Response', payment_status: 'Payment', transaction_id: 'Transaction', queuedSeats: 'Queued seats', eligibleFreeSeats: 'Free seats', expectedSeats: 'Expected seats', oldestWaitMin: 'Oldest wait (min)' };
    const humanize = text => {
      const t = String(text || '').trim();
      if (!t) return t;
      if (HEADER_LABELS[t]) return HEADER_LABELS[t];
      if (!/^[A-Za-z0-9_]+$/.test(t)) return t;
      const spaced = t.replace(/_/g, ' ').replace(/([a-z])([A-Z])/g, '$1 $2').toLowerCase();
      return spaced.charAt(0).toUpperCase() + spaced.slice(1);
    };
    const mobile = matchMedia('(max-width: 40rem)');
    const effSize = () => mobile.matches ? Math.min(prefs().rows, 5) : prefs().rows;
    const pageCount = (n, size) => Math.max(1, Math.ceil(n / size));
    const pageButtons = (page, pages) => {
      const set = new Set([1, pages, page - 1, page, page + 1]);
      const list = [...set].filter(n => n >= 1 && n <= pages).sort((a, b) => a - b), out = [];
      list.forEach((n, i) => { if (i && n - list[i - 1] > 1) out.push('gap'); out.push(n); });
      return out;
    };
    const navHTML = (page, pages) => {
      const b = (label, target, extra = '', disabled = false) => `<button type="button" class="pg-btn" data-pg="${target}" ${disabled ? 'disabled' : ''} ${extra}>${label}</button>`;
      return `<nav class="pg-nav" aria-label="Pagination">${b('«', 1, 'aria-label="First page"', page === 1)}${b('‹', page - 1, 'aria-label="Previous page"', page === 1)}${pageButtons(page, pages).map(n => n === 'gap' ? '<span class="pg-gap" aria-hidden="true">…</span>' : b(n, n, n === page ? 'aria-current="page"' : `aria-label="Page ${n}"`)).join('')}${b('›', page + 1, 'aria-label="Next page"', page === pages)}${b('»', pages, 'aria-label="Last page"', page === pages)}</nav>`;
    };
    const sizeHTML = size => `<label class="pg-size"><span>Rows per page</span><select aria-label="Rows per page">${window.TransportPrefs.CHOICES.rows.map(n => `<option value="${n}" ${n === size ? 'selected' : ''}>${n}</option>`).join('')}</select></label>`;
    const wirePager = (host, onPage) => {
      host.addEventListener('click', e => { const b = e.target.closest('[data-pg]'); if (b && !b.disabled) onPage(Number(b.dataset.pg)); });
      host.addEventListener('change', e => { if (e.target.matches('.pg-size select')) window.TransportPrefs.set({ rows: Number(e.target.value) }); });
    };

    /* ---- tables */
    const refreshTable = shell => {
      const st = shell._pg; if (!st) return;
      const table = shell.querySelector('table'), body = table.tBodies[0];
      const rows = body ? [...body.rows] : [];
      const q = st.q.trim().toLocaleLowerCase();
      const size = effSize();
      const matches = rows.filter(r => !r.hidden && (!q || r.textContent.toLocaleLowerCase().includes(q)));
      const pages = pageCount(matches.length, size);
      st.page = Math.min(Math.max(1, st.page), pages);
      const first = (st.page - 1) * size, last = Math.min(first + size, matches.length);
      const visible = new Set(matches.slice(first, last));
      rows.forEach(r => r.classList.toggle('pg-off', !visible.has(r)));
      const total = rows.filter(r => !r.hidden).length;
      const empty = shell.querySelector('.data-table-empty');
      shell.querySelector('.data-table-count').textContent = matches.length ? `Showing ${first + 1}–${last} of ${matches.length}${q && total !== matches.length ? ` (filtered from ${total})` : ''}` : (rows.length ? 'No matching records' : 'No records');
      empty.hidden = matches.length > 0 && rows.length > 0;
      empty.textContent = rows.length ? 'No records match this filter.' : 'Nothing to show here yet.';
      shell.querySelector('.data-table-scroll').hidden = !matches.length;
      shell.querySelector('.data-table-search').hidden = total <= 6;
      shell.querySelector('.dt-toolbar').hidden = !rows.length;
      const pager = shell.querySelector('.dt-pager');
      pager.hidden = matches.length <= Math.min(...window.TransportPrefs.CHOICES.rows) ;
      pager.innerHTML = sizeHTML(prefs().rows) + (pages > 1 ? navHTML(st.page, pages) : '');
    };
    const enhanceTable = table => {
      if (table.dataset.pg || table.closest('dialog')) return;
      table.dataset.pg = '1';
      table.classList.add('table');
      const labels = [...(table.tHead?.rows[0]?.cells || [])].map(th => { th.textContent = humanize(th.textContent) || ''; return th.textContent || 'Actions'; });
      [...(table.tBodies[0]?.rows || [])].forEach(r => [...r.cells].forEach((td, i) => { if (labels[i] && !td.dataset.label) td.dataset.label = labels[i]; }));
      [...(table.tHead?.rows[0]?.cells || [])].forEach(th => { if (!th.textContent) th.textContent = 'Actions'; });
      let shell = table.closest('.data-table-shell'), scroll = table.closest('.data-table-scroll');
      if (!shell) {
        shell = el('div', 'data-table-shell'); scroll = el('div', 'data-table-scroll');
        table.replaceWith(shell); scroll.append(table); shell.append(scroll);
      } else if (!scroll) { scroll = el('div', 'data-table-scroll'); table.replaceWith(scroll); scroll.append(table); }
      if (shell._pg) return;
      shell.dataset.tableReady = 'true';
      shell._pg = { page: 1, q: '' };
      shell.prepend(el('div', 'dt-toolbar', `<span class="data-table-count" aria-live="polite"></span><label class="data-table-search">${ic('search')}<span class="visually-hidden">Filter records</span><input type="search" class="form-control" placeholder="Filter records" autocomplete="off"></label>`));
      shell.append(el('p', 'data-table-empty'), el('div', 'dt-pager'));
      shell.querySelector('.data-table-search input').addEventListener('input', e => { shell._pg.q = e.target.value; shell._pg.page = 1; refreshTable(shell); });
      wirePager(shell.querySelector('.dt-pager'), p => { shell._pg.page = p; refreshTable(shell); shell.scrollIntoView({ block: 'nearest', behavior: 'auto' }); });
      refreshTable(shell);
    };

    /* ---- generic lists (notification rows, sibling runs of cards) */
    const refreshList = host => {
      const st = host._pg, list = st.list, size = effSize();
      const items = [...list.children].filter(c => c.matches(st.sel));
      const pages = pageCount(items.length, size);
      st.page = Math.min(Math.max(1, st.page), pages);
      const first = (st.page - 1) * size;
      items.forEach((it, i) => it.classList.toggle('pg-off', i < first || i >= first + size));
      const nav = host.querySelector('.dt-pager');
      nav.hidden = items.length <= Math.min(...window.TransportPrefs.CHOICES.rows);
      nav.innerHTML = `<span class="data-table-count">Showing ${Math.min(first + 1, items.length)}–${Math.min(first + size, items.length)} of ${items.length}</span>${sizeHTML(prefs().rows)}${pages > 1 ? navHTML(st.page, pages) : ''}`;
    };
    const enhanceList = (list, sel) => {
      if (list.dataset.pgList) return;
      list.dataset.pgList = '1';
      const host = el('div', 'pg-list-shell'); list.replaceWith(host); host.append(list, el('div', 'dt-pager'));
      host._pg = { page: 1, list, sel };
      wirePager(host.querySelector('.dt-pager'), p => { host._pg.page = p; refreshList(host); host.scrollIntoView({ block: 'nearest' }); });
      refreshList(host);
    };
    const RUN_SELECTORS = ['.fare-setting', '.small:not(.text-muted)', '.notification-row'];
    const wrapRuns = root => {
      const RUN_MIN = 6;
      root.querySelectorAll('.notifications-list').forEach(list => enhanceList(list, '.notification-row'));
      const parents = new Set(); root.querySelectorAll(RUN_SELECTORS.join(',')).forEach(n => { if (n.parentElement && !n.parentElement.dataset.pgList && !n.parentElement.closest('[data-pg-list]')) parents.add(n.parentElement); });
      parents.forEach(parent => {
        for (const sel of RUN_SELECTORS) {
          const kids = [...parent.children]; let run = [];
          const flush = () => {
            if (run.length >= RUN_MIN) {
              const wrap = el('div', 'pg-list'); run[0].before(wrap); run.forEach(n => wrap.append(n)); enhanceList(wrap, sel);
            }
            run = [];
          };
          kids.forEach(k => { if (k.matches(sel) && !k.closest('.pg-list')) run.push(k); else flush(); });
          flush();
        }
      });
    };

    const scan = (root = $id('app')) => {
      if (!root) return;
      root.querySelectorAll('table').forEach(enhanceTable);
      wrapRuns(root);
    };
    const all = () => document.querySelectorAll('.data-table-shell').forEach(s => s._pg && refreshTable(s));
    const allLists = () => document.querySelectorAll('.pg-list-shell').forEach(h => h._pg && refreshList(h));
    window.addEventListener('prefs-changed', () => { all(); allLists(); });
    mobile.addEventListener?.('change', () => { all(); allLists(); });

    let scanTimer = 0; const dirty = new Set();
    const observer = new MutationObserver(records => {
      for (const r of records) {
        if (r.type === 'attributes') { const shell = r.target.closest?.('.data-table-shell'); if (shell?._pg) dirty.add(shell); }
        else if ([...r.addedNodes].some(n => n.nodeType === 1)) dirty.add('scan');
      }
      if (!dirty.size || scanTimer) return;
      scanTimer = requestAnimationFrame(() => {
        scanTimer = 0;
        const work = [...dirty]; dirty.clear();
        if (work.includes('scan')) scan();
        work.forEach(w => { if (w !== 'scan') refreshTable(w); });
      });
    });
    const start = () => { const app = $id('app'); if (app) observer.observe(app, { childList: true, subtree: true, attributes: true, attributeFilter: ['hidden'] }); };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
    return { scan, refresh: all, ic };
  })();
  window.Pager = Pager;

  /* ----------------------------------------------------------- permissions */
  const CHECKER_PERMS = { 'availability.review': 'Approve or reject time-off requests', 'exclusive.review': 'Approve or reject full-vehicle requests', 'documents.review': 'Verify or reject documents', 'onboarding.review': 'Approve or reject staff applications', 'fees.manage': 'Approve fee waivers and manual settlements', 'trips.settle': 'Confirm trips and release payouts' };
  const MAKER_PERMS = { 'fees.manage': 'Record fee waivers and manual settlements', 'fees.settle': 'Record fee settlement payments', 'accounting.expense': 'Record or reverse accounting expenses', 'routes.manage': 'Create routes and change fares', 'stations.manage': 'Add terminals and station locations', 'vehicles.create': 'Register vehicles', 'vehicles.update': 'Edit or transfer vehicles', 'users.update': 'Edit users', 'onboarding.invite': 'Create staff invitations', 'trips.create': 'Create trips', 'bookings.assign': 'Assign or override bookings', 'bookings.manage': 'Mark no-shows and adjust bookings', 'config.manage': 'Change configuration', 'payouts.manage': 'Check or retry payouts' };
  const can = perm => { const u = getU(); return !!u && (u.role === 'admin' || !!(u.permissions || window.WS?.d?.userPermissions || {})[perm]); };
  const duties = () => ({ maker: Object.keys(MAKER_PERMS).filter(can), checker: Object.keys(CHECKER_PERMS).filter(can) });
  const isStaff = () => ['admin', 'manager', 'accountant'].includes(getU()?.role);

  let duty = store.get('ct-duty', '');
  const currentDuty = () => {
    const d = duties();
    if (duty === 'maker' && d.maker.length) return 'maker';
    if (duty === 'checker' && d.checker.length) return 'checker';
    return d.checker.length && !d.maker.length ? 'checker' : (d.maker.length ? 'maker' : 'checker');
  };
  const setDuty = value => { duty = value; store.set('ct-duty', value); store.sset('ct-appr-tab', ''); document.body.dataset.duty = currentDuty(); Workspace.refreshChrome(); const t = Workspace.state.route; if (t.view === 'approvals' || t.view === 'overview') Workspace.rebuildSynthetic(); };

  /* ------------------------------------------------------------ configuration */
  const STAFF = [
    { id: 'overview', label: 'Overview', icon: 'home', group: 'Work', title: 'Overview', desc: 'What needs you today, at a glance.' },
    { id: 'approvals', label: 'Approvals', icon: 'shield', group: 'Work', title: 'Approvals', desc: 'Maker–checker inbox: submit as a maker, review as a checker.', synthetic: true },
    { id: 'dispatch', label: 'Dispatch', icon: 'bus', group: 'Work', title: 'Dispatch & trips', desc: 'Queue, trips, schedules and ride requests.', match: /^(⚠ )?(Surge|Queue|Active trips|Create trip|Driver schedules|Ride requests|No-show|Availability requests|Full-vehicle)/i },
    { id: 'finance', label: 'Finance', icon: 'wallet', group: 'Money', title: 'Finance', desc: 'Receivables, settlements, payouts and the ledger.', match: /(fee receivables|awaiting settlement|payouts|Fees & charges|Fee payer|Daily fee|Accounting|Failed driver)/i },
    { id: 'people', label: 'Fleet & people', icon: 'users', group: 'Setup', title: 'Fleet & people', desc: 'Users, vehicles, documents, invitations and access.', match: /(Users|Vehicles|Documents to review|Manually onboard|Staff invitations|Access rights)/i },
    { id: 'network', label: 'Network', icon: 'map', group: 'Setup', title: 'Network', desc: 'Tenants, terminals, routes and fares.', match: /(Tenant|terminal|Terminals|Organization|routes|Published routes|Station coordinates)/i },
    { id: 'reports', label: 'Reports & audit', icon: 'chart', group: 'Insight', title: 'Reports & audit', desc: 'Charts, exports and the audit trail.', match: /(Reports|Audit)/i },
    { id: 'settings', label: 'Settings', icon: 'sliders', group: 'System', title: 'Settings', desc: 'Configuration, providers and platform health.', match: /(System health|API settings|Passenger OTP|Configuration)/i },
    { id: 'account', label: 'Account', icon: 'user', group: 'System', title: 'Account', desc: 'Your duties, PIN, notifications and appearance.', match: /(My PIN|Notifications|My data)/i, synthetic: true }
  ];
  const CONFIG = {
    admin: STAFF, manager: STAFF, accountant: STAFF,
    driver: [
      { id: 'overview', label: 'Overview', icon: 'home', group: 'Drive', title: 'Overview', desc: 'Your trips, queue and vehicle readiness.', match: /^(My trips|Next in queue)/i },
      { id: 'fees', label: 'Fees', icon: 'wallet', group: 'Drive', title: 'Fees', desc: 'Balances owed and payment history.', match: /^Fees owed/i },
      { id: 'schedule', label: 'Schedule', icon: 'calendar', group: 'Drive', title: 'Schedule & time off', desc: 'Weekly availability and time-off requests.', match: /^Weekly schedule/i },
      { id: 'profile', label: 'Vehicles & docs', icon: 'car', group: 'Drive', title: 'Vehicles & documents', desc: 'Onboarding status, vehicles and documents.', match: /^(Onboarding|Vehicles)/i },
      { id: 'account', label: 'Account', icon: 'user', group: 'System', title: 'Account', desc: 'Notifications, privacy and appearance.', match: /(Notifications|My data)/i, synthetic: true }
    ],
    porter: [
      { id: 'checkin', label: 'Check-in', icon: 'checker', group: 'Station', title: 'Boarding check-in', desc: 'Confirm assigned passengers as they board.', match: /^Active boarding/i },
      { id: 'account', label: 'Account', icon: 'user', group: 'System', title: 'Account', desc: 'Notifications, privacy and appearance.', match: /(Notifications|My data)/i, synthetic: true }
    ],
    passenger: [
      { id: 'book', label: 'Book a ride', icon: 'ticket', group: 'Travel', title: 'Book a ride', desc: 'Pick a route and time, then pay to join the queue.', match: /^Book a ride/i },
      { id: 'group', label: 'Group travel', icon: 'users', group: 'Travel', title: 'Group travel', desc: 'Request a dedicated vehicle for your group.', match: /^Group travel/i },
      { id: 'history', label: 'My rides', icon: 'clock', group: 'Travel', title: 'My rides', desc: 'Activity summary and past rides.', match: /^Ride history/i },
      { id: 'updates', label: 'Updates', icon: 'bell', group: 'System', title: 'Updates', desc: 'Messages about your rides.', match: /^Notifications/i },
      { id: 'account', label: 'Account', icon: 'user', group: 'System', title: 'Account', desc: 'Privacy, data and appearance.', match: /^My data/i, synthetic: true }
    ]
  };
  const SHORT = [[/^(⚠ )?Surge/i, 'Surge'], [/^Queue/, 'Queue'], [/^Active trips/, 'Active trips'], [/^Create trip/, 'New trip'], [/^Driver schedules/, 'Schedules'], [/^Ride requests/, 'Requests & history'], [/^No-show/, 'No-shows'], [/^Availability requests/, 'Availability'], [/^Full-vehicle/, 'Full-vehicle'], [/^Station fee receivables/, 'Fee receivables'], [/^Trips awaiting/, 'Settlements'], [/^Payments & driver payouts/, 'Payouts'], [/^Failed driver/, 'Failed payouts'], [/^Fees & charges/, 'Fees & charges'], [/^Fee payer/, 'Fee shares'], [/^Daily fee/, 'Daily settlements'], [/^Accounting/, 'Ledger'], [/^Users & access/, 'Users & access'], [/^Users in/, 'Users'], [/^Vehicles in/, 'Vehicles'], [/^Documents to review/, 'Documents'], [/^Manually onboard/, 'Onboard driver'], [/^Staff invitations/, 'Invitations'], [/^Access rights/, 'Access rights'], [/^Tenant, terminal/, 'New tenant'], [/^Tenant stations/, 'Terminals'], [/^Tenant terminals/, 'Terminals'], [/^Organizations?, routes|^Organization routes/, 'Routes & fares'], [/^Published routes/, 'Published routes'], [/^Station coordinates/, 'Coordinates'], [/^Reports/, 'Reports'], [/^Audit/, 'Audit log'], [/^System health/, 'System health'], [/^API settings/, 'API settings'], [/^Passenger OTP/, 'OTP & identity'], [/^Configuration/, 'Configuration'], [/^My PIN/, 'PIN'], [/^Notifications/, 'Notifications'], [/^My data/, 'Privacy & data'], [/^Weekly schedule/, 'Schedule'], [/^Onboarding/, 'Onboarding'], [/^Vehicles & documents/, 'Vehicles & docs'], [/^My trips/, 'My trips'], [/^Next in queue/, 'Queue'], [/^Fees owed/, 'Fees owed']];
  const shortLabel = t => { const f = SHORT.find(([re]) => re.test(t)); return f ? f[1] : (t.length > 24 ? t.slice(0, 22) + '…' : t); };
  const slug = s => String(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 32);

  /* ---------------------------------------------------------------- workspace */
  const state = { views: [], route: { view: '', tab: '' }, tabs: new Map(), scroll: new Map(), host: null, built: false };
  const parseHash = () => { const m = location.hash.match(/^#\/([\w-]+)(?:\/([\w-]+))?/); return { view: m?.[1] || '', tab: m?.[2] || '' }; };
  const roleLabels = { admin: 'Platform administrator', manager: 'Operations manager', accountant: 'Accountant', driver: 'Driver', porter: 'Porter', passenger: 'Passenger' };

  const Workspace = {
    state,
    headerHTML() {
      const u = getU() || {}, initials = String(u.name || '?').trim().split(/\s+/).slice(0, 2).map(w => w[0]).join('').toUpperCase();
      const dutySwitch = isStaff() ? `<div class="duty-switch" role="group" aria-label="Working as"><button type="button" data-duty="maker" data-ws="duty" aria-pressed="false" title="Maker: submit and record"> ${ic('maker')}<span class="btn-label">Maker</span></button><button type="button" data-duty="checker" data-ws="duty" aria-pressed="false" title="Checker: review and approve">${ic('checker')}<span class="btn-label">Checker</span></button></div>` : '';
      return `<button type="button" class="btn btn-secondary btn-icon menu-btn" data-ws="menu" aria-label="Open navigation" aria-controls="nav">${ic('menu')}</button>
      <div class="top-title"><strong id="top-title">Workspace</strong><span><span id="workspace-role"></span> · <span id="workspace-scope"></span> · <time id="workspace-date"></time></span></div>
      <div class="top-actions">${dutySwitch}
        <div class="connection-indicator is-connecting" id="live-status" role="status" aria-label="Syncing updates"><span aria-hidden="true"></span><small id="live-status-label">Syncing updates</small></div>
        <button type="button" class="btn btn-secondary btn-sm" data-ws="refresh" title="Refresh">${ic('refresh')}<span class="btn-label">Refresh</span></button>
        <button type="button" class="btn btn-secondary btn-sm" data-ws="prefs" title="Appearance">${ic('palette')}<span class="btn-label">Appearance</span></button>
        <div class="user-menu"><span class="avatar" aria-hidden="true">${esc(initials)}</span><div class="user-copy"><strong id="who"></strong><span>${esc(roleLabels[u.role] || '')}</span></div></div>
        <button type="button" class="btn btn-secondary btn-sm" data-ws="signout" title="Sign out">${ic('logout')}<span class="btn-label">Sign out</span></button>
      </div>`;
    },

    /* collect cards from the freshly rendered markup and rebuild #app as views */
    mount() {
      const U = getU(), root = $id('app'), cfgViews = CONFIG[U.role];
      if (!cfgViews) { Pager.scan(root); return; }
      const route = parseHash();
      if (state.built && state.route.view) state.scroll.set(state.route.view, root.scrollTop);

      const heads = [...root.querySelectorAll('.portal-hero, .portal-metrics')].filter(n => !n.parentElement.closest('.card'));
      const summary = root.querySelector('.activity-summary');
      const rawCards = [...root.querySelectorAll('.card, details.card')].filter(c => !c.parentElement.closest('.card'));
      if (rawCards.length === 1 && /^Updated Terms/i.test(rawCards[0].textContent.trim())) { root.classList.add('terms-gate'); Pager.scan(root); return; }

      const views = cfgViews.map(v => ({ ...v, panels: [], head: [] }));
      const byId = Object.fromEntries(views.map(v => [v.id, v]));
      const first = views[0];
      const panels = rawCards.map(card => {
        const headNode = card.querySelector(':scope > .card-header, :scope > summary');
        let title = (headNode?.textContent || '').replace(/\s+/g, ' ').trim();
        const body = card.querySelector(':scope > .card-body');
        const panel = el('section', 'panel'); panel.dataset.title = title;
        panel.append(el('header', 'panel-head', `<h2>${esc(title)}</h2>`));
        const bodyNode = el('div', 'panel-body'); while (body?.firstChild) bodyNode.append(body.firstChild); panel.append(bodyNode);
        panel.dataset.extra = [...card.classList].filter(c => !['card', 'page-card', 'admin-foldable'].includes(c)).join(' ');
        return { title, label: shortLabel(title), node: panel, slug: slug(shortLabel(title)) };
      });
      const dest = p => views.find(v => v.match?.test(p.title)) || (U.role === 'passenger' ? byId.book : (byId.settings || first));
      panels.forEach(p => dest(p).panels.push(p));
      // hero / metrics belong to the landing view of each role; summary to "My rides"
      const landing = U.role === 'passenger' ? byId.history : (U.role === 'porter' ? byId.checkin : first);
      heads.forEach(h => landing.head.push(h));
      if (summary) byId.history?.head.unshift(summary);

      state.views = views.filter(v => v.synthetic || v.id === 'overview' || v.panels.length || v.head.length);
      state.views.forEach(v => { v.panels.forEach(p => { p.node.classList.add('panel'); }); });

      // build DOM
      const host = el('div', 'view-host');
      state.views.forEach(v => {
        const sec = el('section', 'view'); sec.id = 'view-' + v.id; sec.dataset.view = v.id; sec.hidden = true; sec.setAttribute('aria-labelledby', 'h-' + v.id);
        sec.append(el('div', 'view-head', `<div><span class="eyebrow">${esc(v.group)}</span><h1 id="h-${v.id}" tabindex="-1">${esc(v.title)}</h1><p>${esc(v.desc)}</p></div><div class="view-actions" data-view-actions></div>`));
        v.head.forEach(n => sec.append(n));
        const synthetic = el('div', 'synthetic'); synthetic.dataset.synthetic = v.id; sec.append(synthetic);
        if (v.panels.length) {
          const tabs = el('div', 'tabs'); tabs.setAttribute('role', 'tablist'); tabs.setAttribute('aria-label', v.title + ' sections');
          const stack = el('div', 'panel-stack');
          v.panels.forEach(p => {
            const rows = p.node.querySelectorAll('tbody tr').length;
            p.node.id = `panel-${v.id}-${p.slug}`; p.node.setAttribute('role', 'tabpanel'); p.node.hidden = true;
            const tab = el('button', 'tab', `${esc(p.label)}${rows ? `<span class="tab-count">${rows > 999 ? '999+' : rows}</span>` : ''}`);
            tab.type = 'button'; tab.setAttribute('role', 'tab'); tab.dataset.tab = p.slug; tab.dataset.view = v.id; tab.setAttribute('aria-controls', p.node.id); tab.id = `tab-${v.id}-${p.slug}`;
            p.node.setAttribute('aria-labelledby', tab.id);
            tabs.append(tab); stack.append(p.node);
            // single-panel views do not need a redundant heading
            if (v.panels.length === 1 && v.synthetic !== true) p.node.querySelector('.panel-head').hidden = false;
          });
          if (v.panels.length > 1 || v.synthetic) sec.append(tabs); else tabs.hidden = true;
          sec.append(stack);
        }
        host.append(sec);
      });
      root.replaceChildren(host); state.host = host; state.built = true;
      root.classList.remove('terms-gate');

      this.rebuildSynthetic();
      Pager.scan(root);
      this.refreshChrome();
      this.applyRoute(route.view ? route : { view: store.sget('ct-view-' + U.role), tab: '' }, { keepScroll: true });
    },

    /* synthetic content that depends on live data (overview, approvals, account) */
    rebuildSynthetic() {
      state.views.forEach(v => {
        const host = state.host?.querySelector(`[data-synthetic="${v.id}"]`); if (!host) return;
        if (isStaff() && v.id === 'overview') host.replaceChildren(...Overview.build());
        else if (isStaff() && v.id === 'approvals') host.replaceChildren(...Approvals.build());
        else if (v.id === 'account') host.replaceChildren(...Account.build());
        else host.hidden = true;
      });
      Pager.scan(state.host);
      this.refreshChrome();
      this.applyRoute(state.route, { keepScroll: true, quiet: true });
    },

    counts() {
      const c = {};
      if (isStaff()) { const a = Approvals.items(); c.approvals = currentDuty() === 'maker' ? a.filter(i => i.mine && i.pending).length : a.filter(i => i.canDecide).length; }
      return c;
    },

    refreshChrome() {
      const U = getU(); if (!U) return;
      document.body.dataset.duty = isStaff() ? currentDuty() : '';
      document.querySelectorAll('[data-ws="duty"]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.duty === currentDuty())));
      const counts = this.counts();
      let nav = $id('nav');
      if (!nav) { nav = el('aside', 'side-nav'); nav.id = 'nav'; nav.setAttribute('aria-label', 'Primary'); document.querySelector('.transport-shell').prepend(nav); const scrim = el('div', 'nav-scrim'); scrim.dataset.ws = 'menu-close'; document.querySelector('.transport-shell').prepend(scrim); }
      const groups = []; state.views.forEach(v => { let g = groups.find(x => x.name === v.group); if (!g) groups.push(g = { name: v.group, items: [] }); g.items.push(v); });
      const item = v => { const n = counts[v.id]; return `<li><a class="nav-item" href="#/${v.id}" data-nav="${v.id}" title="${esc(v.label)}">${ic(v.icon)}<span class="nav-label">${esc(v.label)}</span>${n ? `<span class="nav-count" aria-label="${n} waiting">${n > 99 ? '99+' : n}</span>` : ''}</a></li>`; };
      nav.innerHTML = `<div class="brand"><span class="brand-mark">${ic('bus')}</span><div class="brand-copy"><strong>Community Transport</strong><span>${esc(roleLabels[U.role] || 'Workspace')}</span></div></div>
        <nav aria-label="Workspace sections">${groups.map(g => `<div class="nav-group-label">${esc(g.name)}</div><ul class="nav-list">${g.items.map(item).join('')}</ul>`).join('')}</nav>
        <div class="nav-foot"><button type="button" class="nav-item" data-ws="prefs">${ic('palette')}<span class="nav-label">Appearance</span></button><button type="button" class="nav-item nav-collapse" data-ws="collapse" aria-label="Collapse sidebar">${ic('left')}<span class="nav-label">Collapse</span></button><button type="button" class="nav-item only-mobile" data-ws="signout">${ic('logout')}<span class="nav-label">Sign out</span></button></div>`;
      // mobile bottom bar: first four views + "More"
      let bar = $id('tabbar'); if (!bar) { bar = el('nav', 'tabbar'); bar.id = 'tabbar'; bar.setAttribute('aria-label', 'Quick navigation'); document.querySelector('.transport-shell').append(bar); }
      const primary = state.views.slice(0, 4);
      bar.innerHTML = primary.map(v => `<button type="button" data-nav="${v.id}" data-ws="go" aria-label="${esc(v.label)}">${ic(v.icon)}<span>${esc(v.label.split(' ')[0])}</span>${counts[v.id] ? `<span class="nav-count">${counts[v.id]}</span>` : ''}</button>`).join('') + `<button type="button" data-ws="menu" aria-label="More">${ic('dots')}<span>More</span></button>`;
      this.markCurrent();
    },
    markCurrent() {
      document.querySelectorAll('[data-nav]').forEach(a => { if (a.dataset.nav === state.route.view) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
    },

    applyRoute(route, { keepScroll = false, quiet = false } = {}) {
      const U = getU(); if (!state.views.length) return;
      let v = state.views.find(x => x.id === route.view) || state.views[0];
      const viewChanged = state.route.view !== v.id;
      let slugName = route.tab || state.tabs.get(v.id) || '';
      const panel = v.panels.find(p => p.slug === slugName) || v.panels[0];
      state.route = { view: v.id, tab: panel?.slug || '' };
      if (panel) state.tabs.set(v.id, panel.slug);
      store.sset('ct-view-' + U.role, v.id);
      state.host.querySelectorAll('.view').forEach(s => { s.hidden = s.dataset.view !== v.id; });
      v.panels.forEach(p => { const on = p === panel; p.node.hidden = !on; const t = document.getElementById(`tab-${v.id}-${p.slug}`); t?.setAttribute('aria-selected', String(on)); t && (t.tabIndex = on ? 0 : -1); });
      const stackedSynthetic = v.synthetic && !v.panels.length;
      document.title = `${v.title} · Community Transport`;
      const title = $id('top-title'); if (title) title.textContent = v.title;
      this.markCurrent();
      const want = `#/${v.id}${panel && v.panels.length > 1 ? '/' + panel.slug : ''}`;
      if (location.hash !== want) history.replaceState(null, '', want);
      if (viewChanged && !keepScroll) { $id('app').scrollTop = 0; window.scrollTo(0, 0); }
      else if (keepScroll && !quiet && state.scroll.has(v.id)) $id('app').scrollTop = state.scroll.get(v.id);
      document.documentElement.removeAttribute('data-nav-open');
      Pager.refresh();
    },
    go(view, tab = '') { this.applyRoute({ view, tab }); const h = document.getElementById('h-' + view); h?.focus({ preventScroll: true }); }
  };
  window.Workspace = Workspace;

  /* --------------------------------------------------------------- approvals */
  const money = p => 'GHS ' + (Number(p || 0) / 100).toFixed(2);
  const ago = s => s ? String(s).replace('T', ' ').slice(0, 16) : '';
  const Approvals = {
    items() {
      const WS = window.WS || {}, d = WS.d, U = getU(); if (!d || !U) return [];
      const list = [], me = U.id;
      const run = (path, body = {}) => () => act(path, body);
      const askReason = (title, message, label = 'Reason') => openAppDialog({ title, message, confirmLabel: 'Reject', danger: true, fields: [{ name: 'comment', label, required: true }] });

      (WS.feeData?.adjustments || []).forEach(a => {
        const pending = a.status === 'Pending', mine = a.recorded_by === me;
        list.push({
          key: 'fee-' + a.id, type: 'fee', icon: 'coin', kind: a.kind === 'waiver' ? 'Fee waiver' : 'Manual settlement', pending,
          title: `${a.kind === 'waiver' ? 'Waive' : 'Settle'} ${money(a.amount_pesewas)} · ${a.ref || 'receivable #' + a.receivable_id}`,
          detail: a.reason, maker: { id: a.recorded_by, name: a.recorder }, amount: money(a.amount_pesewas), at: a.created_at, status: a.status, mine,
          canDecide: pending && !mine && can('fees.manage'), lock: pending && mine ? 'You recorded this — a different checker must approve it.' : (pending && !can('fees.manage') ? 'You do not hold the fee approval permission.' : ''),
          actions: [{ label: 'Approve', tone: 'success', run: run(`/manager/fees/adjustments/${a.id}/approve`) }]
        });
      });
      (WS.apps || []).filter(a => a.status === 'pending_review').forEach(a => list.push({
        key: 'app-' + a.id, type: 'application', icon: 'id', kind: `${a.role} application`, pending: true, title: `${a.name} · ${a.role} at ${a.station || 'terminal'}`,
        detail: [a.phone, a.organization].filter(Boolean).join(' · '), maker: { name: a.name + ' (applicant)' }, at: a.submitted_at, status: 'Pending review', mine: false,
        canDecide: can('onboarding.review'), lock: can('onboarding.review') ? '' : 'You do not hold the application review permission.',
        actions: [{ label: 'Approve', tone: 'success', run: () => reviewTenantApplication(a.id, 'approved') }, { label: 'Request changes', tone: 'warning', run: () => reviewTenantApplication(a.id, 'needs_changes') }, { label: 'Reject', tone: 'danger', run: () => reviewTenantApplication(a.id, 'rejected') }]
      }));
      (d.exceptions || []).filter(x => x.status === 'Pending').forEach(x => list.push({
        key: 'avail-' + x.id, type: 'availability', icon: 'calendar', kind: 'Time-off request', pending: true, title: `${x.name} · ${ago(x.start_at)} → ${ago(x.end_at)}`, detail: x.reason,
        maker: { name: x.name + ' (driver)' }, at: x.start_at, status: 'Pending', mine: false, canDecide: can('availability.review'), lock: can('availability.review') ? '' : 'You do not hold the time-off review permission.',
        actions: [{ label: 'Approve', tone: 'success', run: run(`/manager/availability-exceptions/${x.id}/approve`) }, { label: 'Reject', tone: 'danger', run: async () => { const v = await askReason('Reject time-off request', 'Tell the driver why. They will be notified.'); if (v) act(`/manager/availability-exceptions/${x.id}/reject`, { comment: v.comment }); } }]
      }));
      (d.exclusive || []).filter(x => x.status === 'Pending').forEach(x => list.push({
        key: 'excl-' + x.id, type: 'exclusive', icon: 'bus', kind: 'Full-vehicle request', pending: true, title: `Route #${x.route_id} · ${x.date} ${x.time} · ${x.seats} seats`, detail: '', maker: { name: 'Passenger #' + (x.passenger_id ?? x.id) }, at: x.date, status: 'Pending', mine: false,
        canDecide: can('exclusive.review'), lock: can('exclusive.review') ? '' : 'You do not hold the full-vehicle review permission.',
        actions: [{ label: 'Approve', tone: 'success', run: run(`/manager/exclusive/${x.id}/approve`) }, { label: 'Reject', tone: 'danger', run: run(`/manager/exclusive/${x.id}/reject`) }]
      }));
      (d.docs || []).forEach(x => list.push({
        key: 'doc-' + x.id, type: 'document', icon: 'file', kind: `${x.kind || 'Document'}`, pending: true, title: `${x.owner} · ${x.kind}`, detail: `${x.filename || ''}${x.expires_on ? ' · expires ' + x.expires_on : ''}`, maker: { name: x.owner + ' (uploader)' }, at: x.at || '', status: 'Pending', mine: false,
        canDecide: can('documents.review'), lock: can('documents.review') ? '' : 'You do not hold the document review permission.',
        actions: [{ label: 'View', tone: 'secondary', run: () => vdoc(x.id, x.filename), keepOpen: true }, { label: 'Verify', tone: 'success', run: run(`/manager/documents/${x.id}/verify`) }, { label: 'Reject', tone: 'danger', run: async () => { const v = await askReason('Reject document', 'Explain what is wrong so the driver can upload a replacement.'); if (v) act(`/manager/documents/${x.id}/reject`, { note: v.comment }); } }]
      }));
      (d.settlements || []).forEach(t => list.push({
        key: 'settle-' + t.id, type: 'settlement', icon: 'wallet', kind: 'Payout release', pending: true, title: `Trip #${t.id} · ${t.route}`, detail: `${t.assignments.filter(a => a.onboard_confirmed).length}/${t.assignments.length} riders confirmed · ${t.dep_at}`,
        maker: { name: (t.driver || 'Driver') + ' (trip)' }, at: t.dep_at, status: 'Awaiting settlement', mine: false, canDecide: can('trips.settle'), lock: can('trips.settle') ? '' : 'You do not hold the settlement permission.',
        actions: [{ label: 'Confirm & release', tone: 'success', run: run(`/manager/trips/${t.id}/settle`) }]
      }));
      (WS.payments?.payouts || []).filter(p => p.status === 'Failed').forEach(p => list.push({
        key: 'payout-' + p.id, type: 'payout', icon: 'alert', kind: 'Failed payout', pending: true, title: `${p.ref} · ${p.driver} · ${money(p.amount_pesewas)}`, detail: p.response_status || '', maker: { name: 'System' }, at: p.updated_at || '', status: 'Failed', mine: false,
        canDecide: can('payouts.manage'), lock: can('payouts.manage') ? '' : 'You do not hold the payout permission.', actions: [{ label: 'Retry payout', tone: 'warning', run: run(`/manager/payouts/${p.id}/retry`) }]
      }));
      return list;
    },
    history() {
      const WS = window.WS || {}, d = WS.d, rows = [];
      (WS.feeData?.adjustments || []).filter(a => a.status !== 'Pending').forEach(a => rows.push({ item: `${a.kind === 'waiver' ? 'Fee waiver' : 'Manual settlement'} · ${a.ref || '#' + a.receivable_id}`, maker: a.recorder, amount: money(a.amount_pesewas), reason: a.reason, status: a.status, when: a.updated_at }));
      (d?.exceptions || []).filter(x => x.status !== 'Pending').forEach(x => rows.push({ item: `Time-off · ${x.name}`, maker: x.name, amount: '', reason: x.reason, status: x.status, when: x.start_at }));
      (d?.exclusive || []).filter(x => x.status !== 'Pending').forEach(x => rows.push({ item: `Full-vehicle · route #${x.route_id}`, maker: 'Passenger', amount: '', reason: `${x.date} ${x.time}`, status: x.status, when: x.date }));
      return rows;
    },
    build() {
      const U = getU(), items = this.items(), d = currentDuty();
      const toReview = items.filter(i => i.canDecide), mine = items.filter(i => i.mine && i.pending), pending = items.filter(i => i.pending);
      const banner = el('div', 'duty-banner'); banner.dataset.duty = d;
      banner.innerHTML = d === 'maker'
        ? `${ic('maker')}<div><strong>Working as maker</strong></div><p>You prepare and submit work. Anything you record that needs approval waits for a different checker — you can follow it under <em>My submissions</em>.</p><div class="flow" aria-label="Approval flow"><span class="step maker">1 · You submit</span><span class="step">2 · Waits</span><span class="step checker">3 · Another person approves</span></div>`
        : `${ic('checker')}<div><strong>Working as checker</strong></div><p>You review what others submitted. Items you created yourself are locked so the same person never makes <em>and</em> approves a change.</p><div class="flow" aria-label="Approval flow"><span class="step maker">1 · Someone submits</span><span class="step">2 · Appears here</span><span class="step checker">3 · You decide</span></div>`;
      const tabsDef = [['review', 'To review', toReview.length, true], ['mine', 'My submissions', mine.length, false], ['all', 'All pending', pending.length, false], ['done', 'Recently decided', 0, false]];
      const activeTab = store.sget('ct-appr-tab') || (d === 'maker' ? 'mine' : 'review');
      const wrap = el('div', 'panel');
      wrap.innerHTML = `<div class="panel-body"><div class="tabs" role="tablist" aria-label="Approval queues">${tabsDef.map(([id, label, n, alert]) => `<button class="tab" role="tab" type="button" data-appr-tab="${id}" aria-selected="${id === activeTab}">${label}${n ? `<span class="tab-count ${alert ? 'is-alert' : ''}">${n}</span>` : ''}</button>`).join('')}</div><div data-appr-body></div></div>`;
      const body = wrap.querySelector('[data-appr-body]');
      const renderTab = id => {
        store.sset('ct-appr-tab', id);
        wrap.querySelectorAll('[data-appr-tab]').forEach(b => b.setAttribute('aria-selected', String(b.dataset.apprTab === id)));
        if (id === 'done') { body.innerHTML = tbl(this.history(), ['item', 'maker', 'amount', 'reason', 'status', 'when']); Pager.scan(body); return; }
        const set = id === 'review' ? toReview : id === 'mine' ? mine : pending;
        if (!set.length) { body.innerHTML = `<div class="empty-state"><span class="empty-state-mark">✓</span><div><strong>${id === 'review' ? 'Nothing waiting for your review' : id === 'mine' ? 'You have no submissions awaiting approval' : 'No pending approvals'}</strong><p>${id === 'mine' ? 'Fee waivers or manual settlements you record will appear here until a checker decides.' : 'New requests show up here as soon as they are submitted.'}</p></div></div>`; return; }
        const q = el('div', 'queue');
        set.forEach(i => {
          const row = el('article', 'q-item' + (i.pending && !i.canDecide ? ' is-locked' : ''));
          row.dataset.key = i.key;
          row.innerHTML = `<span class="q-type" aria-hidden="true">${ic(i.icon)}</span>
            <div class="q-main"><strong>${esc(i.title)}</strong><div class="q-meta"><span class="chip">${esc(i.kind)}</span><span class="who maker"><i>Maker</i>${esc(i.maker.name || '—')}</span>${i.at ? `<span>${esc(ago(i.at))}</span>` : ''}${i.detail ? `<span>${esc(i.detail)}</span>` : ''}</div></div>
            <div class="q-actions">${i.canDecide ? i.actions.map((a, n) => `<button type="button" class="btn btn-sm btn-${a.tone}" data-appr-act="${i.key}:${n}">${esc(a.label)}</button>`).join('') : (i.lock ? `<span class="lock-note">${ic('lock')}${esc(i.lock.length > 42 ? 'Locked' : i.lock)}</span>` : '')}<button type="button" class="btn btn-sm btn-ghost" data-appr-detail="${i.key}">Details</button></div>`;
          if (i.lock && i.lock.length > 42) row.querySelector('.lock-note').title = i.lock;
          q.append(row);
        });
        body.replaceChildren(q);
        Pager.scan(body);
      };
      wrap.addEventListener('click', e => {
        const t = e.target.closest('[data-appr-tab]'); if (t) { renderTab(t.dataset.apprTab); return; }
        const act = e.target.closest('[data-appr-act]');
        if (act) { const [key, n] = act.dataset.apprAct.split(':'); const it = items.find(x => x.key === key), a = it?.actions[Number(n)]; if (!a) return; if (!a.keepOpen) act.disabled = true; Promise.resolve(a.run()).finally(() => { if (!a.keepOpen) setTimeout(() => { act.disabled = false; }, 600); }); return; }
        const dt = e.target.closest('[data-appr-detail]'); if (dt) Approvals.detail(items.find(x => x.key === dt.dataset.apprDetail));
      });
      renderTab(activeTab);
      const note = el('p', 'field-help', `Maker–checker is enforced by the server too: a request you made can’t be approved from your account${U.role === 'admin' ? ', even as administrator' : ''}.`);
      return [banner, wrap, note];
    },
    detail(item) {
      if (!item) return;
      let dlg = $id('detail-sheet'); if (!dlg) { dlg = el('dialog', 'sheet'); dlg.id = 'detail-sheet'; document.body.append(dlg); dlg.addEventListener('click', e => { if (e.target === dlg || e.target.closest('[data-close]')) dlg.close(); }); }
      const U = getU();
      dlg.innerHTML = `<div class="sheet-head"><div><span class="eyebrow">${esc(item.kind)}</span><h2>${esc(item.title)}</h2></div><button type="button" class="btn btn-ghost btn-icon" data-close aria-label="Close">${ic('x')}</button></div>
        <div class="sheet-body"><dl class="detail-grid"><div><dt>Status</dt><dd>${esc(item.status)}</dd></div>${item.amount ? `<div><dt>Amount</dt><dd>${esc(item.amount)}</dd></div>` : ''}<div><dt>Submitted</dt><dd>${esc(ago(item.at) || '—')}</dd></div></dl>
        ${item.detail ? `<div class="pref-sample"><strong>Reason / details</strong>${esc(item.detail)}</div>` : ''}
        <div class="pref-group"><h3>Approval trail</h3><ol class="timeline"><li class="maker done"><strong>Submitted by ${esc(item.maker.name || '—')}</strong><span class="text-muted">Maker${item.mine ? ' · you' : ''}</span></li>
          <li class="${item.pending ? 'checker' : 'done'}"><strong>${item.pending ? (item.canDecide ? 'Waiting for your decision' : 'Waiting for a checker') : esc(item.status)}</strong><span class="text-muted">Checker${item.pending && item.mine ? ' · must be someone other than you' : ''}</span></li></ol></div>
        ${item.lock ? `<p class="lock-note lock-wrap">${ic('lock')}${esc(item.lock)}</p>` : ''}</div>
        <div class="sheet-foot"><button type="button" class="btn btn-secondary" data-close>Close</button><div class="btn-row">${item.canDecide ? item.actions.map((a, n) => `<button type="button" class="btn btn-${a.tone}" data-detail-act="${n}">${esc(a.label)}</button>`).join('') : ''}</div></div>`;
      dlg.onclick = e => { if (e.target === dlg || e.target.closest('[data-close]')) { dlg.close(); return; } const b = e.target.closest('[data-detail-act]'); if (b) { const a = item.actions[Number(b.dataset.detailAct)]; if (!a.keepOpen) dlg.close(); a.run(); } };
      dlg.showModal();
    }
  };

  /* ---------------------------------------------------------------- overview */
  const Overview = {
    build() {
      const WS = window.WS || {}, d = WS.d, U = getU(), out = [];
      const items = Approvals.items(), duty = currentDuty();
      const todos = [];
      const add = (n, title, text, view, icon = 'alert', cls = '', tab = '') => { if (n > 0) todos.push({ n, title, text, view, icon, cls, tab }); };
      if (duty === 'checker') add(items.filter(i => i.canDecide).length, 'Waiting for your review', 'Requests submitted by others. Approve or reject them.', 'approvals', 'checker', 'is-checker');
      else add(items.filter(i => i.mine && i.pending).length, 'Your submissions awaiting a checker', 'You can’t approve these yourself.', 'approvals', 'maker', 'is-maker');
      if (d) {
        add(d.queueBookings || 0, `${d.queueSeats || 0} passengers in the queue`, 'Paid bookings waiting for a vehicle.', 'dispatch', 'bus', 'is-info');
        add((d.surge || []).length, 'Surge / shortfall alerts', 'Demand exceeds the seats available.', 'dispatch', 'alert');
        add((WS.payments?.payouts || []).filter(p => p.status === 'Failed').length, 'Failed driver payouts', 'Retry from Finance after checking the provider.', 'finance', 'wallet', '', 'failed-payouts');
        add((d.settlements || []).length, 'Trips awaiting settlement', 'Confirm riders and release driver payouts.', 'finance', 'wallet', 'is-info', 'settlements');
        add((d.blocked || []).length, 'No-show suspensions', 'Passengers currently blocked from booking.', 'dispatch', 'users', 'is-info', 'no-shows');
      }
      const list = el('ul', 'todo-list');
      list.innerHTML = todos.length ? todos.map(t => `<li class="todo ${t.cls}"><span class="todo-ic">${ic(t.icon)}</span><div class="todo-copy"><strong>${t.n} · ${esc(t.title)}</strong><span>${esc(t.text)}</span></div><button type="button" class="btn btn-sm btn-secondary" data-ws="go" data-view="${t.view}" data-tab="${t.tab}">Open ${ic('arrow')}</button></li>`).join('') : `<li class="empty-state compact"><span class="empty-state-mark">✓</span><div><strong>All clear</strong><p>Nothing needs attention right now.</p></div></li>`;
      const attention = el('section', 'panel'); attention.innerHTML = `<header class="panel-head"><h2>Needs attention</h2><span class="chip chip-${duty}">${ic(duty)}${duty === 'checker' ? 'Checker' : 'Maker'}</span></header><div class="panel-body"></div>`;
      attention.querySelector('.panel-body').append(list);
      const quick = el('section', 'panel'); quick.innerHTML = `<header class="panel-head"><h2>Jump to</h2></header><div class="panel-body"><div class="quick-grid">${state.views.filter(v => v.id !== 'overview').map(v => `<button type="button" class="quick" data-ws="go" data-view="${v.id}">${ic(v.icon)}<strong>${esc(v.label)}</strong><span>${esc(v.desc)}</span></button>`).join('')}</div></div>`;
      const grid = el('div', 'panel-grid'); grid.append(attention, quick);
      out.push(grid);
      return out;
    }
  };

  /* ----------------------------------------------------------------- account */
  const Account = {
    build() {
      const U = getU(), out = [];
      if (isStaff()) {
        const d = duties(); const li = (m, keys) => keys.map(k => `<li>${esc(m[k])}</li>`).join('') || '<li class="text-muted">None assigned</li>';
        const p = el('section', 'panel');
        p.innerHTML = `<header class="panel-head"><h2>Your duties</h2><span class="chip">Segregation of duties</span></header><div class="panel-body"><p class="panel-intro">Your role can <strong>make</strong> (create or record) and <strong>check</strong> (review or approve). Use the Maker / Checker switch in the top bar to focus the workspace on one duty. The server decides what you may actually do.</p><div class="duty-list"><div class="duty-card maker"><h3>${ic('maker')} As maker (${d.maker.length})</h3><ul>${li(MAKER_PERMS, d.maker)}</ul></div><div class="duty-card checker"><h3>${ic('checker')} As checker (${d.checker.length})</h3><ul>${li(CHECKER_PERMS, d.checker)}</ul></div></div></div>`;
        out.push(p);
      }
      const a = el('section', 'panel'); a.innerHTML = `<header class="panel-head"><h2>Appearance</h2></header><div class="panel-body"><p class="panel-intro">Choose colours, fonts, text size, density and shape. Your choices are saved on this device.</p><button type="button" class="btn btn-primary" data-ws="prefs">${ic('palette')} Customize appearance</button></div>`;
      out.push(a);
      return out;
    }
  };

  /* -------------------------------------------------------- appearance sheet */
  const FONT_LABELS = { modern: 'Modern sans', system: 'System UI', humanist: 'Humanist', rounded: 'Rounded', serif: 'Serif', readable: 'Easy to read', mono: 'Monospace' };
  const PrefsSheet = {
    open() {
      let dlg = $id('prefs-sheet');
      if (!dlg) {
        dlg = el('dialog', 'sheet'); dlg.id = 'prefs-sheet'; dlg.setAttribute('aria-labelledby', 'prefs-title'); document.body.append(dlg);
        dlg.addEventListener('click', e => {
          if (e.target === dlg || e.target.closest('[data-close]')) { dlg.close(); return; }
          const P = window.TransportPrefs;
          const b = e.target.closest('[data-pref]'); if (b) { P.set({ [b.dataset.pref]: isNaN(b.dataset.value) ? b.dataset.value : Number(b.dataset.value) }); return; }
          if (e.target.closest('[data-reset]')) P.reset();
          if (e.target.closest('[data-size-step]')) P.set({ size: P.get().size + Number(e.target.closest('[data-size-step]').dataset.sizeStep) });
        });
        dlg.addEventListener('input', e => {
          const P = window.TransportPrefs;
          if (e.target.matches('[data-size-range]')) P.set({ size: Number(e.target.value) });
          if (e.target.matches('[data-accent-input]')) P.set({ accent: e.target.value });
        });
        dlg.addEventListener('change', e => {
          const P = window.TransportPrefs;
          if (e.target.matches('[data-pref-select]')) P.set({ [e.target.dataset.prefSelect]: isNaN(e.target.value) ? e.target.value : Number(e.target.value) });
          if (e.target.matches('[data-contrast]')) P.set({ contrast: e.target.checked ? 'high' : 'normal' });
        });
        window.addEventListener('prefs-changed', () => { if (dlg.open) this.render(dlg); });
      }
      this.render(dlg); if (!dlg.open) dlg.showModal();
    },
    render(dlg) {
      const P = window.TransportPrefs, p = P.get();
      const seg = (key, opts) => `<div class="seg" role="group">${opts.map(([v, label, icon]) => `<button type="button" data-pref="${key}" data-value="${v}" aria-pressed="${String(p[key]) === String(v)}">${icon ? ic(icon) : ''}${label}</button>`).join('')}</div>`;
      const keepScroll = dlg.querySelector('.sheet-body')?.scrollTop || 0;
      dlg.innerHTML = `<div class="sheet-head"><h2 id="prefs-title">Appearance</h2><button type="button" class="btn btn-ghost btn-icon" data-close aria-label="Close">${ic('x')}</button></div>
      <div class="sheet-body">
        <div class="pref-group"><h3>Theme</h3>${seg('mode', [['system', 'System'], ['light', 'Light'], ['dark', 'Dark']])}</div>
        <div class="pref-group"><h3>Accent colour</h3><div class="swatches">${P.PALETTE.map(([n, hex]) => `<button type="button" class="swatch" data-pref="accent" data-value="${hex}" data-color="${hex}" title="${n}" aria-label="${n}" aria-pressed="${p.accent === hex}"></button>`).join('')}<label class="swatches" title="Custom colour"><span class="visually-hidden">Custom accent colour</span><input type="color" value="${p.accent}" data-accent-input></label></div></div>
        <div class="pref-group"><h3>Font</h3><select class="form-select" data-pref-select="font" aria-label="Font family">${P.CHOICES.font.map(f => `<option value="${f}" ${p.font === f ? 'selected' : ''}>${FONT_LABELS[f]}</option>`).join('')}</select></div>
        <div class="pref-group"><h3>Text size</h3><div class="size-row"><button type="button" class="btn btn-secondary btn-sm" data-size-step="-5" aria-label="Smaller text">A−</button><input type="range" min="80" max="140" step="5" value="${p.size}" data-size-range aria-label="Text size"><button type="button" class="btn btn-secondary btn-sm" data-size-step="5" aria-label="Larger text">A+</button><output>${p.size}%</output></div></div>
        <div class="pref-group"><h3>Density</h3>${seg('density', [['compact', 'Compact'], ['comfortable', 'Comfortable'], ['spacious', 'Spacious']])}</div>
        <div class="pref-group"><h3>Shape</h3><div class="shape-opts">${P.CHOICES.shape.map(s => `<button type="button" class="shape-opt" data-pref="shape" data-value="${s}" data-shape="${s}" aria-pressed="${p.shape === s}"><i></i>${s[0].toUpperCase() + s.slice(1)}</button>`).join('')}</div></div>
        <div class="pref-group"><h3>Content width</h3>${seg('width', [['focused', 'Focused'], ['wide', 'Wide'], ['full', 'Full']])}</div>
        <div class="pref-group"><h3>List length</h3><label class="pg-size"><span>Rows per page</span><select class="form-select" data-pref-select="rows" aria-label="Rows per page">${P.CHOICES.rows.map(n => `<option value="${n}" ${p.rows === n ? 'selected' : ''}>${n}</option>`).join('')}</select></label></div>
        <label class="consent-control"><input type="checkbox" data-contrast ${p.contrast === 'high' ? 'checked' : ''}><span><strong>Higher contrast</strong><br><span class="field-help">Stronger borders and text.</span></span></label>
        <div class="pref-sample"><strong>Preview</strong>Routes, fares and approvals look like this. <span class="status-pill status-good">Approved</span> <span class="status-pill status-pending">Pending</span></div>
      </div>
      <div class="sheet-foot"><button type="button" class="btn btn-secondary" data-reset>Reset to defaults</button><button type="button" class="btn btn-primary" data-close>Done</button></div>`;
      dlg.querySelectorAll('[data-color]').forEach(n => { n.style.background = n.dataset.color; });
      const body = dlg.querySelector('.sheet-body'); if (body) body.scrollTop = keepScroll;
    }
  };

  /* ----------------------------------------------------------- global events */
  document.addEventListener('click', e => {
    const t = e.target.closest('[data-ws],[data-nav],[data-tab]'); if (!t) return;
    if (t.matches('.tab[data-tab]')) { Workspace.applyRoute({ view: t.dataset.view, tab: t.dataset.tab }); return; }
    const a = t.dataset.ws;
    if (t.matches('a[data-nav]')) { e.preventDefault(); Workspace.go(t.dataset.nav); return; }
    switch (a) {
      case 'go': Workspace.go(t.dataset.view || t.dataset.nav, t.dataset.tab || ''); break;
      case 'menu': document.documentElement.toggleAttribute('data-nav-open'); break;
      case 'menu-close': document.documentElement.removeAttribute('data-nav-open'); break;
      case 'collapse': { const c = document.documentElement.dataset.nav === 'collapsed'; document.documentElement.dataset.nav = c ? 'expanded' : 'collapsed'; store.set('ct-nav', c ? 'expanded' : 'collapsed'); break; }
      case 'prefs': PrefsSheet.open(); break;
      case 'refresh': manualRefresh(); break;
      case 'signout': out(); break;
      case 'duty': setDuty(t.dataset.duty); break;
    }
  });
  window.addEventListener('hashchange', () => { if (state.built && state.views.length) Workspace.applyRoute(parseHash(), { keepScroll: false }); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') document.documentElement.removeAttribute('data-nav-open'); });
  // arrow-key navigation inside tab strips
  document.addEventListener('keydown', e => {
    const tab = e.target.closest?.('.tabs [role="tab"]'); if (!tab || !['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)) return;
    const tabs = [...tab.parentElement.querySelectorAll('[role="tab"]')], i = tabs.indexOf(tab);
    const next = e.key === 'Home' ? tabs[0] : e.key === 'End' ? tabs.at(-1) : tabs[(i + (e.key === 'ArrowRight' ? 1 : -1) + tabs.length) % tabs.length];
    e.preventDefault(); next.focus(); next.click();
  });
  document.documentElement.dataset.nav = store.get('ct-nav', 'expanded');
  // appearance entry point for signed-out screens
  const addAuthTheme = () => { if ($id('auth-theme')) return; const b = el('div', 'auth-theme', `<button type="button" class="btn btn-secondary btn-sm" data-ws="prefs">${ic('palette')}<span class="btn-label">Appearance</span></button>`); b.id = 'auth-theme'; document.body.append(b); };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', addAuthTheme); else addAuthTheme();
})();
