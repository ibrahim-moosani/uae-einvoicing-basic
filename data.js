/* Sample data for the demo. Everything here is made up. */
window.SEED = {
  company: { name: 'Al Noor Trading LLC', nameAr: 'النور للتجارة ذ.م.م', trn: '100234567890003', address: 'Office 1204, Al Qusais, Dubai', color: '#0F766E', logo: '' },
  customers: [
    { id: 'c1', name: 'Emirates Office Supplies', trn: '100381244700003', email: 'accounts@eos.example' },
    { id: 'c2', name: 'Blue Lagoon Hotels', trn: '100441877520003', email: 'ap@bluelagoon.example' },
    { id: 'c3', name: 'Palm Tech Solutions', trn: '100663401270003', email: 'finance@palmtech.example' },
    { id: 'c4', name: 'Gulf Star Hospitality', trn: '100552190830009', email: 'office@gulfstar.example' },
    { id: 'c5', name: 'Sara M.', trn: '', email: 'sara@mail.example' }
  ],
  // kind: INV or CN (credit note). net = Delivered | Waiting | Rejected | Not needed (consumer)
  invoices: [
    { no: 'INV-0041', kind: 'INV', cust: 'c3', date: '2026-10-12', due: '2026-11-11', lines: [{ d: 'Office chair', q: 10, p: 420, v: '5' }], net: 'Delivered', paid: 4410 },
    { no: 'INV-0042', kind: 'INV', cust: 'c2', date: '2026-11-05', due: '2026-12-05', lines: [{ d: 'Meeting table', q: 5, p: 1200, v: '5' }], net: 'Delivered', paid: 0 },
    { no: 'INV-0043', kind: 'INV', cust: 'c5', date: '2026-11-20', due: '2026-11-20', lines: [{ d: 'Desk lamp', q: 2, p: 150, v: '5' }], net: 'Not needed', paid: 315 },
    { no: 'INV-0044', kind: 'INV', cust: 'c1', date: '2026-12-10', due: '2027-01-09', lines: [{ d: 'A4 paper, box of 5', q: 50, p: 90, v: '5' }], net: 'Delivered', paid: 0 },
    { no: 'INV-0045', kind: 'INV', cust: 'c4', date: '2026-12-18', due: '2027-01-17', lines: [{ d: 'Filing cabinet', q: 8, p: 700, v: '5' }], net: 'Rejected', paid: 0 },
    { no: 'INV-0046', kind: 'INV', cust: 'c3', date: '2026-12-22', due: '2027-01-21', lines: [{ d: 'Printer toner', q: 15, p: 220, v: '5' }], net: 'Delivered', paid: 0 }
  ],
  bills: [
    { no: 'SUP-8812', supplier: 'Global Paper Trading FZE', date: '2026-12-20', net: 3000, vat: 150, status: 'To approve' },
    { no: 'SUP-8790', supplier: 'Comfort Seating LLC', date: '2026-12-05', net: 4000, vat: 200, status: 'Approved' },
    { no: 'TEL-1126', supplier: 'Emirates Telecom Services', date: '2026-11-28', net: 900, vat: 45, status: 'Paid' }
  ],
  accounts: [
    { id: 'a1', name: 'Current account', bank: 'Gulf Commercial Bank', no: '···· 4021', open: 60000 },
    { id: 'a2', name: 'Petty cash', bank: 'Cash', no: '', open: 2500 }
  ],
  // ref empty = bank line still needs to be matched
  tx: [
    { id: 't1', acct: 'a1', date: '2026-10-30', desc: 'Palm Tech Solutions', amt: 4410, ref: 'INV-0041' },
    { id: 't2', acct: 'a2', date: '2026-11-20', desc: 'Sara M.', amt: 315, ref: 'INV-0043' },
    { id: 't3', acct: 'a1', date: '2026-11-28', desc: 'Salaries', amt: -24000, ref: 'Payroll 2026-11' },
    { id: 't4', acct: 'a1', date: '2026-11-30', desc: 'Emirates Telecom Services', amt: -945, ref: 'TEL-1126' },
    { id: 't5', acct: 'a2', date: '2026-12-15', desc: 'Cleaning supplies', amt: -85, ref: 'Office costs' },
    { id: 't6', acct: 'a1', date: '2026-12-20', desc: 'MONTHLY ACCOUNT FEE', amt: -52.5, ref: '' },
    { id: 't7', acct: 'a1', date: '2026-12-23', desc: 'TRANSFER IN PALM TECH SOL', amt: 3465, ref: '' }
  ],
  emps: [
    { id: 'e1', name: 'Ahmed R.', job: 'Accountant', basic: 6000, allow: 2500, iban: 'AE000000000000000000001', joined: '2023-03-01', visa: '2028-02-10' },
    { id: 'e2', name: 'Priya S.', job: 'Sales executive', basic: 4500, allow: 2000, iban: 'AE000000000000000000002', joined: '2024-06-15', visa: '2027-01-20' },
    { id: 'e3', name: 'Rafiq M.', job: 'Store keeper', basic: 3000, allow: 1000, iban: 'AE000000000000000000003', joined: '2020-02-01', visa: '2028-08-05' },
    { id: 'e4', name: 'Grace L.', job: 'Admin assistant', basic: 3500, allow: 1500, iban: 'AE000000000000000000004', joined: '2025-01-10', visa: '2027-12-30' }
  ],
  leave: [
    { id: 'l1', emp: 'e2', type: 'Annual', from: '2026-08-02', to: '2026-08-13', status: 'Approved' },
    { id: 'l2', emp: 'e4', type: 'Annual', from: '2027-01-04', to: '2027-01-10', status: 'Waiting' }
  ],
  runs: [{ month: '2026-11', date: '2026-11-28', lines: [
    { emp: 'e1', name: 'Ahmed R.', job: 'Accountant', basic: 6000, allow: 2500, add: 0, ded: 0, iban: 'AE000000000000000000001' },
    { emp: 'e2', name: 'Priya S.', job: 'Sales executive', basic: 4500, allow: 2000, add: 0, ded: 0, iban: 'AE000000000000000000002' },
    { emp: 'e3', name: 'Rafiq M.', job: 'Store keeper', basic: 3000, allow: 1000, add: 0, ded: 0, iban: 'AE000000000000000000003' },
    { emp: 'e4', name: 'Grace L.', job: 'Admin assistant', basic: 3500, allow: 1500, add: 0, ded: 0, iban: 'AE000000000000000000004' }
  ] }],
  adj: {},
  // v = VAT: 5 = 5%, 0 = zero-rated, E = exempt
  products: [
    { id: 'p1', name: 'Office chair', price: 420, v: '5' }, { id: 'p2', name: 'Meeting table', price: 1200, v: '5' }, { id: 'p3', name: 'A4 paper, box of 5', price: 90, v: '5' },
    { id: 'p4', name: 'Printer toner', price: 220, v: '5' }, { id: 'p5', name: 'Filing cabinet', price: 700, v: '5' }, { id: 'p6', name: 'Desk lamp', price: 150, v: '5' }
  ],
  quotes: [
    { no: 'QT-0001', kind: 'QT', cust: 'c4', date: '2026-11-25', due: '2026-12-09', lines: [{ d: 'Desk lamp', q: 20, p: 150, v: '5' }], status: 'Sent' },
    { no: 'QT-0002', kind: 'QT', cust: 'c2', date: '2026-12-16', due: '2026-12-30', lines: [{ d: 'Office chair', q: 12, p: 420, v: '5' }, { d: 'Meeting table', q: 2, p: 1200, v: '5' }], status: 'Accepted' },
    { no: 'QT-0003', kind: 'QT', cust: 'c1', date: '2026-12-22', due: '2027-01-05', lines: [{ d: 'Filing cabinet', q: 6, p: 700, v: '5' }], status: 'Sent' }
  ],
  users: [
    { id: 'u1', name: 'Fatima K.', email: 'fatima@alnoor.example', role: 'Owner', active: true }, { id: 'u2', name: 'Ahmed R.', email: 'ahmed@alnoor.example', role: 'Accountant', active: true },
    { id: 'u3', name: 'Priya S.', email: 'priya@alnoor.example', role: 'Sales', active: true }, { id: 'u4', name: 'Grace L.', email: 'grace@alnoor.example', role: 'HR', active: true }
  ],
  settlements: []
};
