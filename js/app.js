/* =========================================================
   StayFlow — Core Application
   Namespace, storage, icons, navigation, UI helpers
   ========================================================= */
(function () {
  'use strict';

  /* ---------- Storage keys ---------- */
  var KEYS = {
    rooms: 'stayflow_rooms',
    chats: 'stayflow_chats',
    rules: 'stayflow_auto_rules',
    settings: 'stayflow_settings',
    syncHistory: 'stayflow_sync_history',
    campaigns: 'stayflow_campaigns',
    segments: 'stayflow_segments',
    marketingTemplates: 'stayflow_marketing_templates',
    activity: 'stayflow_activity',
    transactions: 'stayflow_transactions',
    bookings: 'stayflow_bookings',
    payments: 'stayflow_payments',
    refunds: 'stayflow_refunds',
    shifts: 'stayflow_shifts',
    customerNotes: 'stayflow_customer_notes',
    users: 'stayflow_users',
    session: 'stayflow_session',
    seeded: 'stayflow_seeded_v2',
    branches: 'stayflow_branches',
    activeBranch: 'stayflow_active_branch',
    payroll: 'stayflow_payroll',
    payrollConfig: 'stayflow_payroll_config',
    expenses: 'stayflow_expenses'
  };

  /* Kunci global: dibagikan ke semua cabang (tidak diberi prefix cabang) */
  var GLOBAL_KEYS = {};
  [KEYS.settings, KEYS.users, KEYS.session, KEYS.seeded, KEYS.branches, KEYS.activeBranch].forEach(function (k) { GLOBAL_KEYS[k] = true; });

  /* ---------- Cabang (multi-lokasi) ---------- */
  function rawActiveBranchId() {
    var raw = localStorage.getItem(KEYS.activeBranch);
    if (raw) return raw;
    var br = read(KEYS.branches, []);
    return br.length ? br[0].id : 'default';
  }
  function scopedKey(key) {
    if (GLOBAL_KEYS[key]) return key;
    return 'br_' + rawActiveBranchId() + '_' + key;
  }

  /* ---------- LocalStorage helpers ---------- */
  function read(key, fallback) {
    try {
      var raw = localStorage.getItem(scopedKey(key));
      return raw === null ? fallback : JSON.parse(raw);
    } catch (e) { return fallback; }
  }
  function write(key, value) {
    try { localStorage.setItem(scopedKey(key), JSON.stringify(value)); } catch (e) {}
  }

  var store = {
    get: read,
    set: write,
    remove: function (key) { localStorage.removeItem(scopedKey(key)); }
  };

  /* ---------- Icons (inline SVG, Feather-style) ---------- */
  function svg(inner, size) {
    size = size || 18;
    return '<svg viewBox="0 0 24 24" width="' + size + '" height="' + size + '" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + inner + '</svg>';
  }

  var ICONS = {
    home: '<path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/>',
    building: '<rect x="4" y="2" width="16" height="20" rx="2"/><line x1="9" y1="6" x2="15" y2="6"/><line x1="9" y1="10" x2="15" y2="10"/><line x1="9" y1="14" x2="15" y2="14"/><line x1="9" y1="18" x2="12" y2="18"/>',
    bed: '<path d="M3 18v-6a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v6"/><path d="M3 18h18"/><line x1="5" y1="10" x2="5" y2="6"/><line x1="10" y1="10" x2="10" y2="6"/><line x1="15" y1="10" x2="15" y2="6"/><line x1="20" y1="10" x2="20" y2="6"/><circle cx="6.5" cy="13.5" r="1.2"/><circle cx="17.5" cy="13.5" r="1.2"/>',
    message: '<path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"/>',
    link: '<path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>',
    megaphone: '<path d="M3 11l18-5v12L3 14v-3z"/><path d="M11.6 16.8a3 3 0 1 1-5.8-1.6"/>',
    sliders: '<line x1="4" y1="21" x2="4" y2="14"/><line x1="4" y1="10" x2="4" y2="3"/><line x1="12" y1="21" x2="12" y2="12"/><line x1="12" y1="8" x2="12" y2="3"/><line x1="20" y1="21" x2="20" y2="16"/><line x1="20" y1="12" x2="20" y2="3"/><line x1="1" y1="14" x2="7" y2="14"/><line x1="9" y1="8" x2="15" y2="8"/><line x1="17" y1="16" x2="23" y2="16"/>',
    menu: '<line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/>',
    x: '<line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>',
    plus: '<line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>',
    trash: '<polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>',
    edit: '<path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.12 2.12 0 0 1 3 3L12 15l-4 1 1-4z"/>',
    send: '<line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/>',
    login: '<path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4"/><polyline points="10 17 15 12 10 7"/><line x1="15" y1="12" x2="3" y2="12"/>',
    logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/>',
    download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/>',
    refresh: '<polyline points="23 4 23 10 17 10"/><polyline points="1 20 1 14 7 14"/><path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"/>',
    zap: '<polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/>',
    calendar: '<rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/>',
    copy: '<rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>',
    alert: '<path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/>',
    check: '<polyline points="20 6 9 17 4 12"/>',
    checkCircle: '<path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/>',
    phone: '<path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0 1 22 16.92z"/>',
    bell: '<path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/>',
    clock: '<circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>',
    mail: '<path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22 6 12 13 2 6"/>',
    users: '<path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
    sparkles: '<path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9z"/><path d="M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z"/>',
    eye: '<path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/>',
    search: '<circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>',
    file: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/>',
    palette: '<circle cx="13.5" cy="6.5" r="1.5"/><circle cx="17.5" cy="10.5" r="1.5"/><circle cx="8.5" cy="7.5" r="1.5"/><circle cx="6.5" cy="12.5" r="1.5"/><path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.93 0 1.65-.81 1.42-1.72-.2-.78.41-1.53 1.22-1.53H16c3.31 0 6-2.69 6-6 0-5.44-4.06-10.75-10-10z"/>',
    info: '<circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/>',
    tag: '<path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z"/><line x1="7" y1="7" x2="7.01" y2="7"/>',
    send2: '<path d="M22 2L11 13"/><path d="M22 2l-7 20-4-9-9-4z"/>',
    card: '<rect x="1" y="4" width="22" height="16" rx="2"/><line x1="1" y1="10" x2="23" y2="10"/>',
    printer: '<polyline points="6 9 6 2 18 2 18 9"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/>',
    banknote: '<rect x="2" y="6" width="20" height="12" rx="2"/><circle cx="12" cy="12" r="2"/><path d="M6 12h.01M18 12h.01"/>',
    gauge: '<path d="m12 14 4-4"/><path d="M3.34 19a10 10 0 1 1 17.32 0"/>',
    wallet: '<path d="M21 12V7H5a2 2 0 0 1 0-4h14v4"/><path d="M3 5v14a2 2 0 0 0 2 2h16v-5"/><path d="M18 12a2 2 0 0 0 0 4h4v-4Z"/>',
    calendarCheck: '<rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/><path d="m9 16 2 2 4-4"/>',
    bolt: '<polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/>',
    droplet: '<path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z"/>',
    wifi: '<path d="M5 12.55a11 11 0 0 1 14.08 0"/><path d="M1.42 9a16 16 0 0 1 21.16 0"/><path d="M8.53 16.11a6 6 0 0 1 6.95 0"/><line x1="12" y1="20" x2="12.01" y2="20"/>',
    fire: '<path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z"/>',
    broom: '<path d="m13.35 6.35 4.3 4.3"/><path d="M13.65 3.65 4.3 13a1 1 0 0 0 0 1.41l5.3 5.3a1 1 0 0 0 1.41 0l9.34-9.34"/><path d="M3 21l9.34-9.34"/><path d="m4.3 13 6.7 6.7"/>',
    wrench: '<path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/>',
    moneyTransfer: '<rect x="2" y="6" width="20" height="12" rx="2"/><path d="M12 15h5"/><path d="m15 13 2 2-2 2"/>'
  };

  function icon(name, size) {
    return ICONS[name] ? svg(ICONS[name], size) : svg(ICONS.info, size);
  }

  /* ---------- Helpers ---------- */
  function esc(str) {
    if (str === null || str === undefined) return '';
    return String(str)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  function uid(prefix) {
    return (prefix || 'id') + '_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  }

  function pad(n) { return n < 10 ? '0' + n : '' + n; }

  function fmtDate(ts) {
    if (!ts) return '-';
    var d = new Date(ts);
    return pad(d.getDate()) + '/' + pad(d.getMonth() + 1) + '/' + d.getFullYear();
  }
  function fmtTime(ts) {
    if (!ts) return '-';
    var d = new Date(ts);
    return pad(d.getHours()) + ':' + pad(d.getMinutes());
  }
  function fmtDateTime(ts) {
    if (!ts) return '-';
    return fmtDate(ts) + ' ' + fmtTime(ts);
  }
  function fmtIDR(n) {
    n = Number(n) || 0;
    return 'Rp ' + n.toLocaleString('id-ID');
  }
  function isToday(ts) {
    if (!ts) return false;
    var d = new Date(ts), now = new Date();
    return d.getDate() === now.getDate() && d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
  }
  function timeAgo(ts) {
    if (!ts) return '-';
    var diff = Date.now() - ts;
    var min = Math.floor(diff / 60000);
    if (min < 1) return 'baru saja';
    if (min < 60) return min + ' mnt lalu';
    var hr = Math.floor(min / 60);
    if (hr < 24) return hr + ' jam lalu';
    return fmtDate(ts);
  }

  /* ---------- Defaults & seed data ---------- */
  function defaultSettings() {
    return {
      businessName: 'StayFlow',
      propertyName: 'Apartemen Grand Cempaka',
      contactPhone: '0812-0000-0000',
      contactEmail: 'halo@stayflow.id',
      contactAddress: 'Jl. Merdeka No. 10, Jakarta Pusat',
      aiRate: 500,
      roomRates: {
        Standard: 20000, Deluxe: 30000, Suite: 50000,
        Family: 25000, Executive: 40000, Budget: 15000
      },
      waTemplates: [
        { id: 'wt1', name: 'Balasan Umum', content: 'Halo! Terima kasih sudah menghubungi {{1}}. Tim kami akan segera membalas pesan Anda.' },
        { id: 'wt2', name: 'Info Harga', content: 'Untuk informasi harga lengkap, silakan kunjungi situs kami atau balas dengan kata "katalog".' }
      ],
      notifications: { checkin: true, checkout: true, chat: true, marketing: false },
      appearance: { theme: 'light', accent: '#0f6b54' },
      allowExpenses: true,
      guestFee: 0
    };
  }

  function seedData() {
    var now = Date.now();
    var H = 3600000;

    var rooms = [
      { id: 'r1', number: '101', type: 'Standard', status: 'available', customer: '', checkInAt: null, checkOutAt: null, history: [] },
      { id: 'r2', number: '102', type: 'Deluxe', status: 'occupied', customer: 'Budi Santoso', checkInAt: now - 5 * H, checkOutAt: null, history: [] },
      { id: 'r3', number: '103', type: 'Suite', status: 'available', customer: '', checkInAt: null, checkOutAt: null, history: [] },
      { id: 'r4', number: '104', type: 'Standard', status: 'maintenance', customer: '', checkInAt: null, checkOutAt: null, history: [] },
      { id: 'r5', number: '105', type: 'Family', status: 'occupied', customer: 'Dewi Lestari', checkInAt: now - 26 * H, checkOutAt: null, history: [] },
      { id: 'r6', number: '106', type: 'Deluxe', status: 'available', customer: '', checkInAt: null, checkOutAt: null, history: [] },
      { id: 'r7', number: '201', type: 'Standard', status: 'available', customer: '', checkInAt: null, checkOutAt: null, history: [] },
      { id: 'r8', number: '202', type: 'Suite', status: 'available', customer: '', checkInAt: null, checkOutAt: null, history: [] }
    ];
    rooms[1].history.push({ customer: 'Rina Wati', checkInAt: now - 40 * H, checkOutAt: now - 28 * H });
    rooms[2].history.push({ customer: 'Agus Prasetyo', checkInAt: now - 70 * H, checkOutAt: now - 52 * H });
    rooms[5].history.push({ customer: 'Sari Indah', checkInAt: now - 60 * H, checkOutAt: now - 30 * H });
    rooms[6].history.push({ customer: 'Ani Wijaya', checkInAt: now - 96 * H, checkOutAt: now - 84 * H });
    rooms[7].history.push({ customer: 'Bambang Haryanto', checkInAt: now - 50 * H, checkOutAt: now - 44 * H });
    rooms[0].history.push({ customer: 'Tono Supriyadi', checkInAt: now - 7 * H, checkOutAt: now - 1 * H });

    var chats = [
      {
        id: 'c1', name: 'Sinta Wulandari', phone: '0812-3456-7890', unread: 2,
        messages: [
          { id: 'c1m1', from: 'them', text: 'Halo, apakah kamar Deluxe masih tersedia untuk akhir pekan ini?', time: now - 3 * H },
          { id: 'c1m2', from: 'me', text: 'Halo Sinta! Terima kasih sudah menghubungi StayFlow. 😊', source: 'manual', time: now - 3 * H + 60000 },
          { id: 'c1m3', from: 'them', text: 'Berapa harga per malamnya?', time: now - 2 * H },
          { id: 'c1m4', from: 'me', text: 'Kamar Deluxe kami Rp 450.000/malam, sudah termasuk sarapan dan akses kolam renang.', source: 'ai', cost: 500, time: now - 2 * H + 60000 }
        ]
      },
      {
        id: 'c2', name: 'Rizky Ramadhan', phone: '0813-9988-7766', unread: 0,
        messages: [
          { id: 'c2m1', from: 'them', text: 'Apakah ada promo untuk menginap bulan depan?', time: now - 26 * H },
          { id: 'c2m2', from: 'me', text: 'Halo Rizky! Saat ini ada promo diskon 15% untuk pemesanan 7 malam atau lebih. 🎉', source: 'auto', time: now - 26 * H + 60000 }
        ]
      },
      {
        id: 'c3', name: 'Maya Kusuma', phone: '0815-2211-3344', unread: 0,
        messages: [
          { id: 'c3m1', from: 'them', text: 'Saya mau check-in hari ini jam 2 siang, bisa lebih awal?', time: now - 7 * H },
          { id: 'c3m2', from: 'me', text: 'Bisa, Maya! Early check-in kami layani jika kamar sudah siap. Mohon konfirmasi saat tiba ya.', source: 'ai', cost: 500, time: now - 7 * H + 60000 }
        ]
      }
    ];

    var rules = [
      { id: 'ar1', keyword: 'harga', response: 'Terima kasih sudah bertanya! Untuk info harga lengkap, balas dengan kata "katalog" atau kunjungi situs kami. 💙', useAI: false },
      { id: 'ar2', keyword: 'promo', response: '', useAI: true },
      { id: 'ar3', keyword: 'check in', response: 'Untuk check-in, silakan datang ke resepsionis dengan membawa KTP. Jam check-in mulai pukul 14.00 WIB.', useAI: false }
    ];

    var segments = [
      { id: 'sg1', name: 'Pelanggan Baru', description: 'Belum pernah menginap di properti Anda' },
      { id: 'sg2', name: 'Pelanggan Setia', description: 'Sudah menginap 2 kali atau lebih' },
      { id: 'sg3', name: 'Kontak WhatsApp', description: 'Kontak yang pernah berinteraksi lewat WhatsApp' }
    ];

    var marketingTemplates = [
      { id: 'mt1', name: 'Promo Weekend', content: 'Akhir pekan seru dimulai di sini! 🌴 Nikmati diskon 20% untuk kamar Deluxe, hanya akhir pekan ini. Pesan sekarang sebelum kehabisan!' },
      { id: 'mt2', name: 'Promo Long Stay', content: 'Menginap lebih lama, hemat lebih banyak! Diskon 15% untuk pemesanan 7 malam atau lebih. 🏡' }
    ];

    var campaigns = [
      {
        id: 'cp1', name: 'Promo Akhir Tahun', message: 'Rayakan akhir tahun di StayFlow! Diskon 25% untuk semua tipe kamar. S&K berlaku.',
        segment: 'Pelanggan Setia', scheduledAt: now + 2 * 24 * H, status: 'scheduled', createdAt: now - 2 * H, sentAt: null
      },
      {
        id: 'cp2', name: 'Promo Weekend Spesial', message: 'Akhir pekan seru dimulai di sini! 🌴 Diskon 20% untuk kamar Deluxe.',
        segment: 'Pelanggan Baru', scheduledAt: null, status: 'draft', createdAt: now - 5 * H, sentAt: null
      },
      {
        id: 'cp3', name: 'Promo Long Stay', message: 'Menginap lebih lama, hemat lebih banyak! Diskon 15% untuk pemesanan 7 malam atau lebih.',
        segment: 'Kontak WhatsApp', scheduledAt: now - 3 * 24 * H, status: 'done', createdAt: now - 6 * 24 * H, sentAt: now - 3 * 24 * H
      }
    ];

    var syncHistory = [
      { id: 'sh1', time: now - 26 * H, status: 'success', message: 'Sinkronisasi data kamar ke Spreadsheet (simulasi)' },
      { id: 'sh2', time: now - 5 * H, status: 'success', message: 'Sinkronisasi data kamar ke Spreadsheet (simulasi)' },
      { id: 'sh3', time: now - 1 * H, status: 'failed', message: 'Google Sheets API: belum terhubung (kredensial belum dikonfigurasi)' }
    ];

    var activity = [
      { id: 'ac1', time: now - 5 * H, text: 'Check-in kamar 102 — Budi Santoso', type: 'checkin' },
      { id: 'ac2', time: now - 2 * H, text: 'Balasan AI terkirim ke Sinta Wulandari', type: 'ai' },
      { id: 'ac3', time: now - 1 * H, text: 'Percobaan sinkronisasi spreadsheet gagal', type: 'sync' }
    ];

    store.set(KEYS.rooms, rooms);
    store.set(KEYS.chats, chats);
    store.set(KEYS.rules, rules);
    store.set(KEYS.settings, defaultSettings());
    store.set(KEYS.segments, segments);
    store.set(KEYS.marketingTemplates, marketingTemplates);
    store.set(KEYS.campaigns, campaigns);
    store.set(KEYS.syncHistory, syncHistory);
    store.set(KEYS.activity, activity);
    store.set(KEYS.seeded, true);
  }

  function ensureSeed() {
    if (!read(KEYS.seeded, false)) {
      // Migrasi: jika data lama sudah ada namun belum ditandai, jangan timpa.
      if (!read(KEYS.rooms, null)) seedData();
      else write(KEYS.seeded, true);
    }
  }

  /* Migrasi pengaturan: lengkapi field baru yang belum ada di LocalStorage lama */
  function ensureSettings() {
    var s = read(KEYS.settings, null);
    if (!s) return; // belum ada pengaturan — akan dibuat oleh seed
    var d = defaultSettings();
    var changed = false;
    Object.keys(d).forEach(function (k) {
      if (s[k] === undefined || s[k] === null) { s[k] = d[k]; changed = true; }
    });
    // Merged mendalam untuk object tersarang
    ['appearance', 'notifications', 'roomRates'].forEach(function (group) {
      if (!s[group] || typeof s[group] !== 'object') { s[group] = d[group]; changed = true; return; }
      Object.keys(d[group] || {}).forEach(function (k) {
        if (s[group][k] === undefined || s[group][k] === null) { s[group][k] = d[group][k]; changed = true; }
      });
    });
    if (changed) write(KEYS.settings, s);
  }

  /* ---------- Data accessors ---------- */
  function getRooms() { return read(KEYS.rooms, []); }
  function setRooms(r) { write(KEYS.rooms, r); }
  function getChats() { return read(KEYS.chats, []); }
  function setChats(c) { write(KEYS.chats, c); }
  function getRules() { return read(KEYS.rules, []); }
  function setRules(r) { write(KEYS.rules, r); }
  function getSettings() { return read(KEYS.settings, defaultSettings()); }
  function setSettings(s) { write(KEYS.settings, s); }
  function getSyncHistory() { return read(KEYS.syncHistory, []); }
  function setSyncHistory(s) { write(KEYS.syncHistory, s); }
  function getCampaigns() { return read(KEYS.campaigns, []); }
  function setCampaigns(c) { write(KEYS.campaigns, c); }
  function getSegments() { return read(KEYS.segments, []); }
  function setSegments(s) { write(KEYS.segments, s); }
  function getMarketingTemplates() { return read(KEYS.marketingTemplates, []); }
  function setMarketingTemplates(t) { write(KEYS.marketingTemplates, t); }
  function getActivity() { return read(KEYS.activity, []); }
  function setActivity(a) { write(KEYS.activity, a); }
  function getExpenses() { return read(KEYS.expenses, []); }
  function setExpenses(e) { write(KEYS.expenses, e); }

  /* ---------- Cabang (multi-lokasi) ---------- */
  var BRANCH_SCOPED = ['rooms', 'chats', 'rules', 'syncHistory', 'campaigns', 'segments',
    'marketingTemplates', 'activity', 'transactions', 'bookings', 'payments', 'refunds',
    'shifts', 'customerNotes', 'payroll', 'payrollConfig', 'expenses'];

  function getBranches() { return read(KEYS.branches, []); }
  function setBranches(b) { write(KEYS.branches, b); }
  function activeBranchId() { return rawActiveBranchId(); }
  function getActiveBranch() {
    var id = activeBranchId();
    return getBranches().find(function (b) { return b.id === id; }) || getBranches()[0] || null;
  }

  function ensureBranches() {
    if (read(KEYS.branches, null) !== null) return;
    // Pertama kali fitur cabang aktif: buat cabang utama & migrasi data lama
    var s = read(KEYS.settings, null) || defaultSettings();
    var branch = {
      id: 'default', name: s.propertyName || 'Cabang Utama',
      address: s.contactAddress || '', createdAt: Date.now()
    };
    write(KEYS.branches, [branch]);
    localStorage.setItem(KEYS.activeBranch, 'default');
    BRANCH_SCOPED.forEach(function (k) {
      var raw = localStorage.getItem(KEYS[k]);
      if (raw !== null) localStorage.setItem('br_default_' + KEYS[k], raw);
    });
  }

  function switchBranch(id) {
    var br = getBranches().find(function (b) { return b.id === id; });
    if (!br) return;
    localStorage.setItem(KEYS.activeBranch, id);
    ensureTransactions(); // bangun transaksi untuk kamar terisi di cabang ini
    refresh();
    updateUserUI();
  }

  function addBranch(name, address) {
    var n = (name || '').trim();
    if (!n) return { ok: false, message: 'Nama cabang wajib diisi' };
    var br = { id: uid('br'), name: n, address: (address || '').trim(), createdAt: Date.now() };
    setBranches(getBranches().concat([br]));
    return { ok: true, branch: br };
  }

  function updateBranch(id, name, address) {
    var n = (name || '').trim();
    if (!n) return { ok: false, message: 'Nama cabang wajib diisi' };
    if (!getBranches().some(function (b) { return b.id === id; })) return { ok: false, message: 'Cabang tidak ditemukan' };
    setBranches(getBranches().map(function (b) {
      return b.id === id ? Object.assign({}, b, { name: n, address: (address || '').trim() }) : b;
    }));
    return { ok: true };
  }

  function deleteBranch(id) {
    var list = getBranches();
    if (list.length <= 1) return { ok: false, message: 'Minimal harus ada satu cabang' };
    if (id === 'default') return { ok: false, message: 'Cabang utama tidak dapat dihapus' };
    setBranches(list.filter(function (b) { return b.id !== id; }));
    // Bersihkan seluruh data cabang tersebut
    Object.keys(localStorage).forEach(function (k) {
      if (k.indexOf('br_' + id + '_') === 0) localStorage.removeItem(k);
    });
    if (activeBranchId() === id) localStorage.setItem(KEYS.activeBranch, list[0].id);
    return { ok: true };
  }

  function renderBranchOptions(selectEl) {
    var sel = selectEl || document.getElementById('branch-select');
    if (!sel) return;
    var list = getBranches();
    sel.innerHTML = list.map(function (b) {
      return '<option value="' + esc(b.id) + '">' + esc(b.name) + '</option>';
    }).join('');
    sel.value = activeBranchId();
  }

  /* ---------- Penggajian ---------- */
  function getPayroll() { return read(KEYS.payroll, []); }
  function setPayroll(p) { write(KEYS.payroll, p); }
  function getPayrollConfig() { return read(KEYS.payrollConfig, {}); }
  function setPayrollConfig(c) { write(KEYS.payrollConfig, c); }

  /* ---------- Transaksi ---------- */
  var PAYMENT_METHODS = [
    { id: 'tunai', label: 'Tunai' },
    { id: 'qris', label: 'QRIS' },
    { id: 'transfer', label: 'Transfer Bank' },
    { id: 'ewallet', label: 'E-Wallet' }
  ];
  var PAYMENT_STATUS = {
    lunas: { label: 'Lunas', cls: 'badge-green' },
    belum_dibayar: { label: 'Belum Dibayar', cls: 'badge-red' }
  };

  function getTransactions() { return read(KEYS.transactions, []); }
  function setTransactions(t) { write(KEYS.transactions, t); }

  function methodLabel(id) {
    var m = PAYMENT_METHODS.find(function (x) { return x.id === id; });
    return m ? m.label : (id || '-');
  }

  /* ---------- QRIS (simulasi) ---------- */
  function qrSimSvg() {
    // Pseudo-QR deterministik — hanya tampilan simulasi, bukan QR yang bisa dipindai
    var seed = (getSettings().businessName || 'StayFlow') + '-qris';
    var h = 2166136261;
    for (var i = 0; i < seed.length; i++) { h ^= seed.charCodeAt(i); h = Math.imul(h, 16777619); }
    function rnd() {
      h = Math.imul(h ^ (h >>> 15), 2246822519);
      h = Math.imul(h ^ (h >>> 13), 3266489917);
      h ^= h >>> 16;
      return ((h >>> 0) % 1000) / 1000;
    }
    var n = 21, cell = 10, size = n * cell;
    function inFinder(x, y) {
      var corner = (x < 7 && y < 7) || (x >= n - 7 && y < 7) || (x < 7 && y >= n - 7);
      if (!corner) return false;
      var lx = x < 7 ? x : n - 1 - x;
      var ly = y < 7 ? y : n - 1 - y;
      var onBorder = lx === 0 || ly === 0 || lx === 6 || ly === 6;
      var inCore = lx >= 2 && lx <= 4 && ly >= 2 && ly <= 4;
      return onBorder || inCore;
    }
    var rects = '';
    for (var y = 0; y < n; y++) {
      for (var x = 0; x < n; x++) {
        if (inFinder(x, y) || rnd() > 0.52) rects += '<rect x="' + (x * cell) + '" y="' + (y * cell) + '" width="' + cell + '" height="' + cell + '" rx="1" />';
      }
    }
    return '<svg viewBox="0 0 ' + size + ' ' + size + '" width="168" height="168" role="img" aria-label="Kode QRIS simulasi"><rect width="100%" height="100%" fill="#ffffff"/><g fill="#111827">' + rects + '</g></svg>';
  }

  function qrisBoxHtml() {
    var s = getSettings();
    return '<div class="qr-box" id="qris-box" hidden>' +
      '<div class="qr-title">' + esc(s.businessName || 'StayFlow') + ' · QRIS Statis</div>' +
      qrSimSvg() +
      '<div class="qr-note">Simulasi QRIS — tunjukkan kode ini ke pelanggan untuk dipindai. Nominal dikonfirmasi manual oleh staff.</div>' +
    '</div>';
  }

  function toggleQrisBox(select) {
    var box = document.getElementById('qris-box');
    if (box) box.hidden = select.value !== 'qris';
  }

  function getRoomRate(room) {
    if (room && room.ratePerHour) return Number(room.ratePerHour);
    var rates = (getSettings().roomRates) || {};
    var rate = room ? rates[room.type] : 0;
    return Number(rate) || 0;
  }

  function genTxnId() {
    return genTxnIds(1)[0];
  }

  /* Generate beberapa ID transaksi unik sekaligus (untuk reservasi grup) */
  function genTxnIds(count) {
    var d = new Date();
    var ymd = pad(d.getFullYear()) + pad(d.getMonth() + 1) + pad(d.getDate());
    var list = getTransactions();
    var n = list.filter(function (t) { return (t.id || '').indexOf('TRX-' + ymd) === 0; }).length + 1;
    var out = [];
    for (var i = 0; i < count; i++) out.push('TRX-' + ymd + '-' + ('00' + (n + i)).slice(-3));
    return out;
  }

  function genSeqId(prefix, list) {
    var d = new Date();
    var ymd = pad(d.getFullYear()) + pad(d.getMonth() + 1) + pad(d.getDate());
    var n = list.filter(function (t) { return (t.id || '').indexOf(prefix + ymd) === 0; }).length + 1;
    return prefix + ymd + '-' + ('00' + n).slice(-3);
  }
  function genBookingId() { return genSeqId('RSV-', getBookings()); }
  function genPaymentId() { return genSeqId('PAY-', getPayments()); }
  function genRefundId() { return genSeqId('RFND-', getRefunds()); }

  /* ---------- Reservasi grup & buku besar pembayaran ---------- */
  function getBookings() { return read(KEYS.bookings, []); }
  function setBookings(b) { write(KEYS.bookings, b); }
  function getPayments() { return read(KEYS.payments, []); }
  function setPayments(p) { write(KEYS.payments, p); }
  function getRefunds() { return read(KEYS.refunds, []); }
  function setRefunds(r) { write(KEYS.refunds, r); }

  function txnRefunded(txnId) {
    return getRefunds().reduce(function (s, r) { return r.txnId === txnId ? s + (Number(r.amount) || 0) : s; }, 0);
  }
  function txnSisa(t) {
    var billed = Number(t.totalBilled) || 0;
    var paid = Number(t.amountPaid) || 0;
    return Math.max(0, billed - paid);
  }

  function bookingTxns(bookingId) {
    return getTransactions().filter(function (t) { return t.bookingId === bookingId; });
  }

  function refreshBookingStatus(bookingId) {
    if (!bookingId) return;
    var rooms = bookingTxns(bookingId);
    if (!rooms.length) return;
    var done = rooms.every(function (t) { return t.status === 'completed' || t.status === 'cancelled'; });
    var allCancelled = rooms.every(function (t) { return t.status === 'cancelled'; });
    if (!done) return;
    setBookings(getBookings().map(function (b) {
      return b.id === bookingId ? Object.assign({}, b, { status: allCancelled ? 'cancelled' : 'done' }) : b;
    }));
  }

  /* Satu pembayaran dapat dialokasikan ke beberapa transaksi kamar.
     Validasi: total alokasi <= nominal; alokasi per kamar <= sisa tagihan.
     Tiap transaksi hanya diperbarui sekali per pembayaran (anti ganda). */
  function recordPayment(opts) {
    var amount = Math.round(Number(opts.amount) || 0);
    if (!amount) return { ok: false, message: 'Nominal pembayaran tidak valid' };
    var allocs = (opts.allocations || []).filter(function (a) { return (Number(a.amount) || 0) > 0; });
    var sumA = allocs.reduce(function (s, a) { return s + Math.round(a.amount); }, 0);
    if (sumA > amount) return { ok: false, message: 'Total alokasi melebihi nominal pembayaran' };

    var txns = getTransactions();
    var validAllocs = [];
    for (var i = 0; i < allocs.length; i++) {
      var t = txns.find(function (x) { return x.id === allocs[i].txnId; });
      if (!t) return { ok: false, message: 'Transaksi tidak ditemukan: ' + allocs[i].txnId };
      if (t.status === 'cancelled') return { ok: false, message: 'Transaksi ' + t.id + ' telah dibatalkan' };
      var sisa = txnSisa(t);
      if (allocs[i].amount > sisa) {
        return { ok: false, message: 'Alokasi melebihi sisa tagihan ' + t.id };
      }
      validAllocs.push({ txnId: t.id, amount: Math.round(allocs[i].amount) });
    }

    var now = Date.now();
    var staff = (currentUser() || {}).name || 'Staff';
    var payment = {
      id: genPaymentId(), amount: amount, method: opts.method || 'tunai',
      at: now, staffName: staff, bookingId: opts.bookingId || null,
      note: opts.note || '', allocations: validAllocs
    };
    var payments = getPayments();
    payments.push(payment);
    setPayments(payments);

    txns = txns.map(function (t) {
      var alloc = validAllocs.find(function (a) { return a.txnId === t.id; });
      if (!alloc) return t;
      var copy = Object.assign({}, t);
      copy.paidLog = (t.paidLog || []).concat([{ amount: alloc.amount, at: now, method: payment.method, paymentId: payment.id }]);
      copy.amountPaid = (Number(t.amountPaid) || 0) + alloc.amount;
      copy.paymentStatus = copy.amountPaid >= (Number(t.totalBilled) || 0) ? 'lunas' : 'belum_dibayar';
      return copy;
    });
    setTransactions(txns);
    return { ok: true, payment: payment };
  }

  function recordRefund(opts) {
    var amount = Math.round(Number(opts.amount) || 0);
    if (!amount) return { ok: false, message: 'Nominal refund tidak valid' };
    var t = getTransactions().find(function (x) { return x.id === opts.txnId; });
    if (!t) return { ok: false, message: 'Transaksi tidak ditemukan' };
    var now = Date.now();
    var refund = {
      id: genRefundId(), paymentId: opts.paymentId || null, txnId: t.id,
      amount: amount, reason: opts.reason || '', at: now,
      staffName: (currentUser() || {}).name || 'Staff'
    };
    setRefunds(getRefunds().concat([refund]));
    setTransactions(getTransactions().map(function (x) {
      if (x.id !== t.id) return x;
      var copy = Object.assign({}, x);
      copy.amountPaid = Math.max(0, (Number(x.amountPaid) || 0) - amount);
      copy.paymentStatus = copy.amountPaid >= (Number(x.totalBilled) || 0) ? 'lunas' : 'belum_dibayar';
      return copy;
    }));
    return { ok: true, refund: refund };
  }

  /* Migrasi: bangun transaksi dari data kamar yang sudah ada
     (sekali saja, agar transaksi aktif & riwayat tidak hilang) */
  function ensureTransactions() {
    if (read(KEYS.transactions, null) !== null) return;
    var txns = [];
    var links = [];
    var methods = ['tunai', 'qris', 'transfer', 'ewallet'];
    var mi = 0;
    function txnIdFor(ts) {
      var d = new Date(ts);
      var ymd = pad(d.getFullYear()) + pad(d.getMonth() + 1) + pad(d.getDate());
      var n = txns.filter(function (t) { return (t.id || '').indexOf('TRX-' + ymd) === 0; }).length + 1;
      return 'TRX-' + ymd + '-' + ('00' + n).slice(-3);
    }
    getRooms().forEach(function (r) {
      var rate = getRoomRate(r);
      if (r.status === 'occupied' && r.checkInAt) {
        var dur = Math.max(1, Math.ceil((Date.now() - r.checkInAt) / 3600000));
        var txn = {
          id: txnIdFor(r.checkInAt), roomId: r.id, roomNumber: r.number,
          customerName: r.customer || '-', customerPhone: '-',
          staffName: 'Admin StayFlow',
          createdAt: r.checkInAt, checkInAt: r.checkInAt,
          estimatedCheckOutAt: r.checkInAt + dur * 3600000,
          checkOutAt: null, durationHours: dur, actualHours: null,
          pricePerHour: rate, extraFees: 0, discount: 0,
          totalBilled: Math.round(dur * rate), amountPaid: 0,
          paymentMethod: 'tunai', paymentStatus: 'belum_dibayar',
          status: 'active', paidAtCheckIn: false, paidLog: []
        };
        txns.push(txn);
        links.push({ roomId: r.id, txnId: txn.id });
      }
      (r.history || []).forEach(function (h) {
        if (!h.checkOutAt) return;
        var durH = Math.max(0.5, Math.round(((h.checkOutAt - h.checkInAt) / 3600000) * 100) / 100);
        var total = Math.round(durH * rate);
        var method = methods[mi % methods.length]; mi++;
        txns.push({
          id: txnIdFor(h.checkInAt), roomId: r.id, roomNumber: r.number,
          customerName: h.customer, customerPhone: '-',
          staffName: 'Admin StayFlow',
          createdAt: h.checkInAt, checkInAt: h.checkInAt,
          estimatedCheckOutAt: h.checkOutAt,
          checkOutAt: h.checkOutAt, durationHours: durH, actualHours: durH,
          pricePerHour: rate, extraFees: 0, discount: 0,
          totalBilled: total, amountPaid: total,
          paymentMethod: method, paymentStatus: 'lunas',
          status: 'completed', paidAtCheckIn: true,
          paidLog: [{ amount: total, at: h.checkOutAt, method: method }]
        });
      });
    });
    setTransactions(txns);
    if (links.length) {
      setRooms(getRooms().map(function (r) {
        var link = links.find(function (l) { return l.roomId === r.id; });
        return link ? Object.assign({}, r, { transactionId: link.txnId }) : r;
      }));
    }
  }

  /* Seed pembayaran demo: agar halaman Keuangan & kartu Pendapatan
     tidak kosong saat pertama kali dibuka. Berjalan sekali per cabang. */
  function ensureDemoPayments() {
    var FLAG = 'stayflow_demo_finance_v1';
    if (read(FLAG, false)) return;
    var now = Date.now();

    function addPayment(txn, amount, method, at, skipTxnUpdate) {
      var payments = getPayments();
      var pid = genSeqId('PAY-', payments);
      payments.push({
        id: pid, amount: amount, method: method, at: at,
        staffName: 'Admin StayFlow', bookingId: null, note: '',
        allocations: [{ txnId: txn.id, amount: amount }]
      });
      setPayments(payments);
      if (skipTxnUpdate) return;
      setTransactions(getTransactions().map(function (x) {
        if (x.id !== txn.id) return x;
        var copy = Object.assign({}, x);
        copy.paidLog = (x.paidLog || []).concat([{ amount: amount, at: at, method: method, paymentId: pid }]);
        copy.amountPaid = (Number(x.amountPaid) || 0) + amount;
        copy.paymentMethod = method;
        copy.paymentStatus = copy.amountPaid >= (Number(x.totalBilled) || 0) ? 'lunas' : 'belum_dibayar';
        return copy;
      }));
    }

    var txns = getTransactions();

    // Tamu aktif: kamar 102 lunas via QRIS (check-in hari ini)
    var t102 = txns.find(function (t) { return t.roomNumber === '102' && t.status === 'active'; });
    if (t102) addPayment(t102, Number(t102.totalBilled) || 0, 'qris', now);

    // Tamu aktif: kamar 105 bayar separuh via transfer (masih menginap)
    var t105 = txns.find(function (t) { return t.roomNumber === '105' && t.status === 'active'; });
    if (t105) addPayment(t105, Math.round((Number(t105.totalBilled) || 0) / 2), 'transfer', now);

    // Check-out hari ini: transaksi sudah lunas di ensureTransactions,
    // cukup catat pembayarannya agar masuk ke buku besar & kartu Pendapatan.
    txns.forEach(function (t) {
      if (t.status !== 'completed' || !t.checkOutAt || !isToday(t.checkOutAt)) return;
      var already = getPayments().some(function (p) {
        return (p.allocations || []).some(function (a) { return a.txnId === t.id; });
      });
      if (!already) addPayment(t, Number(t.amountPaid) || 0, t.paymentMethod || 'tunai', t.checkOutAt, true);
    });

    write(FLAG, true);
  }

  /* Seed pengeluaran utilitas demo: agar halaman Keuangan tidak kosong
     saat pertama kali dibuka. Berjalan sekali per cabang. */
  function ensureExpenses() {
    if (read(KEYS.expenses, null) !== null) return;
    var now = Date.now();
    var D = 24 * 3600000;
    function d(daysAgo) { return new Date(now - daysAgo * D); }
    function iso(dt) { return dt.getFullYear() + '-' + pad(dt.getMonth() + 1) + '-' + pad(dt.getDate()); }
    var seed = [
      { id: uid('exp'), name: 'Tagihan Listrik PLN', category: 'listrik', amount: 1850000, date: iso(d(3)), method: 'transfer', note: 'Token & pemakaian listrik bulanan seluruh lantai', createdAt: d(3).getTime() },
      { id: uid('exp'), name: 'Tagihan Air PDAM', category: 'air', amount: 640000, date: iso(d(2)), method: 'transfer', note: 'Pemakaian air bersih satu bulan', createdAt: d(2).getTime() },
      { id: uid('exp'), name: 'Langganan Internet WiFi', category: 'internet', amount: 850000, date: iso(d(5)), method: 'qris', note: 'Fiber 300 Mbps untuk tamu & operasional', createdAt: d(5).getTime() },
      { id: uid('exp'), name: 'Pembelian Gas LPG', category: 'gas', amount: 420000, date: iso(d(7)), method: 'tunai', note: 'Isi ulang gas dapur & pantry', createdAt: d(7).getTime() },
      { id: uid('exp'), name: 'Jasa Cleaning Service', category: 'kebersihan', amount: 550000, date: iso(d(1)), method: 'ewallet', note: 'Pembersihan area lobby & koridor', createdAt: d(1).getTime() },
      { id: uid('exp'), name: 'Perawatan AC Kamar', category: 'perawatan', amount: 720000, date: iso(d(4)), method: 'transfer', note: 'Service AC 4 unit kamar', createdAt: d(4).getTime() }
    ];
    write(KEYS.expenses, seed);
  }

  /* ---------- Staff (akun tambahan, admin mengelola) ---------- */
  function defaultUsers() {
    return [{
      id: 'STF-001', name: 'Staff Operasional', username: 'staffops',
      email: 'staff@stayflow.id', pass: 'staff123', role: 'staff',
      jabatan: 'Front Desk', status: 'aktif', createdAt: Date.now()
    }];
  }
  function getUsers() { return read(KEYS.users, defaultUsers()); }
  function setUsers(u) { write(KEYS.users, u); }

  /* Migrasi: lengkapi field akun staff lama (id, username, jabatan, status) */
  function ensureUsers() {
    var users = getUsers();
    // Jika daftar staff kosong (mis. semua akun terhapus), pulihkan akun demo bawaan
    if (!Array.isArray(users) || !users.length) {
      setUsers(defaultUsers());
      return;
    }
    var changed = false;
    users = users.map(function (u, i) {
      if (u.id && u.username && u.jabatan && u.status) return u;
      changed = true;
      var copy = Object.assign({}, u);
      if (!copy.id) copy.id = 'STF-' + ('00' + (i + 1)).slice(-2);
      if (!copy.username) copy.username = (u.email || '').split('@')[0] || 'staff' + (i + 1);
      if (!copy.jabatan) copy.jabatan = 'Front Desk';
      if (!copy.status) copy.status = 'aktif';
      if (!copy.createdAt) copy.createdAt = Date.now();
      return copy;
    });
    // Akun demo staff tercantum di layar login, pastikan selalu tersedia
    if (!users.some(function (u) { return u.email === 'staff@stayflow.id'; })) {
      users = users.concat([defaultUsers()[0]]);
      changed = true;
    }
    if (changed) setUsers(users);
  }

  /* ---------- Kas Shift ---------- */
  function getShifts() { return read(KEYS.shifts, []); }
  function setShifts(s) { write(KEYS.shifts, s); }

  /* ---------- Catatan pelanggan ---------- */
  function getCustomerNotes() { return read(KEYS.customerNotes, {}); }
  function setCustomerNotes(n) { write(KEYS.customerNotes, n); }
  function getActiveShift(staffId) {
    return getShifts().find(function (s) { return s.status === 'aktif' && s.staffId === staffId; }) || null;
  }
  function recordCashIncome(amount, method, note) {
    if (!amount) return;
    var u = currentUser();
    if (!u || u.role !== 'staff') return;
    var shift = getActiveShift(u.id);
    if (!shift) return;
    var shifts = getShifts().map(function (s) {
      if (s.id !== shift.id) return s;
      var copy = Object.assign({}, s);
      copy.entries = (s.entries || []).concat([{
        id: uid('e'), kind: 'in', method: method || 'tunai',
        amount: Math.round(amount), note: note || 'Pembayaran transaksi', at: Date.now()
      }]);
      return copy;
    });
    setShifts(shifts);
  }
  function shiftSummary(shift) {
    var byMethod = {};
    var byCategory = {};
    var cashIn = 0, expenses = 0, totalIn = 0;
    (shift.entries || []).forEach(function (e) {
      if (e.kind === 'in') {
        totalIn += e.amount;
        if (e.method === 'tunai') cashIn += e.amount;
        byMethod[e.method] = (byMethod[e.method] || 0) + e.amount;
      } else {
        expenses += e.amount;
        var cat = e.category || 'umum';
        byCategory[cat] = (byCategory[cat] || 0) + e.amount;
      }
    });
    return {
      totalIn: totalIn, cashIn: cashIn, expenses: expenses, byMethod: byMethod, byCategory: byCategory,
      expectedCash: (shift.openingBalance || 0) + cashIn - expenses
    };
  }

  /* ---------- Derived AI stats ---------- */
  function getAIChatCount() {
    var count = 0;
    getChats().forEach(function (c) {
      (c.messages || []).forEach(function (m) {
        if (m.source === 'ai') count++;
      });
    });
    return count;
  }
  function getAICost() {
    var total = 0;
    getChats().forEach(function (c) {
      (c.messages || []).forEach(function (m) {
        if (m.source === 'ai') total += (Number(m.cost) || 0);
      });
    });
    return total;
  }

  /* ---------- Activity log ---------- */
  function logActivity(text, type, staffName, opts) {
    var o = opts || {};
    var list = getActivity();
    list.unshift({
      id: uid('ac'), time: Date.now(), text: text, type: type || 'info',
      staff: staffName || null, room: o.room || null, detail: o.detail || null
    });
    if (list.length > 200) list = list.slice(0, 200);
    setActivity(list);
  }

  /* ---------- Toast ---------- */
  function toast(message, type) {
    var root = document.getElementById('toast-root');
    if (!root) return;
    var el = document.createElement('div');
    el.className = 'toast ' + (type || 'primary');
    el.innerHTML = icon(type === 'success' ? 'checkCircle' : type === 'error' ? 'alert' : type === 'warning' ? 'alert' : 'info') +
      '<span class="toast-text">' + esc(message) + '</span>';
    root.appendChild(el);
    setTimeout(function () {
      el.classList.add('hide');
      setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 260);
    }, 3200);
  }

  /* ---------- Modal ---------- */
  function openModal(opts) {
    var root = document.getElementById('modal-root');
    if (!root) return;
    var cls = opts.large ? ' modal-lg' : '';
    root.innerHTML =
      '<div class="modal-overlay" data-close="1">' +
        '<div class="modal' + cls + '" onclick="event.stopPropagation()">' +
          '<div class="modal-head">' +
            '<div class="modal-title">' + esc(opts.title || '') + '</div>' +
            '<button class="icon-btn" data-close="1" aria-label="Tutup">' + icon('x') + '</button>' +
          '</div>' +
          '<div class="modal-body">' + (opts.body || '') + '</div>' +
          (opts.footer !== undefined ? '<div class="modal-foot">' + opts.footer + '</div>' : '') +
        '</div>' +
      '</div>';
    root.querySelectorAll('[data-close]').forEach(function (el) {
      el.addEventListener('click', function (e) {
        if (e.target.closest('.modal') && !e.target.closest('[data-close]')) return;
        closeModal();
      });
    });
  }
  var pendingConfirm = null;

  function closeModal() {
    var root = document.getElementById('modal-root');
    if (root) root.innerHTML = '';
    pendingConfirm = null;
  }
  function confirmDialog(message, onConfirm) {
    pendingConfirm = onConfirm;
    openModal({
      title: 'Konfirmasi',
      body: '<p style="font-size:14px">' + esc(message) + '</p>',
      footer: '<button class="btn btn-ghost" onclick="StayFlow.closeModal()">Batal</button>' +
              '<button class="btn btn-danger" id="confirm-yes">Ya, lanjutkan</button>'
    });
    var btn = document.getElementById('confirm-yes');
    if (btn) {
      btn.addEventListener('click', function () {
        var fn = pendingConfirm;
        pendingConfirm = null;
        closeModal();
        if (fn) fn();
      });
    }
  }

  /* ---------- Charts ---------- */
  function setupCanvas(canvas) {
    var dpr = window.devicePixelRatio || 1;
    var rect = canvas.getBoundingClientRect();
    var w = Math.max(rect.width, 80), h = rect.height || 220;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    var ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { ctx: ctx, w: w, h: h };
  }

  function drawDonut(canvas, data, centerLabel, centerSub) {
    var s = setupCanvas(canvas);
    var ctx = s.ctx, w = s.w, h = s.h;
    var total = data.reduce(function (sum, d) { return sum + d.value; }, 0);
    var cx = w / 2, cy = h / 2;
    var r = Math.min(w, h) / 2 - 10;
    ctx.clearRect(0, 0, w, h);

    if (total === 0) {
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(120,130,150,0.15)';
      ctx.fill();
    } else {
      var start = -Math.PI / 2;
      data.forEach(function (d) {
        if (!d.value) return;
        var angle = (d.value / total) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.arc(cx, cy, r, start, start + angle);
        ctx.closePath();
        ctx.fillStyle = d.color;
        ctx.fill();
        start += angle;
      });
    }
    ctx.beginPath();
    ctx.arc(cx, cy, r * 0.64, 0, Math.PI * 2);
    ctx.fillStyle = getComputedStyle(document.body).getPropertyValue('--surface').trim() || '#ffffff';
    ctx.fill();

    ctx.fillStyle = getComputedStyle(document.body).getPropertyValue('--text').trim() || '#17203a';
    ctx.textAlign = 'center';
    ctx.font = '800 22px ' + getComputedStyle(document.body).fontFamily;
    ctx.fillText(centerLabel || total, cx, cy + 2);
    ctx.font = '600 11px ' + getComputedStyle(document.body).fontFamily;
    ctx.fillStyle = getComputedStyle(document.body).getPropertyValue('--muted').trim() || '#75809c';
    ctx.fillText(centerSub || 'total', cx, cy + 18);
  }

  function drawBars(canvas, labels, series) {
    var s = setupCanvas(canvas);
    var ctx = s.ctx, w = s.w, h = s.h;
    ctx.clearRect(0, 0, w, h);
    var padL = 28, padB = 26, padT = 14, padR = 8;
    var chartW = w - padL - padR, chartH = h - padT - padB;
    var max = 1;
    series.forEach(function (sr) { sr.data.forEach(function (v) { if (v > max) max = v; }); });
    max = Math.max(max, 4);

    var groupW = chartW / Math.max(labels.length, 1);
    var barW = Math.min(18, (groupW / Math.max(series.length, 1)) * 0.6);
    var muted = getComputedStyle(document.body).getPropertyValue('--muted').trim() || '#75809c';
    var border = getComputedStyle(document.body).getPropertyValue('--border').trim() || '#e6eaf2';

    ctx.strokeStyle = border;
    ctx.fillStyle = muted;
    ctx.font = '600 10px ' + getComputedStyle(document.body).fontFamily;
    ctx.textAlign = 'center';

    // grid lines
    ctx.textAlign = 'right';
    for (var g = 0; g <= 4; g++) {
      var gy = padT + chartH - (chartH * g / 4);
      ctx.beginPath();
      ctx.moveTo(padL, gy);
      ctx.lineTo(w - padR, gy);
      ctx.strokeStyle = border;
      ctx.stroke();
      ctx.fillText(Math.round(max * g / 4), padL - 6, gy + 3);
    }

    // bars
    series.forEach(function (sr, si) {
      ctx.fillStyle = sr.color;
      sr.data.forEach(function (v, i) {
        var x = padL + i * groupW + groupW / 2 - (series.length * barW) / 2 + si * barW + (series.length === 1 ? barW / 2 : 0);
        var bh = v === 0 ? 0 : (v / max) * chartH;
        var y = padT + chartH - bh;
        ctx.beginPath();
        ctx.roundRect(x, y, barW - 2, bh, 3);
        ctx.fill();
      });
    });

    // labels
    ctx.fillStyle = muted;
    ctx.textAlign = 'center';
    labels.forEach(function (lb, i) {
      ctx.fillText(lb, padL + i * groupW + groupW / 2, h - 8);
    });
  }

  /* ---------- Navigation / views ---------- */
  var views = {};
  var currentView = null;

  function registerView(name, opts) {
    views[name] = opts;
  }

  function navigate(name) {
    if (!views[name]) name = 'dashboard';
    var view = views[name];
    if (view.adminOnly && !isAdmin()) {
      toast('Halaman ini khusus untuk Admin', 'warning');
      name = isAdmin() ? 'dashboard' : 'staff';
      view = views[name];
    }
    if (view.staffBlocked && !isAdmin()) {
      toast('Halaman ini khusus untuk Owner/Admin', 'warning');
      name = 'staff';
      view = views[name];
    }
    if (view.staffOnly && isAdmin()) {
      toast('Halaman ini khusus untuk Staff', 'warning');
      name = 'dashboard';
      view = views[name];
    }
    currentView = name;
    if ((location.hash || '') !== '#' + name) {
      location.hash = '#' + name;
    }

    var navItems = document.querySelectorAll('.nav-item');
    navItems.forEach(function (el) {
      el.classList.toggle('active', el.getAttribute('data-view') === name);
    });

    var title = document.getElementById('page-title');
    var subtitle = document.getElementById('page-subtitle');
    var eyebrow = document.getElementById('page-eyebrow');
    if (title) title.textContent = view.title;
    if (subtitle) subtitle.textContent = view.subtitle || '';
    if (eyebrow) {
      eyebrow.textContent = view.eyebrow || '';
      eyebrow.hidden = !view.eyebrow;
    }

    var container = document.getElementById('view-container');
    if (container) {
      container.innerHTML = '<div class="view-enter">' + view.render() + '</div>';
    }

    if (view.afterRender) view.afterRender();

    // Tutup sidebar di mobile
    closeSidebar();
  }

  function refresh() {
    if (currentView) navigate(currentView);
    updateBadges();
  }

  function openSidebar() {
    document.getElementById('sidebar').classList.add('open');
    document.getElementById('sidebar-overlay').classList.add('show');
    document.body.classList.add('no-scroll');
  }
  function closeSidebar() {
    var sb = document.getElementById('sidebar');
    if (sb) sb.classList.remove('open');
    var ov = document.getElementById('sidebar-overlay');
    if (ov) ov.classList.remove('show');
    document.body.classList.remove('no-scroll');
  }

  function updateBadges() {
    var unread = getChats().reduce(function (sum, c) { return sum + (c.unread || 0); }, 0);
    var badge = document.getElementById('chat-badge');
    if (badge) {
      badge.textContent = unread;
      badge.hidden = unread === 0;
    }
    var notifCount = computeNotifications().length;
    var nc = document.getElementById('notif-count');
    if (nc) {
      nc.textContent = notifCount;
      nc.hidden = notifCount === 0;
    }
  }

  /* ---------- Notifikasi operasional (dihitung dari data) ---------- */  var NOTIF_META = {
    late: { icon: 'alert', color: 'var(--red)', bg: 'var(--red-bg)' },
    near: { icon: 'clock', color: 'var(--amber)', bg: 'var(--amber-bg)' },
    cleaning: { icon: 'sparkles', color: 'var(--cyan)', bg: 'var(--cyan-bg)' },
    maintenance: { icon: 'sliders', color: 'var(--amber)', bg: 'var(--amber-bg)' },
    unpaid: { icon: 'banknote', color: 'var(--red)', bg: 'var(--red-bg)' },
    shift: { icon: 'users', color: 'var(--purple)', bg: 'var(--purple-bg)' }
  };

  function computeNotifications() {
    var out = [];
    var now = Date.now();
    var H = 3600000;
    getRooms().forEach(function (r) {
      if (r.status === 'needs_cleaning') {
        out.push({ type: 'cleaning', title: 'Kamar ' + r.number + ' perlu dibersihkan', text: 'Selesaikan checklist housekeeping agar kamar kembali tersedia.', time: (r.housekeeping && r.housekeeping.requestedAt) || now });
      } else if (r.status === 'cleaning') {
        out.push({ type: 'cleaning', title: 'Kamar ' + r.number + ' sedang dibersihkan', text: 'Pembersihan oleh ' + ((r.housekeeping && r.housekeeping.startedBy) || 'staff') + '.', time: (r.housekeeping && r.housekeeping.startedAt) || now });
      } else if (r.status === 'maintenance') {
        out.push({ type: 'maintenance', title: 'Kamar ' + r.number + ' dalam maintenance', text: 'Kamar tidak dapat disewakan selama perawatan.', time: now });
      } else if (r.status === 'occupied') {
        var txn = r.transactionId ? getTransactions().find(function (t) { return t.id === r.transactionId && t.status === 'active'; }) : null;
        if (txn) {
          var est = txn.estimatedCheckOutAt;
          if (now > est) {
            out.push({ type: 'late', title: 'Kamar ' + r.number + ' terlambat check-out', text: 'Estimasi ' + fmtTime(est) + ' — hitung overtime saat check-out.', time: est });
          } else if (now >= est - H) {
            out.push({ type: 'near', title: 'Kamar ' + r.number + ' mendekati waktu check-out', text: 'Estimasi check-out pukul ' + fmtTime(est) + '.', time: now });
          }
          if (txn.paymentStatus !== 'lunas') {
            out.push({ type: 'unpaid', title: 'Tagihan belum dibayar — ' + txn.customerName, text: 'Kamar ' + r.number + ' memiliki sisa ' + fmtIDR((txn.totalBilled || 0) - (txn.amountPaid || 0)) + '.', time: now });
          }
        }
      }
    });
    var u = currentUser();
    if (u && u.role === 'admin') {
      getShifts().forEach(function (s) {
        if (s.status === 'menunggu') {
          out.push({ type: 'shift', title: 'Laporan shift menunggu pemeriksaan', text: s.staffName + ' — selisih kas ' + fmtIDR(s.diff || 0) + '.', time: s.closedAt || now });
        }
      });
    } else if (u) {
      getShifts().forEach(function (s) {
        if (s.status === 'aktif' && s.staffId !== u.id) {
          out.push({ type: 'shift', title: 'Shift aktif oleh ' + s.staffName, text: 'Dibuka ' + timeAgo(s.openedAt) + '. Lakukan serah terima saat pergantian shift.', time: s.openedAt });
        }
      });
    }
    out.sort(function (a, b) { return b.time - a.time; });
    return out.slice(0, 14);
  }

  function openNotifications() {
    var list = computeNotifications();
    var body = list.length ? list.map(function (n) {
      var meta = NOTIF_META[n.type] || NOTIF_META.near;
      return '<div class="notif-item">' +
        '<div class="ni-icon" style="background:' + meta.bg + ';color:' + meta.color + '">' + icon(meta.icon, 16) + '</div>' +
        '<div style="min-width:0"><div class="notif-title">' + esc(n.title) + '</div>' +
        '<div class="small muted">' + esc(n.text) + '</div>' +
        '<div class="activity-time">' + timeAgo(n.time) + '</div></div>' +
      '</div>';
    }).join('') : '<div class="empty"><div class="empty-icon">' + icon('checkCircle') + '</div><div class="empty-title">Tidak ada notifikasi</div><div class="empty-sub">Semua operasional berjalan normal.</div></div>';
    openModal({
      title: 'Pusat Notifikasi',
      large: true,
      body: '<div style="padding-top:4px">' + body + '</div>'
    });
    updateBadges();
  }

  function applyTheme() {
    var s = getSettings();
    var app = s.appearance || {};
    document.body.classList.toggle('dark', app.theme === 'dark');
    document.documentElement.style.setProperty('--accent', app.accent || '#0f6b54');
  }

  /* ---------- Auth (simulasi, LocalStorage) ---------- */
  var ADMIN_ACCOUNT = { name: 'Admin StayFlow', role: 'admin', pass: 'admin123' };

  function getSession() { return read(KEYS.session, null); }
  function currentUser() { return getSession(); }
  function isAdmin() {
    var s = getSession();
    return !!(s && s.role === 'admin');
  }

  function login(email, pass) {
    var key = (email || '').trim().toLowerCase();
    if (key === 'admin@stayflow.id' || key === 'admin') {
      if (ADMIN_ACCOUNT.pass !== pass) return { ok: false, message: 'Password salah. Coba lagi.' };
      store.set(KEYS.session, { email: 'admin@stayflow.id', id: 'ADMIN-001', name: ADMIN_ACCOUNT.name, role: 'admin' });
      return { ok: true, user: ADMIN_ACCOUNT };
    }
    var u = getUsers().find(function (x) {
      return x.email === key || (x.username && x.username.toLowerCase() === key);
    });
    if (!u) return { ok: false, message: 'Email/username tidak terdaftar.' };
    if (u.status === 'nonaktif') return { ok: false, message: 'Akun ini dinonaktifkan oleh Admin.' };
    if (u.pass !== pass) return { ok: false, message: 'Password salah. Coba lagi.' };
    store.set(KEYS.session, { email: u.email, id: u.id, name: u.name, username: u.username, role: u.role || 'staff' });
    return { ok: true, user: { name: u.name, role: u.role || 'staff' } };
  }

  function logout() {
    store.remove(KEYS.session);
    if (location.hash && location.hash !== '#dashboard') location.hash = '#dashboard';
    toast('Anda telah keluar', 'primary');
    showLoginScreen();
  }

  function showLoginScreen() {
    var el = document.getElementById('login-screen');
    if (el) el.hidden = false;
    var email = document.getElementById('login-email');
    if (email) setTimeout(function () { email.focus(); }, 60);
  }
  function hideLoginScreen() {
    var el = document.getElementById('login-screen');
    if (el) el.hidden = true;
  }

  function updateUserUI() {
    var u = currentUser();
    if (!u) return;
    var initials = (u.name || '?').split(/\s+/).map(function (p) { return p[0]; }).slice(0, 2).join('').toUpperCase();
    var nameEl = document.getElementById('user-name');
    var roleEl = document.getElementById('user-role');
    var sideAva = document.getElementById('sidebar-avatar');
    var topAva = document.getElementById('topbar-avatar');
    if (nameEl) nameEl.textContent = u.name;
    if (roleEl) {
      if (u.role === 'admin') roleEl.textContent = 'Owner / Administrator';
      else {
        var me = getUsers().find(function (x) { return x.id === u.id || x.email === u.email; });
        roleEl.textContent = (me && me.jabatan) ? me.jabatan : 'Staff';
      }
    }
    if (sideAva) sideAva.textContent = initials;
    if (topAva) topAva.textContent = initials;
    // Visibilitas menu sesuai role
    var admin = isAdmin();
    document.querySelectorAll('.nav-item[data-role]').forEach(function (el) {
      var role = el.getAttribute('data-role');
      el.hidden = role === 'owner' ? !admin : role === 'staff' ? admin : false;
    });
    // Pilih cabang (multi-lokasi, khusus owner)
    var branchSel = document.getElementById('branch-select');
    if (branchSel) {
      branchSel.hidden = !admin;
      if (admin) renderBranchOptions(branchSel);
    }
  }

  function onLoginSubmit(e) {
    e.preventDefault();
    var email = (document.getElementById('login-email').value || '').trim().toLowerCase();
    var pass = document.getElementById('login-password').value;
    var res = login(email, pass);
    var errEl = document.getElementById('login-error');
    if (res.ok) {
      if (errEl) errEl.hidden = true;
      document.getElementById('login-password').value = '';
      toast('Selamat datang, ' + res.user.name + '!', 'success');
      enterApp();
    } else {
      if (errEl) { errEl.textContent = res.message; errEl.hidden = false; }
    }
  }

  function enterApp() {
    hideLoginScreen();
    updateUserUI();
    updateBadges();
    var target = isAdmin() ? 'dashboard' : 'staff';
    if (!isAdmin()) {
      var hash = (location.hash || '').replace('#', '');
      var view = views[hash];
      if (hash && view && !(view.staffBlocked) && !(view.adminOnly)) target = hash;
    }
    location.hash = '#' + target;
    navigate(target);
  }

  /* ---------- Init ---------- */
  function init() {
    ensureBranches();
    ensureSeed();
    ensureSettings();
    ensureTransactions();
    ensureDemoPayments();
    ensureExpenses();
    ensureUsers();
    applyTheme();

    // Icons
    document.querySelectorAll('[data-icon]').forEach(function (el) {
      el.innerHTML = icon(el.getAttribute('data-icon'));
    });

    // Actions
    document.addEventListener('click', function (e) {
      var actionEl = e.target.closest('[data-action]');
      if (!actionEl) return;
      var action = actionEl.getAttribute('data-action');
      if (action === 'open-sidebar') openSidebar();
      else if (action === 'close-sidebar') closeSidebar();
      else if (action === 'notify') openNotifications();
      else if (action === 'logout') logout();
    });

    // Pindah cabang
    var branchSel = document.getElementById('branch-select');
    if (branchSel) branchSel.addEventListener('change', function () { switchBranch(branchSel.value); });

    // Escape closes modal
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') closeModal();
    });

    // Hash routing
    window.addEventListener('hashchange', function () {
      if (!getSession()) return;
      var hash = (location.hash || '#dashboard').replace('#', '');
      navigate(hash);
    });

    // Redraw grafik dashboard saat ukuran layar berubah (rotasi / resize)
    var resizeTimer = null;
    window.addEventListener('resize', function () {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(function () {
        if (currentView === 'dashboard' && views.dashboard && views.dashboard.afterRender) {
          views.dashboard.afterRender();
        }
      }, 160);
    });

    var loginForm = document.getElementById('login-form');
    if (loginForm) loginForm.addEventListener('submit', onLoginSubmit);

    if (getSession()) enterApp();
    else showLoginScreen();
  }

  /* ---------- Public API ---------- */
  window.StayFlow = {
    KEYS: KEYS,
    store: store,
    icon: icon,
    esc: esc,
    uid: uid,
    fmtDate: fmtDate,
    fmtTime: fmtTime,
    fmtDateTime: fmtDateTime,
    fmtIDR: fmtIDR,
    isToday: isToday,
    timeAgo: timeAgo,
    toast: toast,
    openModal: openModal,
    closeModal: closeModal,
    confirmDialog: confirmDialog,
    registerView: registerView,
    navigate: navigate,
    refresh: refresh,
    logActivity: logActivity,
    updateBadges: updateBadges,
    applyTheme: applyTheme,
    drawDonut: drawDonut,
    drawBars: drawBars,
    getRooms: getRooms,
    setRooms: setRooms,
    getChats: getChats,
    setChats: setChats,
    getRules: getRules,
    setRules: setRules,
    getSettings: getSettings,
    setSettings: setSettings,
    getSyncHistory: getSyncHistory,
    setSyncHistory: setSyncHistory,
    getCampaigns: getCampaigns,
    setCampaigns: setCampaigns,
    getSegments: getSegments,
    setSegments: setSegments,
    getMarketingTemplates: getMarketingTemplates,
    setMarketingTemplates: setMarketingTemplates,
    getActivity: getActivity,
    setActivity: setActivity,
    getExpenses: getExpenses,
    setExpenses: setExpenses,
    getAIChatCount: getAIChatCount,
    getAICost: getAICost,
    isAdmin: isAdmin,
    currentUser: currentUser,
    getTransactions: getTransactions,
    setTransactions: setTransactions,
    getBookings: getBookings,
    setBookings: setBookings,
    getPayments: getPayments,
    setPayments: setPayments,
    getRefunds: getRefunds,
    setRefunds: setRefunds,
    genBookingId: genBookingId,
    genPaymentId: genPaymentId,
    genRefundId: genRefundId,
    recordPayment: recordPayment,
    recordRefund: recordRefund,
    txnSisa: txnSisa,
    txnRefunded: txnRefunded,
    bookingTxns: bookingTxns,
    refreshBookingStatus: refreshBookingStatus,
    getShifts: getShifts,
    setShifts: setShifts,
    getActiveShift: getActiveShift,
    recordCashIncome: recordCashIncome,
    shiftSummary: shiftSummary,
    computeNotifications: computeNotifications,
    openNotifications: openNotifications,
    getUsers: getUsers,
    setUsers: setUsers,
    getBranches: getBranches,
    setBranches: setBranches,
    activeBranchId: activeBranchId,
    getActiveBranch: getActiveBranch,
    switchBranch: switchBranch,
    addBranch: addBranch,
    updateBranch: updateBranch,
    deleteBranch: deleteBranch,
    renderBranchOptions: renderBranchOptions,
    getPayroll: getPayroll,
    setPayroll: setPayroll,
    getPayrollConfig: getPayrollConfig,
    setPayrollConfig: setPayrollConfig,
    getCustomerNotes: getCustomerNotes,
    setCustomerNotes: setCustomerNotes,
    getRoomRate: getRoomRate,
    genTxnId: genTxnId,
    genTxnIds: genTxnIds,
    methodLabel: methodLabel,
    qrisBoxHtml: qrisBoxHtml,
    toggleQrisBox: toggleQrisBox,
    PAYMENT_METHODS: PAYMENT_METHODS,
    PAYMENT_STATUS: PAYMENT_STATUS,
    seedData: seedData,
    defaultSettings: defaultSettings,
    init: init
  };
})();
