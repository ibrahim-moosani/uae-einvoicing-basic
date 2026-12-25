/* E-invoicing Basic: invoices, bills, customers, bank, employees, payroll, VAT, settings.
   One state object (S) saved in the browser; every screen is drawn from it, so all numbers stay in step. */
(function () {
  const TODAY = '2026-12-25'; // fixed so the sample data always makes sense
  const GO_LIVE = '2027-07-01';
  const KEY = 'einv-basic.v1';

  /* ---------- State ---------- */
  const fresh = () => JSON.parse(JSON.stringify(window.SEED));
  const store = {
    get: (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set: (k, v) => { try { localStorage.setItem(k, v); return true; } catch (e) { return false; } }
  };
  // Merging over fresh() gives older saved demos the newer lists (products, quotes, users...).
  let S; try { S = { ...fresh(), ...JSON.parse(store.get(KEY)) }; } catch (e) { S = fresh(); }
  const save = () => store.set(KEY, JSON.stringify(S));
  let lang = store.get('einv-basic.lang') || 'en';
  let theme = store.get('einv-basic.theme') || 'light';

  /* ---------- Sign-in and roles ----------
     Demo only: this runs in the browser, so it shows how roles work but does not protect data.
     The real product must check the password and role on the server. */
  const DEMO_PW = 'demo1234';
  const ROLES = {
    Owner: ['home', 'invoices', 'quotes', 'products', 'customers', 'bills', 'vat', 'credit', 'bank', 'employees', 'payroll', 'eos', 'users', 'settings'],
    Accountant: ['home', 'invoices', 'quotes', 'products', 'customers', 'bills', 'vat', 'credit', 'bank', 'employees', 'payroll', 'eos'],
    Sales: ['home', 'invoices', 'quotes', 'products', 'customers'],
    HR: ['home', 'employees', 'payroll', 'eos']
  };
  const me = () => S.users.find((u) => u.id === store.get('einv-basic.user') && u.active);
  const can = (area) => !!me() && ROLES[me().role].includes(area);
  // What each action needs. Buttons the user may not use are not drawn, and the click handler checks again.
  const NEED = {
    pay: 'bank', payBill: 'bank', runPay: 'bank', paySettle: 'bank', addAcct: 'bank', transfer: 'bank', addTx: 'bank', match: 'bank', categorise: 'bank', credit: 'credit',
    addBill: 'bills', approveBill: 'bills', vatCsv: 'vat', custForm: 'customers', fixTrn: 'customers', prodForm: 'products', delProd: 'products', saveInv: 'invoices', delDraft: 'invoices',
    saveQuote: 'quotes', quoteYes: 'quotes', quoteNo: 'quotes', quoteInv: 'invoices', empForm: 'employees', addLeave: 'employees', leaveOk: 'employees', leaveNo: 'employees', salaryCsv: 'payroll',
    userForm: 'users', userActive: 'users', saveCo: 'settings', color: 'settings', rmLogo: 'settings', reset: 'settings'
  };
  const allowed = (act) => !NEED[act] || can(NEED[act]);

  /* ---------- Helpers ---------- */
  const missing = window.__missing = new Set();
  const t = (s, vars) => {
    let out = s;
    if (lang === 'ar') { if (window.AR[s]) out = window.AR[s]; else missing.add(s); }
    return vars ? out.replace(/\{(\w+)\}/g, (_, k) => vars[k]) : out;
  };
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const r2 = (n) => Math.round((n + Number.EPSILON) * 100) / 100;
  const fmt = (n) => Number(n).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const aed = (n) => `<span class="amt">${n < 0 ? '−' : ''}AED ${fmt(Math.abs(n))}</span>`;
  const loc = () => (lang === 'ar' ? 'ar-AE-u-nu-latn' : 'en-GB');
  const dt = (d) => new Date(d + 'T00:00').toLocaleDateString(loc(), { day: 'numeric', month: 'short', year: 'numeric' });
  const monthName = (m) => new Date(m + '-01T00:00').toLocaleDateString(loc(), { month: 'long', year: 'numeric' });
  const days = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 864e5);
  const addDays = (d, n) => new Date(Date.parse(d) + n * 864e5).toISOString().slice(0, 10);
  const uid = (p) => p + Date.now().toString(36) + Math.floor(Math.random() * 1e3);
  const trnOk = (s) => /^\d{15}$/.test(s);
  const digits = (s) => s.replace(/\s/g, '');
  const by = (list, id) => list.find((x) => x.id === id);
  const sum = (list, f) => r2(list.reduce((a, x) => a + f(x), 0));
  const ICON = {
    home: 'M3 11l9-8 9 8v10h-6v-6H9v6H3z', doc: 'M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8zM14 2v6h6M8 13h8M8 17h8',
    inbox: 'M22 12h-6l-2 3h-4l-2-3H2M5.45 5.11L2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z',
    users: 'M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM23 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75',
    bank: 'M3 21h18M3 10h18M5 6l7-3 7 3M4 10v11M20 10v11M8 14v3M12 14v3M16 14v3', card: 'M2 5h20v14H2zM2 10h20',
    person: 'M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z', chart: 'M18 20V10M12 20V4M6 20v-6',
    box: 'M21 16V8l-9-5-9 5v8l9 5 9-5zM3.3 7L12 12l8.7-5M12 22V12', quote: 'M9 5h6M9 3h6v4H9zM15 5h3a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1h3M9 13l2 2 4-4', gift: 'M12 8v4l3 2M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20z', lock: 'M5 11h14v10H5zM8 11V7a4 4 0 0 1 8 0v4',
    gear: 'M4 6h10M18 6h2M4 12h2M10 12h10M4 18h8M16 18h4M16 4v4M8 10v4M14 16v4', plus: 'M12 5v14M5 12h14', x: 'M18 6L6 18M6 6l12 12', back: 'M15 18l-6-6 6-6', next: 'M9 18l6-6-6-6',
    globe: 'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20zM2 12h20M12 2a15 15 0 0 1 0 20M12 2a15 15 0 0 0 0 20',
    moon: 'M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z', sun: 'M12 17a5 5 0 1 0 0-10 5 5 0 0 0 0 10zM12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42'
  };
  const icon = (n, size = 18, cls = '') => `<svg class="${cls}" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${ICON[n]}"/></svg>`;
  const CHIP = { Paid: 'ok', Delivered: 'ok', Approved: 'ok', Unpaid: 'info', Waiting: 'warn', 'Part paid': 'info', Overdue: 'bad', Rejected: 'bad', 'To approve': 'warn', Draft: 'grey', Credited: 'grey', 'Credit note': 'grey', 'Not needed': 'grey', Sent: 'info', Accepted: 'ok', Declined: 'grey', Expired: 'bad', Invoiced: 'ok', Active: 'ok', Off: 'grey' };
  const chip = (s) => `<span class="chip ${CHIP[s] || 'grey'}">${t(s)}</span>`;
  const btn = (label, act, id, cls = '') => (!allowed(act) ? '' : `<button class="btn ${cls}" data-act="${act}" data-id="${esc(id || '')}">${cls.includes('add') ? icon('plus', 16) : ''}${t(label)}</button>`);
  const head = (title, sub, actions = '') => `<div class="head"><div><h1>${title}</h1><div class="sub">${sub}</div></div><div class="actions no-print">${actions}</div></div>`;
  const kpis = (list) => `<div class="grid g4">${list.map(([k, v, s, c]) => `<div class="card kpi"><div class="k">${t(k)}</div><div class="v" ${c ? `style="color:var(--${c})"` : ''}>${v}</div>${s ? `<div class="s">${s}</div>` : ''}</div>`).join('')}</div>`;
  // cols: [label, isNumber]
  const table = (cols, rows, empty) => rows.length
    ? `<div class="tbl-wrap"><table class="t"><thead><tr>${cols.map(([l, n]) => `<th class="${n ? 'num' : ''}">${l ? t(l) : ''}</th>`).join('')}</tr></thead><tbody>${rows.map((r) => `<tr>${r.map((c, i) => `<td class="${cols[i][1] ? 'num' : ''}">${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`
    : `<div class="empty">${t(empty)}</div>`;
  const backLink = (href, label) => `<a class="plain no-print" href="${href}" style="display:inline-flex;gap:6px;align-items:center">${icon('back', 16, 'flip')} ${t(label)}</a>`;
  const tabs = (list, on, act) => `<div class="tabs">${list.map((x) => `<button class="${x === on ? 'on' : ''}" aria-pressed="${x === on}" data-act="${act}" data-id="${x}">${t(x)}</button>`).join('')}</div>`;

  /* ---------- Calculations ---------- */
  const lineNet = (l) => r2((+l.q || 0) * (+l.p || 0));
  const totals = (inv) => {
    const net = sum(inv.lines, lineNet);
    const vat = r2(sum(inv.lines.filter((l) => l.v === '5'), lineNet) * 0.05);
    return { net, vat, total: r2(net + vat) };
  };
  const issued = () => S.invoices.filter((i) => i.net !== 'Draft');
  const creditOf = (no) => S.invoices.find((i) => i.kind === 'CN' && i.against === no);
  const owed = (i) => (i.kind === 'CN' || i.net === 'Draft' || creditOf(i.no) ? 0 : r2(totals(i).total - i.paid));
  const payStatus = (i) => {
    if (i.net === 'Draft') return 'Draft';
    if (i.kind === 'CN') return 'Credit note';
    if (creditOf(i.no)) return 'Credited';
    if (owed(i) <= 0) return 'Paid';
    if (i.due < TODAY) return 'Overdue';
    return i.paid ? 'Part paid' : 'Unpaid';
  };
  const cust = (id) => by(S.customers, id) || { name: '—', trn: '' };
  const bal = (id) => r2(by(S.accounts, id).open + sum(S.tx.filter((x) => x.acct === id), (x) => x.amt));
  const cash = () => sum(S.accounts, (a) => bal(a.id));
  const billTotal = (b) => r2(b.net + b.vat);
  const nextNo = (kind) => `${kind}-${String(Math.max(0, ...(kind === 'QT' ? S.quotes : S.invoices).filter((i) => i.kind === kind).map((i) => +i.no.split('-')[1])) + 1).padStart(4, '0')}`;
  const nextMonth = () => {
    const [y, m] = S.runs[S.runs.length - 1].month.split('-').map(Number);
    return m === 12 ? `${y + 1}-01` : `${y}-${String(m + 1).padStart(2, '0')}`;
  };
  const runLines = () => S.emps.map((e) => ({ emp: e.id, name: e.name, job: e.job, basic: e.basic, allow: e.allow, iban: e.iban, add: 0, ded: 0, ...(S.adj[e.id] || {}) }));
  const netPay = (l) => r2(l.basic + l.allow + l.add - l.ded);
  const addTx = (acct, amt, desc, ref, date = TODAY) => S.tx.push({ id: uid('t'), acct, date, desc, amt: r2(amt), ref });
  const unmatched = () => S.tx.filter((x) => !x.ref);
  const PERIODS = { '2026-Q4': ['2026-10-01', '2026-12-31', '2027-01-28'], '2027-Q1': ['2027-01-01', '2027-03-31', '2027-04-28'] };
  const vat = (p) => {
    const [from, to, due] = PERIODS[p]; const inP = (x) => x.date >= from && x.date <= to;
    const sale = (rate) => sum(issued().filter(inP), (i) => (i.kind === 'CN' ? -1 : 1) * sum(i.lines.filter((l) => l.v === rate), lineNet));
    const output = sum(issued().filter(inP), (i) => (i.kind === 'CN' ? -1 : 1) * totals(i).vat);
    const bills = S.bills.filter((b) => inP(b) && b.status !== 'To approve');
    const input = sum(bills, (b) => b.vat);
    return { from, to, due, std: sale('5'), zero: sale('0'), ex: sale('E'), output, buy: sum(bills, (b) => b.net), input, net: r2(output - input), pending: S.bills.filter((b) => inP(b) && b.status === 'To approve').length };
  };

  const quoteStatus = (q) => (q.status === 'Sent' && q.due < TODAY ? 'Expired' : q.status);

  /* End of service, UAE Labour Law (Federal Decree-Law 33 of 2021): after 1 full year, 21 days of basic pay for each of
     the first 5 years and 30 days for each year after that; part years count in proportion; unpaid leave does not count;
     never more than 2 years of pay. One day = basic / 30. */
  const taken = (e, type, last, from = '0') => S.leave.filter((l) => l.emp === e.id && l.type === type && l.status === 'Approved' && l.from >= from && l.from <= last)
    .reduce((a, l) => a + days(l.from, l.to < last ? l.to : last) + 1, 0);
  const service = (e, last) => Math.max(0, days(e.joined, last) + 1 - taken(e, 'Unpaid leave', last)) / 365;
  const gratuity = (e, last) => {
    const y = service(e, last), day = e.basic / 30, ok = e.eos !== 'no' && y >= 1;
    const first = ok ? r2(Math.min(y, 5) * 21 * day) : 0, after = ok ? r2(Math.max(0, y - 5) * 30 * day) : 0;
    return { y, first, after, total: Math.min(r2(first + after), r2(e.basic * 24)) };
  };
  // Annual leave earned this year up to the last day, minus what was taken.
  const leaveDue = (e, last) => { const jan = last.slice(0, 4) + '-01-01', from = e.joined > jan ? e.joined : jan; return Math.max(0, Math.round((30 * (days(from, last) + 1) / 365 - taken(e, 'Annual', last, jan)) * 10) / 10); };
  // Days worked in the month that has not been paid yet.
  const salaryDue = (e, last) => {
    if (last.slice(0, 7) !== nextMonth()) return 0;
    const start = e.joined.slice(0, 7) === last.slice(0, 7) ? +e.joined.slice(8) : 1, end = addDays(last, 1).endsWith('-01') ? 30 : +last.slice(8);
    return r2((e.basic + e.allow) * Math.max(0, Math.min(30, end - start + 1)) / 30);
  };
  const settleSum = (x) => r2(x.first + x.after - x.capped + x.leavePay + x.salary - x.ded);

  /* ---------- Screens ---------- */
  const NAV = [
    ['', [['home', 'Home', 'home']]],
    ['E-invoicing', [['invoices', 'Invoices', 'doc'], ['quotes', 'Quotations', 'quote'], ['bills', 'Supplier bills', 'inbox'], ['customers', 'Customers', 'users'], ['products', 'Products', 'box'], ['vat', 'VAT report', 'chart']]],
    ['Bank', [['bank', 'Bank & cash', 'bank']]],
    ['HR', [['employees', 'Employees', 'person'], ['payroll', 'Payroll', 'card'], ['eos', 'End of service', 'gift']]],
    ['Company', [['users', 'Users', 'lock'], ['settings', 'Settings', 'gear']]]
  ];
  const PARENT = { invoice: 'invoices', new: 'invoices', payslip: 'payroll', quote: 'quotes', newquote: 'quotes', settle: 'eos', settlement: 'eos' };
  const ui = { inv: 'All', acct: 'a1', hr: 'Team', period: '2026-Q4' };
  const screens = {};

  screens.home = () => {
    const rej = issued().filter((i) => i.net === 'Rejected'), over = issued().filter((i) => payStatus(i) === 'Overdue');
    const appr = S.bills.filter((b) => b.status === 'To approve'), un = unmatched(), lv = S.leave.filter((l) => l.status === 'Waiting');
    const visa = S.emps.filter((e) => days(TODAY, e.visa) <= 60);
    const ready = S.quotes.filter((q) => q.status === 'Accepted');
    const m = nextMonth(), toBuy = S.bills.filter((b) => b.status !== 'Paid'), v = vat('2026-Q4');
    const todo = [
      rej.length && ['bad', t('Rejected invoices to fix: {n}', { n: rej.length }), '#invoice/' + rej[0].no],
      over.length && ['bad', t('Overdue invoices: {n}', { n: over.length }), '#invoices'],
      ready.length && ['info', t('Accepted quotations to invoice: {n}', { n: ready.length }), '#quotes'],
      appr.length && ['warn', t('Supplier bills to approve: {n}', { n: appr.length }), '#bills'],
      un.length && ['warn', t('Bank lines to match: {n}', { n: un.length }), '#bank'],
      m <= TODAY.slice(0, 7) && S.emps.length && ['info', t('Pay salaries for {m}', { m: monthName(m) }), '#payroll'],
      lv.length && ['info', t('Leave requests waiting: {n}', { n: lv.length }), '#employees'],
      visa.length && ['warn', t('Visa expires soon: {n}', { n: esc(visa.map((e) => e.name).join(', ')) }), '#employees']
    ].filter((x) => x && can(PARENT[x[2].slice(1).split('/')[0]] || x[2].slice(1)));
    return head(t('Home'), esc(S.company.name) + ' · ' + dt(TODAY), can('invoices') ? `<a class="btn primary" href="#new">${icon('plus', 16)}${t('New invoice')}</a>` : '') +
      kpis([['bank', 'Money in bank and cash', aed(cash())], ['invoices', 'Customers owe you', aed(sum(issued(), owed))], ['bills', 'You owe suppliers', aed(sum(toBuy, billTotal))], ['vat', 'VAT to pay this quarter', aed(v.net), t('Due {d}', { d: dt(v.due) })],
        ['quotes', 'Open quotations', aed(sum(S.quotes.filter((q) => ['Sent', 'Accepted'].includes(quoteStatus(q))), (q) => totals(q).total))], ['employees', 'Employees', S.emps.length], ['eos', 'End-of-service pay earned so far', aed(sum(S.emps, (e) => gratuity(e, TODAY).total))]].filter((k) => can(k[0])).slice(0, 4).map((k) => k.slice(1))) +
      `<div class="row"><div class="card col-2"><div class="card-head"><h2>${t('To do')}</h2></div>${todo.length
        ? todo.map(([c, s, h]) => `<a class="todo" href="${h}"><span class="dot" style="background:var(--${c})"></span>${s}<span class="go">${icon('next', 16, 'flip')}</span></a>`).join('')
        : `<div class="empty">${t('Nothing to do. You are up to date.')}</div>`}</div>
      <div class="card pad stack col-1"><h2>${t('UAE e-invoicing')}</h2><div style="font-size:26px;font-weight:700">${t('{n} days', { n: days(TODAY, GO_LIVE) })}</div>
        <div class="muted">${t('until e-invoicing is mandatory for businesses with revenue under AED 50 million ({d}).', { d: dt(GO_LIVE) })}</div>
        <div class="muted">${t('You must appoint an accredited provider by {d}.', { d: dt('2027-03-31') })}</div></div></div>`;
  };

  /* Invoices */
  screens.invoices = () => {
    const F = { All: () => 1, Unpaid: (i) => owed(i) > 0, Rejected: (i) => i.net === 'Rejected', Draft: (i) => i.net === 'Draft' };
    const list = S.invoices.filter(F[ui.inv]).slice().reverse();
    return head(t('Invoices'), t('Sent to business customers as e-invoices automatically'), `<a class="btn primary" href="#new">${icon('plus', 16)}${t('New invoice')}</a>`) +
      tabs(Object.keys(F), ui.inv, 'invTab') +
      `<div class="card">${table([['Number'], ['Customer'], ['Date'], ['Amount', 1], ['Payment'], ['E-invoice']], list.map((i) => [
        `<a class="plain" href="#${i.net === 'Draft' ? 'new' : 'invoice'}/${i.no}">${i.no}</a>`, esc(cust(i.cust).name), dt(i.date), aed((i.kind === 'CN' ? -1 : 1) * totals(i).total), chip(payStatus(i)), i.net === 'Draft' ? '—' : chip(i.net)]), 'No invoices here.')}</div>`;
  };

  const itemTable = (lines) => table([['Description'], ['Qty', 1], ['Price', 1], ['VAT', 1], ['Amount', 1]], lines.map((l) => [esc(l.d), l.q, fmt(l.p), l.v === '5' ? '5%' : l.v === '0' ? '0%' : t('Exempt'), fmt(lineNet(l))]), '');
  const totalBox = (T) => `<div class="totals"><div class="kv"><span>${t('Subtotal')}</span>${aed(T.net)}</div><div class="kv"><span>${t('VAT')}</span>${aed(T.vat)}</div><div class="kv big"><span>${t('Total')}</span>${aed(T.total)}</div></div>`;
  const paperHead = (en, ar) => `<div style="display:flex;justify-content:space-between;gap:16px;flex-wrap:wrap;border-bottom:3px solid var(--brand);padding-bottom:16px">
          <div style="display:flex;gap:12px;align-items:center">${logo(48)}<div><b>${esc(S.company.name)}</b><div dir="rtl" lang="ar" class="small ar-name">${esc(S.company.nameAr)}</div><div class="small muted">TRN ${esc(S.company.trn)} · ${esc(S.company.address)}</div></div></div>
          <div style="text-align:end"><b style="font-size:18px">${en}</b><div dir="rtl" lang="ar">${ar}</div></div></div>`;

  screens.invoice = (no) => {
    const i = S.invoices.find((x) => x.no === no && x.net !== 'Draft'); if (!i) return screens.invoices();
    const c = cust(i.cust), T = totals(i), o = owed(i), cn = i.kind === 'CN', credited = creditOf(no);
    const pays = S.tx.filter((x) => x.ref === no);
    return backLink('#invoices', 'Invoices') + head(`${no} ${chip(payStatus(i))}`, esc(c.name),
      (o > 0 && i.net !== 'Rejected' ? btn('Record payment', 'pay', no, 'primary') : '') + `<button class="btn" data-act="print">${t('Print or save PDF')}</button>` +
      (!cn && !credited && !i.paid ? btn('Cancel with credit note', 'credit', no, 'danger') : '')) +
      (i.net === 'Rejected' ? `<div class="banner bad no-print"><div style="flex:1 1 260px"><b>${t('This e-invoice was rejected.')}</b><div>${t('The customer\'s TRN was not found. Check it with the customer, correct it and send again.')}</div></div>${btn('Correct TRN and resend', 'fixTrn', no, 'primary')}</div>` : '') +
      `<div class="row"><div class="card paper col-2">
        ${paperHead(cn ? 'TAX CREDIT NOTE' : 'TAX INVOICE', cn ? 'إشعار دائن ضريبي' : 'فاتورة ضريبية')}
        <div class="grid g3"><div><div class="small muted">${t('Bill to')}</div><b>${esc(c.name)}</b>${c.trn ? `<div class="small muted">TRN ${esc(c.trn)}</div>` : ''}</div>
          <div><div class="small muted">${t('Date')}</div>${dt(i.date)}${cn ? `<div class="small muted">${t('For invoice')} ${i.against}</div>` : `<div class="small muted">${t('Due {d}', { d: dt(i.due) })}</div>`}</div></div>
        ${itemTable(i.lines)}
        ${totalBox(T)}</div>
      <div class="col-1 stack no-print"><div class="card pad stack"><h2>${t('E-invoice')}</h2><div>${chip(i.net)}</div><div class="small muted">${t({ Delivered: 'Delivered to the customer and reported to the tax authority.', Waiting: 'Sent. Waiting for confirmation from the network.', Rejected: 'Not delivered. See the message above.', 'Not needed': 'Private customers without a TRN get a normal PDF invoice.' }[i.net])}</div></div>
        ${cn ? '' : `<div class="card pad stack"><h2>${t('Payment')}</h2>${pays.map((p) => `<div class="kv"><span>${dt(p.date)}</span>${aed(p.amt)}</div>`).join('')}<div class="kv"><span>${t('Still to pay')}</span><b>${aed(o)}</b></div>${credited ? `<a class="plain" href="#invoice/${credited.no}">${t('Credit note')} ${credited.no}</a>` : ''}</div>`}</div></div>`;
  };

  let D = null; // invoice or quotation being written
  const editor = (kind, no) => {
    const q = kind === 'QT', old = no && (q ? S.quotes.find((x) => x.no === no && x.status === 'Sent') : S.invoices.find((i) => i.no === no && i.net === 'Draft'));
    D = old ? JSON.parse(JSON.stringify(old)) : { no: nextNo(kind), kind, cust: S.customers[0] ? S.customers[0].id : '', date: TODAY, due: addDays(TODAY, q ? 14 : 30), lines: [{ d: '', q: 1, p: 0, v: '5' }], ...(q ? { status: 'Sent' } : { net: 'Draft', paid: 0 }) };
    return backLink(q ? '#quotes' : '#invoices', q ? 'Quotations' : 'Invoices') + head(t(q ? (old ? 'Edit quotation' : 'New quotation') : old ? 'Edit draft' : 'New invoice'), D.no + (D.from ? ' · ' + t('From quotation {n}', { n: D.from }) : '')) +
      `<div class="card pad stack" id="invForm"><div class="grid g3">
        <label class="fld">${t('Customer')}<select data-f="cust">${S.customers.map((c) => `<option value="${c.id}" ${c.id === D.cust ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}</select></label>
        <label class="fld">${t('Date')}<input type="date" data-f="date" value="${D.date}"></label><label class="fld">${t(q ? 'Valid until' : 'Due date')}<input type="date" data-f="due" value="${D.due}"></label></div>
        <div class="small muted" id="custNote"></div><h2>${t('Items')}</h2><datalist id="prods">${S.products.map((p) => `<option value="${esc(p.name)}">AED ${fmt(p.price)}</option>`).join('')}</datalist><div class="stack" id="lines"></div>
        <button class="btn sm" data-act="addLine" style="align-self:flex-start">${icon('plus', 14)}${t('Add item')}</button>
        <div class="totals" id="invTot"></div><div class="fld"><span class="er" id="invErr" role="alert"></span></div>
        <div class="actions" style="justify-content:flex-end">${q ? btn('Save quotation', 'saveQuote', '', 'primary') : (old ? btn('Delete draft', 'delDraft', D.no, 'danger') : '') + btn('Save draft', 'saveInv', 'draft') + btn('Send invoice', 'saveInv', 'send', 'primary')}</div></div>`;
  };
  screens.new = (no) => editor('INV', no);
  screens.newquote = (no) => editor('QT', no);
  const drawLines = () => {
    document.getElementById('lines').innerHTML = D.lines.map((l, n) => `<div class="line">
      <label class="fld">${t('Description')}<input list="prods" placeholder="${t('Choose a product or type')}" data-l="${n}" data-f="d" value="${esc(l.d)}"></label><label class="fld">${t('Qty')}<input type="number" min="0" step="any" data-l="${n}" data-f="q" value="${l.q}"></label>
      <label class="fld">${t('Price')}<input type="number" min="0" step="0.01" data-l="${n}" data-f="p" value="${l.p}"></label>
      <label class="fld">${t('VAT')}<select data-l="${n}" data-f="v">${[['5', '5%'], ['0', t('0% (zero-rated)')], ['E', t('Exempt')]].map(([v, x]) => `<option value="${v}" ${v === l.v ? 'selected' : ''}>${x}</option>`).join('')}</select></label>
      <div class="tot" data-tot="${n}"></div><button class="icon-btn" data-act="delLine" data-id="${n}" aria-label="${t('Remove item')}" ${D.lines.length < 2 ? 'disabled style="visibility:hidden"' : ''}>${icon('x', 16)}</button></div>`).join('');
    drawTotals();
  };
  const drawTotals = () => {
    D.lines.forEach((l, n) => { document.querySelector(`[data-tot="${n}"]`).textContent = fmt(lineNet(l)); });
    const T = totals(D);
    document.getElementById('invTot').innerHTML = `<div class="kv"><span>${t('Subtotal')}</span>${aed(T.net)}</div><div class="kv"><span>${t('VAT')}</span>${aed(T.vat)}</div><div class="kv big"><span>${t('Total')}</span>${aed(T.total)}</div>`;
    document.getElementById('custNote').textContent = D.kind === 'QT' ? '' : t(cust(D.cust).trn ? 'Business customer: this will be sent as an e-invoice.' : 'Private customer without a TRN: a normal PDF invoice is created.');
  };

  /* Quotations */
  screens.quotes = () => head(t('Quotations'), t('Send a price first. When the customer accepts, turn it into an invoice.'), `<a class="btn primary" href="#newquote">${icon('plus', 16)}${t('New quotation')}</a>`) +
    `<div class="card">${table([['Number'], ['Customer'], ['Date'], ['Valid until'], ['Amount', 1], ['Status'], ['']], S.quotes.slice().reverse().map((q) => [`<a class="plain" href="#quote/${q.no}">${q.no}</a>`, esc(cust(q.cust).name), dt(q.date), dt(q.due), aed(totals(q).total), chip(quoteStatus(q)),
      q.status === 'Accepted' ? btn('Create invoice', 'quoteInv', q.no, 'sm primary') : '']), 'No quotations yet.')}</div>`;
  screens.quote = (no) => {
    const q = S.quotes.find((x) => x.no === no); if (!q) return screens.quotes();
    const c = cust(q.cust), inv = q.inv && S.invoices.find((i) => i.no === q.inv);
    return backLink('#quotes', 'Quotations') + head(`${no} ${chip(quoteStatus(q))}`, esc(c.name),
      (q.status === 'Sent' ? btn('Customer accepted', 'quoteYes', no, 'primary') + btn('Declined', 'quoteNo', no) + `<a class="btn" href="#newquote/${no}">${t('Edit')}</a>` : '') + (q.status === 'Accepted' ? btn('Create invoice', 'quoteInv', no, 'primary') : '') +
      (inv ? `<a class="btn" href="#${inv.net === 'Draft' ? 'new' : 'invoice'}/${inv.no}">${t('Open')} ${inv.no}</a>` : '') + `<button class="btn" data-act="print">${t('Print or save PDF')}</button>`) +
      `<div class="card paper" style="max-width:760px">${paperHead('QUOTATION', 'عرض سعر')}<div class="grid g3"><div><div class="small muted">${t('Prepared for')}</div><b>${esc(c.name)}</b></div><div><div class="small muted">${t('Date')}</div>${dt(q.date)}<div class="small muted">${t('Valid until')} ${dt(q.due)}</div></div></div>
      ${itemTable(q.lines)}${totalBox(totals(q))}<div class="small muted">${t('This is a price offer, not a tax invoice.')}</div></div>`;
  };

  /* Products */
  screens.products = () => head(t('Products'), t('Choose these on invoices and quotations: price and VAT fill in by themselves'), btn('Add product', 'prodForm', '', 'primary add')) +
    `<div class="card">${table([['Name'], ['Price before VAT', 1], ['VAT'], ['']], S.products.map((p) => [`<b>${esc(p.name)}</b>`, aed(p.price), p.v === '5' ? '5%' : p.v === '0' ? t('0% (zero-rated)') : t('Exempt'), `<span style="display:flex;gap:6px;justify-content:flex-end">${btn('Edit', 'prodForm', p.id, 'sm')}${btn('Delete', 'delProd', p.id, 'sm danger')}</span>`]), 'No products yet.')}</div>`;

  /* Supplier bills */
  screens.bills = () => head(t('Supplier bills'), t('E-invoices from suppliers arrive here. Approve them, then pay.'), btn('Add bill', 'addBill', '', 'primary add')) +
    `<div class="card">${table([['Number'], ['Supplier'], ['Date'], ['VAT', 1], ['Total', 1], ['Status'], ['']], S.bills.slice().sort((a, b) => (a.date < b.date ? 1 : -1)).map((b) => [
      `<b>${esc(b.no)}</b>`, esc(b.supplier), dt(b.date), fmt(b.vat), aed(billTotal(b)), chip(b.status),
      b.status === 'To approve' ? btn('Approve', 'approveBill', b.no, 'sm primary') : b.status === 'Approved' ? btn('Pay', 'payBill', b.no, 'sm') : '']), 'No bills yet.')}</div>`;

  /* Customers */
  screens.customers = () => head(t('Customers'), t('A business customer needs a TRN to receive e-invoices'), btn('Add customer', 'custForm', '', 'primary add')) +
    `<div class="card">${table([['Name'], ['TRN'], ['Email'], ['Owes you', 1], ['']], S.customers.map((c) => [
      `<b>${esc(c.name)}</b>`, c.trn ? esc(c.trn) : `<span class="muted">${t('Private customer')}</span>`, esc(c.email), aed(sum(issued().filter((i) => i.cust === c.id), owed)), btn('Edit', 'custForm', c.id, 'sm')]), 'No customers yet.')}</div>`;

  /* VAT */
  screens.vat = () => {
    const v = vat(ui.period);
    const line = (l, a, bold) => `<div class="kv" ${bold ? 'style="font-weight:700"' : ''}><span ${bold ? 'style="color:var(--ink)"' : ''}>${t(l)}</span>${aed(a)}</div>`;
    return head(t('VAT report'), `${dt(v.from)} – ${dt(v.to)}`, `<select class="input" style="width:auto" aria-label="${t('Period')}" id="period">${Object.keys(PERIODS).map((p) => `<option value="${p}" ${p === ui.period ? 'selected' : ''}>${p.split('-').reverse().join(' ')}</option>`).join('')}</select>
      ${btn('Download CSV', 'vatCsv')}<button class="btn" data-act="print">${t('Print or save PDF')}</button>`) +
      kpis([['VAT on sales', aed(v.output)], ['VAT on purchases', aed(v.input)], [v.net < 0 ? 'VAT refund' : 'VAT to pay', aed(Math.abs(v.net)), t('Due {d}', { d: dt(v.due) }), 'brand']]) +
      `<div class="grid g2"><div class="card pad"><h2>${t('Sales')}</h2>${line('Sales at 5%', v.std)}${line('Zero-rated sales', v.zero)}${line('Exempt sales', v.ex)}${line('VAT on sales', v.output, 1)}</div>
      <div class="card pad"><h2>${t('Purchases')}</h2>${line('Approved supplier bills', v.buy)}${line('VAT on purchases', v.input, 1)}</div></div>` +
      (v.pending ? `<div class="banner warn">${t('Bills not approved yet, so their VAT is not included: {n}', { n: v.pending })} <a class="btn sm no-print" href="#bills">${t('Supplier bills')}</a></div>` : '') +
      `<div class="small muted">${t('Use these figures to fill in your VAT return on the FTA website (EmaraTax).')}</div>`;
  };

  /* Bank */
  const CATS = ['Bank charges', 'Rent', 'Office costs', 'Fuel and transport', 'Owner withdrawal', 'Other'];
  const refText = (r) => (r.startsWith('Payroll ') ? `${t('Payroll')} ${monthName(r.slice(8))}` : CATS.concat('Transfer', 'Other income', 'Final settlement').includes(r) ? t(r) : esc(r));
  screens.bank = () => {
    const a = by(S.accounts, ui.acct) || S.accounts[0]; ui.acct = a.id;
    const rows = S.tx.filter((x) => x.acct === a.id).slice().sort((x, y) => (x.date < y.date ? 1 : x.date > y.date ? -1 : 0));
    const un = rows.filter((x) => !x.ref).length;
    return head(t('Bank & cash'), t('Every payment, receipt and salary shows up here'), btn('Add account', 'addAcct') + btn('Transfer', 'transfer') + btn('Money in or out', 'addTx', '', 'primary add')) +
      `<div class="grid g3">${S.accounts.map((x) => `<button class="card kpi acct ${x.id === a.id ? 'on' : ''}" aria-pressed="${x.id === a.id}" data-act="acct" data-id="${x.id}"><span class="k">${esc(x.name)} ${esc(x.no)}</span><span class="v">${aed(bal(x.id))}</span><span class="s">${esc(x.bank)}</span></button>`).join('')}</div>
      <div class="card"><div class="card-head"><h2>${esc(a.name)}</h2>${un ? `<span class="chip warn">${t('{n} to match', { n: un })}</span>` : `<span class="chip ok">${t('All matched')}</span>`}</div>
      ${table([['Date'], ['Description'], ['Amount', 1], ['Matched to']], rows.map((x) => {
        const hit = !x.ref && x.amt > 0 && issued().find((i) => owed(i) === x.amt && i.net !== 'Rejected');
        return [dt(x.date), esc(x.desc), `<b style="color:var(--${x.amt > 0 ? 'ok' : 'ink'})">${x.amt > 0 ? '+' : '−'}${fmt(Math.abs(x.amt))}</b>`, x.ref ? refText(x.ref)
          : hit ? `<button class="btn sm primary" data-act="match" data-id="${x.id}" data-inv="${hit.no}">${t('Match {n}', { n: hit.no })}</button>` : btn('Choose category', 'categorise', x.id, 'sm')];
      }), 'No transactions yet.')}</div>`;
  };

  /* HR */
  const leaveDays = (l) => days(l.from, l.to) + 1;
  const leaveLeft = (e) => 30 - S.leave.filter((l) => l.emp === e.id && l.type === 'Annual' && l.status === 'Approved' && l.from.startsWith(TODAY.slice(0, 4))).reduce((a, l) => a + leaveDays(l), 0);
  screens.employees = () => {
    const wait = S.leave.filter((l) => l.status === 'Waiting').length;
    return head(t('Employees'), t('Employees: {n}', { n: S.emps.length }), ui.hr === 'Team' ? btn('Add employee', 'empForm', '', 'primary add') : btn('Add leave', 'addLeave', '', 'primary add')) +
      tabs(['Team', 'Leave'], ui.hr, 'hrTab') + (wait && ui.hr === 'Team' ? `<div class="banner warn">${t('Leave requests waiting: {n}', { n: wait })} <button class="btn sm" data-act="hrTab" data-id="Leave">${t('Open')}</button></div>` : '') +
      `<div class="card">${ui.hr === 'Team'
        ? table([['Name'], ['Job'], ['Monthly salary', 1], ['Annual leave left'], ['Visa expires'], ['']], S.emps.map((e) => [`<b>${esc(e.name)}</b>`, t(e.job) === e.job ? esc(e.job) : t(e.job), aed(e.basic + e.allow), t('{n} days', { n: leaveLeft(e) }), days(TODAY, e.visa) <= 60 ? `<span class="chip warn">${dt(e.visa)}</span>` : dt(e.visa), btn('Edit', 'empForm', e.id, 'sm')]), 'No employees yet.')
        : table([['Employee'], ['Type'], ['From'], ['To'], ['Days', 1], ['Status'], ['']], S.leave.slice().reverse().map((l) => [`<b>${esc((by(S.emps, l.emp) || l).name || '—')}</b>`, t(l.type), dt(l.from), dt(l.to), leaveDays(l), chip(l.status), l.status === 'Waiting' ? `<span style="display:flex;gap:6px">${btn('Approve', 'leaveOk', l.id, 'sm primary')}${btn('Reject', 'leaveNo', l.id, 'sm danger')}</span>` : '']), 'No leave yet.')}</div>`;
  };

  screens.payroll = () => {
    const m = nextMonth(), L = runLines(), early = m > TODAY.slice(0, 7);
    return head(t('Payroll'), t('Pay everyone in one step. The bank is updated automatically.')) +
      (early ? `<div class="banner ok">${t('All salaries are paid. The next payroll is {m}.', { m: monthName(m) })}</div>`
        : !L.length ? `<div class="card empty">${t('Add employees first.')}</div>`
        : `<div class="card"><div class="card-head"><h2>${monthName(m)}</h2>${chip('Unpaid')}</div>
      ${table([['Employee'], ['Basic', 1], ['Allowances', 1], ['Extra pay', 1], ['Deductions', 1], ['Net pay', 1]], L.map((l) => [`<b>${esc(l.name)}</b>`, fmt(l.basic), fmt(l.allow),
        ...['add', 'ded'].map((k) => `<input class="input mini" type="number" min="0" step="0.01" value="${l[k]}" data-adj="${l.emp}" data-k="${k}" aria-label="${t(k === 'add' ? 'Extra pay' : 'Deductions')} ${esc(l.name)}">`), `<b data-net="${l.emp}">${fmt(netPay(l))}</b>`]), '')}
      <div class="card-head" style="border-top:1px solid var(--line);flex-wrap:wrap"><div>${t('Total to pay')} <b style="font-size:19px" id="payTot">${aed(sum(L, netPay))}</b></div><div class="actions">${btn('Download salary file', 'salaryCsv', 'next')}${btn('Pay salaries', 'runPay', '', 'primary')}${can('bank') ? '' : `<span class="small muted">${t('The owner or accountant makes the payment.')}</span>`}</div></div></div>`) +
      `<div class="card"><div class="card-head"><h2>${t('Paid months')}</h2></div>${S.runs.slice().reverse().map((r) => `<div style="border-top:1px solid var(--line)"><div class="card-head"><b>${monthName(r.month)}</b><span>${aed(sum(r.lines, netPay))}</span></div>
        ${table([['Employee'], ['Net pay', 1], ['']], r.lines.map((l) => [esc(l.name), fmt(netPay(l)), `<a class="plain" href="#payslip/${r.month}/${l.emp}">${t('Payslip')}</a>`]), '')}</div>`).join('')}</div>
      <div class="small muted">${t('Salaries in the UAE are paid through WPS. The salary file is a simple list; your bank decides the exact WPS file format.')}</div>`;
  };

  screens.payslip = (month, emp) => {
    const r = S.runs.find((x) => x.month === month), l = r && r.lines.find((x) => x.emp === emp); if (!l) return screens.payroll();
    const kv = (k, v) => `<div class="kv"><span>${t(k)}</span>${v}</div>`;
    return backLink('#payroll', 'Payroll') + head(t('Payslip'), `${esc(l.name)} · ${monthName(month)}`, `<button class="btn primary" data-act="print">${t('Print or save PDF')}</button>`) +
      `<div class="card paper" style="max-width:640px"><div style="display:flex;gap:12px;align-items:center;border-bottom:3px solid var(--brand);padding-bottom:16px">${logo(48)}<div><b>${esc(S.company.name)}</b><div class="small muted">${esc(S.company.address)}</div></div></div>
      <div>${kv('Employee', `<b>${esc(l.name)}</b>`)}${kv('Job', esc(t(l.job)))}${kv('Paid on', dt(r.date))}${kv('IBAN', esc(l.iban))}</div>
      <div>${kv('Basic', aed(l.basic))}${kv('Allowances', aed(l.allow))}${kv('Extra pay', aed(l.add))}${kv('Deductions', aed(-l.ded))}</div><div class="totals"><div class="kv big"><span>${t('Net pay')}</span>${aed(netPay(l))}</div></div></div>`;
  };

  /* End of service */
  const years = (y) => t('{n} years', { n: (Math.floor(y * 10) / 10).toFixed(1) });
  screens.eos = () => head(t('End of service'), t('What each employee would get if they left today')) +
    kpis([['Total earned so far', aed(sum(S.emps, (e) => gratuity(e, TODAY).total)), t('Keep this money aside')]]) +
    `<div class="card">${table([['Employee'], ['Joined'], ['Service'], ['Basic', 1], ['End-of-service pay', 1], ['']], S.emps.map((e) => { const g = gratuity(e, TODAY); return [`<b>${esc(e.name)}</b>`, dt(e.joined), years(g.y), fmt(e.basic),
      g.total ? aed(g.total) : `<span class="muted">${t(e.eos === 'no' ? 'Pension instead' : 'Less than 1 year')}</span>`, `<a class="btn sm" href="#settle/${e.id}">${t('Employee is leaving')}</a>`]; }), 'No employees yet.')}</div>` +
    (S.settlements.length ? `<div class="card"><div class="card-head"><h2>${t('Final settlements')}</h2></div>${table([['Employee'], ['Last day'], ['Paid', 1], ['']], S.settlements.slice().reverse().map((x) => [`<b>${esc(x.name)}</b>`, dt(x.last), aed(settleSum(x)), `<a class="plain" href="#settlement/${x.id}">${t('Statement')}</a>`]), '')}</div>` : '') +
    `<div class="card pad stack"><h2>${t('How it is calculated')}</h2><div>${t('After one full year: 21 days of basic salary for each of the first 5 years, then 30 days for each extra year. Unpaid leave does not count. The maximum is two years of pay.')}</div>
      <div class="small muted">${t('Based on the UAE Labour Law for private companies. UAE and GCC nationals usually get a pension instead. Free zones such as DIFC have their own rules. Check the final amount before you pay.')}</div></div>`;

  let E = null; // settlement being prepared
  const settleCalc = () => { const e = by(S.emps, E.emp), g = gratuity(e, E.last); return { emp: e.id, name: e.name, job: e.job, joined: e.joined, last: E.last, basic: e.basic, y: g.y, first: g.first, after: g.after, capped: r2(g.first + g.after - g.total), leaveDays: E.leave, leavePay: r2(E.leave * e.basic / 30), salary: E.salary, ded: E.ded }; };
  const settleRows = (x) => [['End of service, first 5 years', x.first], ['End of service, after 5 years', x.after], ...(x.capped ? [['Above the two-year maximum', -x.capped]] : []), ['Unused annual leave', x.leavePay], ['Salary not paid yet', x.salary], ['Deductions', -x.ded]]
    .map(([l, a]) => `<div class="kv"><span>${t(l)}</span>${aed(a)}</div>`).join('') + `<div class="kv big"><span>${t('Total to pay')}</span>${aed(settleSum(x))}</div>`;
  screens.settle = (id) => {
    const e = by(S.emps, id); if (!e) return screens.eos();
    E = { emp: id, last: TODAY, leave: leaveDue(e, TODAY), salary: salaryDue(e, TODAY), ded: 0 };
    const f = (k, l, hint) => `<label class="fld">${t(l)}<input type="number" min="0" step="any" data-s="${k}" value="${E[k]}">${hint ? `<span class="hint">${t(hint)}</span>` : ''}</label>`;
    return backLink('#eos', 'End of service') + head(t('Final settlement'), `<bdi>${esc(e.name)}</bdi> · ${t('Joined')} ${dt(e.joined)}`) +
      `<div class="row"><div class="card pad stack col-1"><label class="fld">${t('Last working day')}<input type="date" data-s="last" value="${E.last}"><span class="er" id="lastErr" role="alert"></span></label>
        ${f('leave', 'Unused annual leave (days)', 'Filled in from the leave list. Change it if needed.')}${f('salary', 'Salary not paid yet (AED)', 'Days worked since the last payroll.')}${f('ded', 'Deductions (AED)', 'For example a loan the employee still owes.')}</div>
      <div class="card pad stack col-1"><h2>${t('Settlement')}</h2><div id="settleOut"></div>${btn('Pay and close', 'paySettle', id, 'primary')}${can('bank') ? '' : `<div class="small muted">${t('The owner or accountant makes the payment.')}</div>`}
        <div class="small muted">${t('The employee is then removed from the team and payroll.')}</div></div></div>`;
  };
  const settleErr = () => { const e = by(S.emps, E.emp); return !E.last || E.last < e.joined ? 'The last day must be after the joining date.' : E.last.slice(0, 7) > nextMonth() ? 'Pay the earlier salaries first.' : settleSum(settleCalc()) < 0 ? 'The deductions are more than the settlement.' : ''; };
  const drawSettle = () => {
    const er = settleErr(); document.getElementById('lastErr').textContent = er ? t(er) : ''; const p = document.querySelector('[data-act=paySettle]'); if (p) p.disabled = !!er;
    const bad = !E.last || E.last < by(S.emps, E.emp).joined;
    document.getElementById('settleOut').innerHTML = bad ? '' : `<div class="kv"><span>${t('Service')}</span><b>${years(settleCalc().y)}</b></div>${settleRows(settleCalc())}`;
  };
  screens.settlement = (id) => {
    const x = by(S.settlements, id); if (!x) return screens.eos();
    return backLink('#eos', 'End of service') + head(t('Final settlement'), esc(x.name), `<button class="btn primary" data-act="print">${t('Print or save PDF')}</button>`) +
      `<div class="card paper" style="max-width:640px">${paperHead('FINAL SETTLEMENT', 'تسوية نهائية')}<div>${[['Employee', `<b>${esc(x.name)}</b>`], ['Job', esc(t(x.job))], ['Joined', dt(x.joined)], ['Last day', dt(x.last)], ['Service', years(x.y)], ['Basic', aed(x.basic)], ['Unused annual leave (days)', x.leaveDays]].map(([k, v]) => `<div class="kv"><span>${t(k)}</span><span style="color:var(--ink)">${v}</span></div>`).join('')}</div>
      <div class="totals" style="width:100%">${settleRows(x)}</div><div style="display:flex;justify-content:space-between;gap:20px;flex-wrap:wrap;padding-top:36px">${['Employee signature', 'Company signature'].map((l) => `<div class="small" style="min-width:180px;border-top:1px solid var(--ink);padding-top:6px">${t(l)}</div>`).join('')}</div></div>`;
  };

  /* Users */
  const ROLE_TEXT = { Owner: 'Everything, including users and settings', Accountant: 'Invoices, bills, VAT, bank and payroll', Sales: 'Customers, products, quotations and invoices', HR: 'Employees, leave and preparing payroll' };
  screens.users = () => head(t('Users'), t('Each person signs in and sees only what their role allows'), btn('Add user', 'userForm', '', 'primary add')) +
    `<div class="card">${table([['Name'], ['Email'], ['Role'], ['Status'], ['']], S.users.map((u) => [`<b>${esc(u.name)}</b>${u.id === me().id ? ` <span class="muted">(${t('you')})</span>` : ''}`, esc(u.email), t(u.role), chip(u.active ? 'Active' : 'Off'),
      `<span style="display:flex;gap:6px;justify-content:flex-end">${btn('Edit', 'userForm', u.id, 'sm')}${u.id === me().id ? '' : btn(u.active ? 'Turn off' : 'Turn on', 'userActive', u.id, 'sm' + (u.active ? ' danger' : ''))}</span>`]), '')}</div>
    <div class="card pad"><h2>${t('Roles')}</h2>${Object.keys(ROLES).map((r) => `<div class="kv"><b>${t(r)}</b><span class="muted" style="text-align:end">${t(ROLE_TEXT[r])}</span></div>`).join('')}</div>`;
  const login = () => `<div class="login"><div style="display:flex;align-items:center;gap:12px">${logo(44)}<div><b style="font-size:17px">${esc(S.company.name)}</b><div class="small muted">${t('Demo with sample data')}</div></div></div>
    <form class="card pad stack" id="loginForm" novalidate><h1 style="margin:0;font-size:22px">${t('Sign in')}</h1><label class="fld">${t('Email')}<input name="email" type="email" autocomplete="off"></label><label class="fld">${t('Password')}<input name="pw" type="password" autocomplete="off"></label>
      <div class="fld"><span class="er" id="loginErr" role="alert"></span></div><button class="btn primary" style="justify-content:center">${t('Sign in')}</button><div class="small muted">${t('The password for every demo user is')} <b dir="ltr">${DEMO_PW}</b></div></form>
    <div class="card"><div class="card-head"><h2>${t('Or try a role')}</h2></div>${S.users.filter((u) => u.active).map((u) => `<button class="todo" data-act="enter" data-id="${u.id}"><span><b>${esc(u.name)}</b> · ${t(u.role)}<br><span class="small muted">${t(ROLE_TEXT[u.role])}</span></span><span class="go">${icon('next', 16, 'flip')}</span></button>`).join('')}</div>
    <div class="small muted">${t('This sign-in shows how roles work. It is not real security, so do not enter private data.')}</div></div>`;

  /* Settings */
  const COLORS = ['#0F766E', '#1D4ED8', '#7C3AED', '#B45309', '#BE123C', '#374151'];
  screens.settings = () => {
    const c = S.company, f = (k, l, extra = '') => `<label class="fld">${t(l)}<input data-c="${k}" value="${esc(c[k])}" ${extra}><span class="er" data-er="${k}"></span></label>`;
    return head(t('Settings'), t('Your name, logo and colour appear in the app and on invoices')) +
      `<div class="row"><div class="card pad stack col-2"><h2>${t('Company')}</h2><div style="display:flex;gap:14px;align-items:center;flex-wrap:wrap">${logo(64)}<label class="btn">${t('Upload logo')}<input type="file" id="logoFile" accept="image/*" hidden></label>${c.logo ? btn('Remove logo', 'rmLogo', '', 'danger') : ''}</div>
        <div class="grid g3">${f('name', 'Company name')}${f('nameAr', 'Name in Arabic', 'dir="rtl" lang="ar"')}${f('trn', 'TRN (15 digits)', 'inputmode="numeric"')}${f('address', 'Address')}</div>
        <div class="fld">${t('Colour')}<div class="swatches">${COLORS.map((x) => `<button class="swatch ${x === c.color ? 'on' : ''}" style="background:${x}" data-act="color" data-id="${x}" aria-label="${x}" aria-pressed="${x === c.color}"></button>`).join('')}</div></div>
        ${btn('Save', 'saveCo', '', 'primary').replace('<button', '<button style="align-self:flex-start"')}</div>
      <div class="col-1 stack"><div class="card pad stack"><h2>${t('E-invoicing provider')}</h2><div><span class="chip ok">${t('Connected (demo)')}</span></div><div class="small muted">${t('In the real product an accredited service provider sends your invoices. This demo does not send anything.')}</div></div>
        <div class="card pad stack"><h2>${t('Demo data')}</h2><div class="small muted">${t('Everything you type is saved only in this browser.')}</div>${btn('Start again with sample data', 'reset', '', 'danger')}</div></div></div>`;
  };

  /* ---------- Shell ---------- */
  function logo(size) {
    const c = S.company, ini = (c.name.match(/\b[A-Za-z\u0600-\u06FF]/g) || ['•']).slice(0, 2).join('').toUpperCase();
    return `<div class="logo-tile" style="width:${size}px;height:${size}px;${c.logo ? 'background:#fff' : ''}">${c.logo ? `<img src="${esc(c.logo)}" alt="" style="width:100%;height:100%;object-fit:contain">` : ini}</div>`;
  }
  const route = () => { let h = 'home'; try { h = decodeURIComponent((location.hash || '#home').slice(1)); } catch (e) { /* broken link */ }
    const [k, ...p] = h.split('/'); return Object.prototype.hasOwnProperty.call(screens, k) && can(PARENT[k] || k) ? [k, p] : ['home', []]; };
  const $ = (id) => document.getElementById(id);
  function shell(k) {
    const root = document.documentElement; root.lang = lang; root.dir = lang === 'ar' ? 'rtl' : 'ltr'; root.dataset.theme = theme;
    root.style.setProperty('--brand', S.company.color);
    root.style.setProperty('--brand-dark', '#' + [1, 3, 5].map((i) => Math.max(0, parseInt(S.company.color.slice(i, i + 2), 16) - 24).toString(16).padStart(2, '0')).join(''));
    const cur = PARENT[k] || k;
    $('side').innerHTML = `<a class="tenant" href="#settings">${logo(38)}<div><div class="name">${esc(S.company.name)}</div><div class="sub">${t('Basic plan')}</div></div></a>
      <div class="navs">${NAV.map(([g, items]) => [g, items.filter(([key]) => can(key))]).filter(([, items]) => items.length).map(([g, items]) => `<nav class="nav">${g ? `<div class="label">${t(g)}</div>` : ''}${items.map(([key, l, i]) => `<a href="#${key}" class="${key === cur ? 'active' : ''}" ${key === cur ? 'aria-current="page"' : ''}>${icon(i)}<span>${t(l)}</span></a>`).join('')}</nav>`).join('')}</div>
      <div class="side-foot small" style="color:#9CA3AF">${t('Demo with sample data')}</div>`;
    $('topbar').innerHTML = `${me() ? `<div class="who"><b><bdi>${esc(me().name)}</bdi></b> <span class="muted">${t(me().role)}</span></div>` : ''}<div class="spacer"></div><button class="btn sm" data-act="lang" lang="${lang === 'ar' ? 'en' : 'ar'}">${icon('globe', 16)}${lang === 'ar' ? 'English' : 'العربية'}</button>
      <button class="icon-btn" data-act="theme" aria-label="${t(theme === 'dark' ? 'Light mode' : 'Dark mode')}">${icon(theme === 'dark' ? 'sun' : 'moon')}</button>${me() ? `<button class="btn sm" data-act="signOut">${t('Sign out')}</button>` : ''}`;
  }
  let last = '';
  function go() {
    const [k, p] = route(); shell(k); document.body.classList.toggle('auth', !me());
    if (!me()) { $('view').innerHTML = login(); document.title = t('Sign in') + ' — ' + S.company.name; return; }
    $('view').innerHTML = screens[k](...p);
    if ($('lines')) drawLines();
    if ($('settleOut')) drawSettle();
    document.title = `${$('view').querySelector('h1').textContent.trim()} — ${S.company.name}`;
    if (location.hash !== last) { window.scrollTo(0, 0); last = location.hash; }
    const on = $('side').querySelector('.navs .active'), nv = on && on.closest('.navs');
    if (nv && nv.scrollWidth > nv.clientWidth) nv.scrollLeft += on.getBoundingClientRect().left - nv.getBoundingClientRect().left - 12; // phone: keep the current page visible in the menu
  }
  const done = (msg, hash) => { save(); if (msg) toast(msg); if (hash && location.hash !== hash) location.hash = hash; else go(); };
  let tt; function toast(m) { $('toast').textContent = m; $('toast').classList.add('show'); clearTimeout(tt); tt = setTimeout(() => $('toast').classList.remove('show'), 2800); }

  /* Side panel form. fields: {k,label,type,val,options:[[v,label]],req,check(v,all)=>error} ; save(values) */
  let F = null, opener = null;
  function form(o) {
    F = o; opener = document.activeElement; const el = $('drawer');
    el.innerHTML = `<form novalidate id="dform" style="display:contents"><div class="dh"><h2 id="dt" style="margin:0;font-size:17px">${t(o.title)}</h2><button type="button" class="icon-btn" data-act="close" aria-label="${t('Close')}">${icon('x')}</button></div>
      <div class="db">${o.note ? `<div class="muted">${o.note}</div>` : ''}${o.fields.map((f) => `<label class="fld">${t(f.label)}${f.options ? `<select name="${f.k}">${f.options.map(([v, l]) => `<option value="${esc(v)}" ${v === f.val ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select>`
        : `<input name="${f.k}" type="${f.type || 'text'}" ${f.type === 'number' ? 'min="0" step="0.01"' : ''} value="${esc(f.val)}">`}${f.hint ? `<span class="hint">${t(f.hint)}</span>` : ''}<span class="er" data-e="${f.k}" role="alert"></span></label>`).join('')}</div>
      <div class="df"><button type="button" class="btn" data-act="close">${t('Cancel')}</button><button class="btn ${o.danger ? 'danger' : 'primary'}">${t(o.cta)}</button></div></form>`;
    el.setAttribute('aria-labelledby', 'dt'); el.inert = false; el.setAttribute('aria-hidden', 'false'); el.classList.add('open'); $('overlay').classList.add('open');
    (el.querySelector('.db input,.db select') || el.querySelector('.df .btn')).focus();
  }
  function closeForm() { const el = $('drawer'); el.classList.remove('open'); $('overlay').classList.remove('open'); el.setAttribute('aria-hidden', 'true'); el.inert = true; F = null; if (opener && opener.isConnected) opener.focus(); }
  $('drawer').addEventListener('submit', (e) => {
    e.preventDefault(); const vals = {}; let bad = null;
    F.fields.forEach((f) => { const raw = e.target.elements[f.k].value.trim(); vals[f.k] = f.type === 'number' ? r2(parseFloat(raw) || 0) : raw; });
    F.fields.forEach((f) => {
      const v = vals[f.k], er = f.req && (v === '' || (f.type === 'number' && !(v > 0))) ? 'Please fill this in.' : f.check ? f.check(v, vals) : '';
      $('drawer').querySelector(`[data-e="${f.k}"]`).textContent = er ? t(er) : ''; if (er && !bad) bad = e.target.elements[f.k];
    });
    if (bad) { bad.focus(); return; }
    const fn = F.save; closeForm(); fn(vals);
  });

  const accts = () => S.accounts.map((a) => [a.id, `${a.name} · AED ${fmt(bal(a.id))}`]);
  const enough = (v, all) => (all.amt !== undefined && all.amt > bal(v) ? 'Not enough money in this account.' : '');
  const trnField = (val, req) => ({ k: 'trn', label: 'TRN (15 digits)', val, req, hint: req ? '' : 'Leave empty for a private customer.', check: (v) => (digits(v) && !trnOk(digits(v)) ? 'A TRN has exactly 15 digits.' : '') });
  const csv = (name, rows) => {
    // A leading = + - @ in text would run as a formula in Excel, so prefix it.
    const cell = (c) => `"${(typeof c === 'number' ? String(c) : String(c).replace(/^[=+\-@]/, "'$&")).replace(/"/g, '""')}"`;
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['\ufeff' + rows.map((r) => r.map(cell).join(',')).join('\r\n')], { type: 'text/csv' }));
    a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000); toast(t('File downloaded'));
  };
  // The demo "network": a sent e-invoice is confirmed after a moment.
  const transmit = (inv) => { inv.net = cust(inv.cust).trn ? 'Waiting' : 'Not needed'; if (inv.net === 'Waiting') setTimeout(() => settle(), 1500); };
  const settle = () => { let n = 0; S.invoices.forEach((i) => { if (i.net === 'Waiting') { i.net = 'Delivered'; n++; } }); if (n) { save(); if (!F && ['invoice', 'invoices', 'home'].includes(route()[0])) go(); } };

  const docError = (full) => {
    const er = !D.cust ? 'Add a customer first.' : full && D.lines.some((l) => !l.d.trim() || !(l.q > 0) || !(l.p > 0)) ? 'Each item needs a description, quantity and price.' : !D.date || !D.due || D.due < D.date ? (D.kind === 'QT' ? 'The valid-until date must be after the quotation date.' : 'The due date must be after the invoice date.') : '';
    if (er) $('invErr').textContent = t(er); return er;
  };
  const docData = () => ({ ...D, lines: D.lines.map((l) => ({ ...l, d: l.d.trim(), q: +l.q || 0, p: +l.p || 0 })) });

  /* ---------- Actions ---------- */
  const A = {
    close: closeForm, print: () => window.print(),
    lang: () => { lang = lang === 'ar' ? 'en' : 'ar'; store.set('einv-basic.lang', lang); go(); },
    theme: () => { theme = theme === 'dark' ? 'light' : 'dark'; store.set('einv-basic.theme', theme); shell(route()[0]); },
    enter: (id) => { store.set('einv-basic.user', id); window.scrollTo(0, 0); go(); },
    signOut: () => { store.set('einv-basic.user', ''); if (location.hash && location.hash !== '#home') location.hash = '#home'; else go(); },
    invTab: (id) => { ui.inv = id; go(); }, hrTab: (id) => { ui.hr = id; go(); }, acct: (id) => { ui.acct = id; go(); },
    addLine: () => { D.lines.push({ d: '', q: 1, p: 0, v: '5' }); drawLines(); $('lines').lastElementChild.querySelector('input').focus(); },
    delLine: (n) => { D.lines.splice(+n, 1); drawLines(); },
    delDraft: (no) => { S.quotes.forEach((q) => { if (q.inv === no) { q.status = 'Accepted'; delete q.inv; } }); S.invoices = S.invoices.filter((i) => i.no !== no); done(t('Draft deleted'), '#invoices'); },
    saveQuote: () => {
      if (docError(true)) return; const q = docData(), at = S.quotes.findIndex((x) => x.no === q.no); if (at < 0) S.quotes.push(q); else S.quotes[at] = q; done(t('Quotation saved'), '#quote/' + q.no);
    },
    quoteYes: (no) => { S.quotes.find((q) => q.no === no).status = 'Accepted'; done(t('Marked as accepted')); },
    quoteNo: (no) => { S.quotes.find((q) => q.no === no).status = 'Declined'; done(t('Marked as declined')); },
    quoteInv: (no) => {
      const q = S.quotes.find((x) => x.no === no); if (q.status !== 'Accepted') return;
      const inv = { no: nextNo('INV'), kind: 'INV', cust: q.cust, from: no, date: TODAY, due: addDays(TODAY, 30), lines: JSON.parse(JSON.stringify(q.lines)), net: 'Draft', paid: 0 };
      S.invoices.push(inv); q.status = 'Invoiced'; q.inv = inv.no; done(t('Draft invoice created. Check it, then send.'), '#new/' + inv.no);
    },
    prodForm: (id) => { const p = by(S.products, id) || { name: '', price: '', v: '5' }; form({ title: id ? 'Edit product' : 'Add product', cta: 'Save', fields: [{ k: 'name', label: 'Name', val: p.name, req: 1, check: (v) => (S.products.some((x) => x.id !== id && x.name.toLowerCase() === v.toLowerCase()) ? 'This product already exists.' : '') }, { k: 'price', label: 'Price before VAT (AED)', type: 'number', val: p.price, req: 1 }, { k: 'v', label: 'VAT', options: [['5', '5%'], ['0', t('0% (zero-rated)')], ['E', t('Exempt')]], val: p.v }], save: (v) => { if (id) Object.assign(p, v); else S.products.push({ id: uid('p'), ...v }); done(t('Saved')); } }); },
    delProd: (id) => form({ title: 'Delete product', note: t('{n} will be removed from the list. Old invoices do not change.', { n: esc(by(S.products, id).name) }), cta: 'Delete', danger: 1, fields: [], save: () => { S.products = S.products.filter((p) => p.id !== id); done(t('Product deleted')); } }),
    userForm: (id) => {
      const u = by(S.users, id) || { name: '', email: '', role: 'Sales' };
      form({ title: id ? 'Edit user' : 'Add user', cta: 'Save', note: id ? '' : t('In the real product the person gets an email to choose their own password.'), fields: [{ k: 'name', label: 'Name', val: u.name, req: 1 }, { k: 'email', label: 'Email', type: 'email', val: u.email, req: 1, check: (v) => (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) ? 'Please enter a correct email.' : S.users.some((x) => x.id !== id && x.email.toLowerCase() === v.toLowerCase()) ? 'This email is already used.' : '') },
        { k: 'role', label: 'Role', options: Object.keys(ROLES).map((r) => [r, t(r)]), val: u.role, check: (v) => (id === me().id && v !== u.role ? 'You cannot change your own role.' : '') }], save: (v) => { if (id) Object.assign(u, v); else S.users.push({ id: uid('u'), active: true, ...v }); done(t('Saved')); } });
    },
    userActive: (id) => { const u = by(S.users, id); if (id === me().id) return; u.active = !u.active; done(t('Saved')); },
    paySettle: (id) => {
      if (settleErr()) return; const x = settleCalc(), tot = settleSum(x);
      form({ title: 'Pay and close', note: `${esc(x.name)} · ${aed(tot)}`, cta: 'Pay and close', fields: [{ k: 'acct', label: 'Paid from', options: accts(), check: (v) => enough(v, { amt: tot }) }], save: (v) => {
        x.id = uid('s'); S.settlements.push(x); if (tot) addTx(v.acct, -tot, x.name, 'Final settlement');
        S.leave = S.leave.filter((l) => l.emp !== id || l.status !== 'Waiting'); S.leave.forEach((l) => { if (l.emp === id) l.name = x.name; });
        S.emps = S.emps.filter((e) => e.id !== id); delete S.adj[id]; done(t('Settlement paid'), '#settlement/' + x.id);
      } });
    },
    saveInv: (how) => {
      if (docError(how === 'send')) return; const inv = docData();
      if (how === 'send') transmit(inv);
      const at = S.invoices.findIndex((i) => i.no === inv.no); if (at < 0) S.invoices.push(inv); else S.invoices[at] = inv;
      done(t(how === 'send' ? 'Invoice sent' : 'Draft saved'), how === 'send' ? '#invoice/' + inv.no : '#invoices');
    },
    pay: (no) => {
      const i = S.invoices.find((x) => x.no === no), o = owed(i);
      form({ title: 'Record payment', note: `${no} · ${esc(cust(i.cust).name)}`, cta: 'Save', fields: [{ k: 'amt', label: 'Amount received (AED)', type: 'number', val: o, req: 1, check: (v) => (v > o ? 'This is more than the customer owes.' : '') }, { k: 'date', label: 'Date', type: 'date', val: TODAY, req: 1 }, { k: 'acct', label: 'Received in', options: accts() }],
        save: (v) => { i.paid = r2(i.paid + v.amt); addTx(v.acct, v.amt, cust(i.cust).name, no, v.date); done(t('Payment saved and added to the bank')); } });
    },
    credit: (no) => form({ title: 'Cancel with credit note', note: t('Issued tax invoices cannot be deleted. A credit note for the full amount cancels {n}.', { n: no }), cta: 'Create credit note', danger: 1, fields: [], save: () => {
      const i = S.invoices.find((x) => x.no === no), cn = { no: nextNo('CN'), kind: 'CN', against: no, cust: i.cust, date: TODAY, due: TODAY, lines: JSON.parse(JSON.stringify(i.lines)), paid: 0 };
      transmit(cn); S.invoices.push(cn); done(t('Credit note created'), '#invoice/' + cn.no);
    } }),
    fixTrn: (no) => { const i = S.invoices.find((x) => x.no === no), c = cust(i.cust); form({ title: 'Correct TRN and resend', note: esc(c.name), cta: 'Save and resend', fields: [{ ...trnField(c.trn, 1), check: (v) => (!trnOk(digits(v)) ? 'A TRN has exactly 15 digits.' : digits(v) === c.trn ? 'This is the same TRN that was rejected.' : '') }], save: (v) => { c.trn = digits(v.trn); transmit(i); done(t('Invoice sent')); } }); },
    custForm: (id) => { const c = by(S.customers, id) || { name: '', trn: '', email: '' }; form({ title: id ? 'Edit customer' : 'Add customer', cta: 'Save', fields: [{ k: 'name', label: 'Name', val: c.name, req: 1 }, trnField(c.trn), { k: 'email', label: 'Email', type: 'email', val: c.email }], save: (v) => { v.trn = digits(v.trn); if (id) Object.assign(c, v); else S.customers.push({ id: uid('c'), ...v }); done(t('Saved')); } }); },
    addBill: () => form({ title: 'Add bill', cta: 'Save', fields: [{ k: 'supplier', label: 'Supplier', val: '', req: 1 }, { k: 'no', label: 'Bill number', val: '', req: 1, check: (v) => (S.bills.some((b) => b.no === v) ? 'This bill number already exists.' : '') }, { k: 'date', label: 'Date', type: 'date', val: TODAY, req: 1 }, { k: 'net', label: 'Amount before VAT (AED)', type: 'number', val: '', req: 1 }, { k: 'rate', label: 'VAT', options: [['5', '5%'], ['0', '0%']], val: '5' }],
      save: (v) => { S.bills.push({ no: v.no, supplier: v.supplier, date: v.date, net: v.net, vat: r2(v.net * v.rate / 100), status: 'To approve' }); done(t('Saved')); } }),
    approveBill: (no) => { S.bills.find((b) => b.no === no).status = 'Approved'; done(t('Bill approved')); },
    payBill: (no) => { const b = S.bills.find((x) => x.no === no); form({ title: 'Pay bill', note: `${esc(b.supplier)} · ${aed(billTotal(b))}`, cta: 'Record payment', fields: [{ k: 'acct', label: 'Paid from', options: accts(), check: (v) => enough(v, { amt: billTotal(b) }) }, { k: 'date', label: 'Date', type: 'date', val: TODAY, req: 1 }], save: (v) => { b.status = 'Paid'; addTx(v.acct, -billTotal(b), b.supplier, b.no, v.date); done(t('Payment saved and added to the bank')); } }); },
    addAcct: () => form({ title: 'Add account', cta: 'Save', fields: [{ k: 'name', label: 'Account name', val: '', req: 1 }, { k: 'bank', label: 'Bank', val: '' }, { k: 'open', label: 'Opening balance (AED)', type: 'number', val: 0 }], save: (v) => { const id = uid('a'); S.accounts.push({ id, no: '', ...v }); ui.acct = id; done(t('Saved')); } }),
    transfer: () => { const o = accts(); form({ title: 'Transfer', cta: 'Save', fields: [{ k: 'from', label: 'From', options: o, val: o[0][0], check: enough }, { k: 'to', label: 'To', options: o, val: (o[1] || o[0])[0], check: (v, all) => (v === all.from ? 'Choose two different accounts.' : '') }, { k: 'amt', label: 'Amount (AED)', type: 'number', val: '', req: 1 }], save: (v) => { addTx(v.from, -v.amt, by(S.accounts, v.to).name, 'Transfer'); addTx(v.to, v.amt, by(S.accounts, v.from).name, 'Transfer'); done(t('Saved')); } }); },
    addTx: () => form({ title: 'Money in or out', cta: 'Save', fields: [{ k: 'dir', label: 'Type', options: [['out', t('Money out')], ['in', t('Money in')]], val: 'out' }, { k: 'amt', label: 'Amount (AED)', type: 'number', val: '', req: 1 }, { k: 'desc', label: 'Description', val: '', req: 1 }, { k: 'cat', label: 'Category', options: CATS.map((c) => [c, t(c)]), val: 'Office costs' }, { k: 'acct', label: 'Account', options: accts(), val: ui.acct, check: (v, all) => (all.dir === 'out' ? enough(v, all) : '') }, { k: 'date', label: 'Date', type: 'date', val: TODAY, req: 1 }],
      save: (v) => { ui.acct = v.acct; addTx(v.acct, v.dir === 'in' ? v.amt : -v.amt, v.desc, v.dir === 'in' ? 'Other income' : v.cat, v.date); done(t('Saved')); } }),
    match: (id, el) => { const x = by(S.tx, id), i = S.invoices.find((y) => y.no === el.dataset.inv); x.ref = i.no; i.paid = r2(i.paid + x.amt); done(t('Matched. {n} is now paid.', { n: i.no })); },
    categorise: (id) => { const x = by(S.tx, id); form({ title: 'Choose category', note: `${esc(x.desc)} · ${aed(x.amt)}`, cta: 'Save', fields: [{ k: 'cat', label: 'Category', options: (x.amt > 0 ? ['Other income'] : CATS).map((c) => [c, t(c)]) }], save: (v) => { x.ref = v.cat; done(t('Saved')); } }); },
    empForm: (id) => {
      const e = by(S.emps, id) || { name: '', job: '', basic: '', allow: 0, iban: '', joined: TODAY, visa: '', eos: 'yes' };
      form({ title: id ? 'Edit employee' : 'Add employee', cta: 'Save', fields: [{ k: 'name', label: 'Name', val: e.name, req: 1 }, { k: 'job', label: 'Job', val: e.job, req: 1 }, { k: 'basic', label: 'Basic salary (AED per month)', type: 'number', val: e.basic, req: 1 }, { k: 'allow', label: 'Allowances (housing, transport)', type: 'number', val: e.allow },
        { k: 'iban', label: 'IBAN', val: e.iban, req: 1, check: (v) => (/^AE\d{21}$/i.test(digits(v)) ? '' : 'A UAE IBAN is AE followed by 21 digits.') }, { k: 'joined', label: 'Joined', type: 'date', val: e.joined, req: 1 }, { k: 'visa', label: 'Visa expires', type: 'date', val: e.visa, req: 1 }, { k: 'eos', label: 'End-of-service pay', options: [['yes', t('Yes')], ['no', t('No, UAE or GCC national with a pension')]], val: e.eos || 'yes' }],
        save: (v) => { v.iban = digits(v.iban).toUpperCase(); if (id) Object.assign(e, v); else S.emps.push({ id: uid('e'), ...v }); done(t('Saved')); } });
    },
    addLeave: () => { if (!S.emps.length) return toast(t('Add employees first.')); form({ title: 'Add leave', cta: 'Save', fields: [{ k: 'emp', label: 'Employee', options: S.emps.map((e) => [e.id, e.name]) }, { k: 'type', label: 'Type', options: ['Annual', 'Sick', 'Unpaid leave'].map((x) => [x, t(x)]) }, { k: 'from', label: 'From', type: 'date', val: TODAY, req: 1 }, { k: 'to', label: 'To', type: 'date', val: TODAY, req: 1, check: (v, all) => (v < all.from ? 'The end date must be after the start date.' : '') }], save: (v) => { S.leave.push({ id: uid('l'), ...v, status: 'Waiting' }); done(t('Saved')); } }); },
    leaveOk: (id) => { by(S.leave, id).status = 'Approved'; done(t('Leave approved')); }, leaveNo: (id) => { by(S.leave, id).status = 'Rejected'; done(t('Leave rejected')); },
    salaryCsv: () => csv(`salaries-${nextMonth()}.csv`, [['Employee', 'IBAN', 'Basic', 'Allowances', 'Extra pay', 'Deductions', 'Net pay (AED)'], ...runLines().map((l) => [l.name, l.iban, l.basic, l.allow, l.add, l.ded, netPay(l)])]),
    runPay: () => {
      const m = nextMonth(), L = runLines(), tot = sum(L, netPay);
      if (L.some((l) => netPay(l) < 0)) return toast(t('Net pay cannot be below zero.'));
      form({ title: 'Pay salaries', note: `${monthName(m)} · ${t('Employees: {n}', { n: L.length })} · ${aed(tot)}`, cta: 'Pay salaries', fields: [{ k: 'acct', label: 'Paid from', options: accts(), check: (v) => enough(v, { amt: tot }) }],
        save: (v) => { S.runs.push({ month: m, date: TODAY, lines: L }); S.adj = {}; addTx(v.acct, -tot, 'Salaries', 'Payroll ' + m); done(t('Salaries paid. Payslips are ready.')); } });
    },
    vatCsv: () => { const v = vat(ui.period); csv(`vat-${ui.period}.csv`, [['Line', 'AED'], ['Sales at 5%', v.std], ['Zero-rated sales', v.zero], ['Exempt sales', v.ex], ['VAT on sales', v.output], ['Purchases', v.buy], ['VAT on purchases', v.input], ['VAT to pay', v.net]]); },
    color: (c) => { keepCo(); S.company.color = c; done(); }, rmLogo: () => { keepCo(); S.company.logo = ''; done(); },
    saveCo: () => {
      const v = coVals(), er = { name: v.name ? '' : 'Please fill this in.', trn: trnOk(v.trn) ? '' : 'A TRN has exactly 15 digits.' };
      Object.keys(er).forEach((k) => { document.querySelector(`[data-er="${k}"]`).textContent = er[k] ? t(er[k]) : ''; });
      if (er.name || er.trn) return; Object.assign(S.company, v); done(t('Saved'));
    },
    reset: () => form({ title: 'Start again with sample data', note: t('This removes everything you added in this demo.'), cta: 'Start again', danger: 1, fields: [], save: () => { S = fresh(); done(t('Sample data restored'), '#home'); } })
  };
  const coVals = () => { const v = {}; document.querySelectorAll('[data-c]').forEach((i) => { v[i.dataset.c] = i.value.trim(); }); v.trn = digits(v.trn); return v; };
  // Changing colour or logo redraws the page: keep valid typed text so it isn't lost.
  const keepCo = () => { const v = coVals(); if (!v.name) delete v.name; if (!trnOk(v.trn)) delete v.trn; Object.assign(S.company, v); };

  document.addEventListener('click', (e) => { const b = e.target.closest('[data-act]'); if (b && !b.disabled && allowed(b.dataset.act)) A[b.dataset.act](b.dataset.id, b); });
  $('overlay').addEventListener('click', closeForm);
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && F) closeForm(); });
  $('view').addEventListener('input', (e) => {
    const x = e.target;
    if (x.dataset.s) {
      const emp = by(S.emps, E.emp); if (x.dataset.s === 'last') { E.last = x.value; if (E.last >= emp.joined) { E.leave = leaveDue(emp, E.last); E.salary = salaryDue(emp, E.last); ['leave', 'salary'].forEach((k) => { document.querySelector(`[data-s=${k}]`).value = E[k]; }); } }
      else E[x.dataset.s] = Math.max(0, r2(parseFloat(x.value) || 0));
      drawSettle();
    }
    if (x.dataset.f === 'd') { // picked a saved product: fill in its price and VAT
      const p = S.products.find((y) => y.name === x.value), l = D.lines[+x.dataset.l]; if (p) { l.p = p.price; l.v = p.v; ['p', 'v'].forEach((k) => { document.querySelector(`[data-l="${x.dataset.l}"][data-f=${k}]`).value = l[k]; }); }
    }
    if (x.dataset.f) { if (x.dataset.l) D.lines[+x.dataset.l][x.dataset.f] = x.value; else D[x.dataset.f] = x.value; $('invErr').textContent = ''; drawTotals(); }
    if (x.dataset.adj) {
      const id = x.dataset.adj; S.adj[id] = { add: 0, ded: 0, ...S.adj[id], [x.dataset.k]: Math.max(0, r2(parseFloat(x.value) || 0)) }; save();
      const L = runLines(); document.querySelector(`[data-net="${id}"]`).textContent = fmt(netPay(L.find((l) => l.emp === id))); $('payTot').innerHTML = aed(sum(L, netPay));
    }
  });
  $('view').addEventListener('submit', (e) => {
    if (e.target.id !== 'loginForm') return; e.preventDefault(); const f = e.target.elements;
    const u = S.users.find((x) => x.active && x.email.toLowerCase() === f.email.value.trim().toLowerCase());
    if (!u || f.pw.value !== DEMO_PW) { $('loginErr').textContent = t('Email or password is not correct.'); return; }
    A.enter(u.id);
  });
  $('view').addEventListener('change', (e) => {
    if (e.target.id === 'period') { ui.period = e.target.value; go(); }
    if (e.target.id === 'logoFile' && e.target.files[0]) {
      const f = e.target.files[0]; if (f.size > 1e6) return toast(t('Please choose an image under 1 MB.'));
      const r = new FileReader(); r.onload = () => { keepCo(); S.company.logo = r.result; done(t('Logo saved')); }; r.readAsDataURL(f);
    }
  });
  window.addEventListener('hashchange', () => { if (F) closeForm(); go(); });
  settle(); go();
})();
