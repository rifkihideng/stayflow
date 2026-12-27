/* =========================================================
   StayFlow — Dashboard Staff
   Tampilan operasional sederhana untuk Staff.
   Sumber data sama dengan dashboard Owner (LocalStorage).
   ========================================================= */
(function () {
  'use strict';

  var SF = window.StayFlow;

  function statCard(iconName, iconCls, value, label, sub) {
    return '<div class="stat-card">' +
      '<div class="stat-icon ' + iconCls + '">' + SF.icon(iconName, 22) + '</div>' +
      '<div class="stat-info"><div class="stat-value" style="font-size:18px">' + value + '</div>' +
      '<div class="stat-label">' + label + '</div>' +
      (sub ? '<div class="stat-trend">' + sub + '</div>' : '') + '</div></div>';
  }

  function activityList(max) {
    var list = SF.getActivity().slice(0, max || 6);
    if (!list.length) return '<div class="empty"><div class="empty-icon">' + SF.icon('clock') + '</div><div class="empty-title">Belum ada aktivitas</div></div>';
    var colors = { checkin: 'var(--green)', checkout: 'var(--primary)', cleaning: 'var(--cyan)', ai: 'var(--purple)', sync: 'var(--cyan)', payment: 'var(--green)', shift: 'var(--purple)', info: 'var(--muted)', room: 'var(--primary)' };
    return list.map(function (a) {
      return '<div class="activity-item">' +
        '<span class="activity-dot" style="background:' + (colors[a.type] || 'var(--muted)') + '"></span>' +
        '<div><div class="activity-text">' + SF.esc(a.text) + '</div>' +
        '<div class="activity-time">' + SF.timeAgo(a.time) + (a.staff ? ' · ' + SF.esc(a.staff) : '') + '</div>' +
        (a.detail ? '<div class="small muted">' + SF.esc(a.detail) + '</div>' : '') +
        '</div></div>';
    }).join('');
  }

  function notifList() {
    var list = SF.computeNotifications().slice(0, 5);
    if (!list.length) return '<div class="empty"><div class="empty-icon">' + SF.icon('checkCircle') + '</div><div class="empty-title">Semua berjalan normal</div><div class="empty-sub">Tidak ada notifikasi operasional.</div></div>';
    var icons = { late: 'alert', near: 'clock', cleaning: 'sparkles', maintenance: 'sliders', unpaid: 'banknote', shift: 'users' };
    var colors = { late: 'var(--red)', near: 'var(--amber)', cleaning: 'var(--cyan)', maintenance: 'var(--amber)', unpaid: 'var(--red)', shift: 'var(--purple)' };
    var bgs = { late: 'var(--red-bg)', near: 'var(--amber-bg)', cleaning: 'var(--cyan-bg)', maintenance: 'var(--amber-bg)', unpaid: 'var(--red-bg)', shift: 'var(--purple-bg)' };
    return list.map(function (n) {
      return '<div class="notif-item">' +
        '<div class="ni-icon" style="background:' + bgs[n.type] + ';color:' + colors[n.type] + '">' + SF.icon(icons[n.type], 16) + '</div>' +
        '<div style="min-width:0"><div class="notif-title">' + SF.esc(n.title) + '</div>' +
        '<div class="small muted">' + SF.esc(n.text) + '</div></div></div>';
    }).join('');
  }

  function shiftCard() {
    var u = SF.currentUser();
    if (!u || u.role !== 'staff') return '';
    var shift = SF.getActiveShift(u.id);
    if (shift) {
      var sum = SF.shiftSummary(shift);
      return '<div class="card">' +
        '<div class="card-head"><div><div class="card-title">Shift Anda Aktif</div><div class="card-sub">Dibuka ' + SF.fmtDateTime(shift.openedAt) + '</div></div>' +
        '<span class="badge badge-green"><span class="dot"></span>Aktif</span></div>' +
        '<div class="card-body">' +
          '<div class="pay-row"><span class="pay-name">Saldo awal</span><span class="pay-amount">' + SF.fmtIDR(shift.openingBalance) + '</span></div>' +
          '<div class="pay-row"><span class="pay-name">Kas tunai masuk</span><span class="pay-amount">' + SF.fmtIDR(sum.cashIn) + '</span></div>' +
          '<div class="pay-row"><span class="pay-name">Pengeluaran</span><span class="pay-amount">' + SF.fmtIDR(sum.expenses) + '</span></div>' +
          '<div class="pay-row"><span class="pay-name">Kas seharusnya</span><span class="pay-amount" style="color:var(--primary)">' + SF.fmtIDR(sum.expectedCash) + '</span></div>' +
          '<div class="flex wrap mt-16"><button class="btn btn-primary" onclick="StayFlow.navigate(\'cash\')">' + SF.icon('banknote') + ' Kelola Kas Shift</button></div>' +
        '</div>' +
      '</div>';
    }
    return '<div class="card">' +
      '<div class="card-head"><div><div class="card-title">Kas Shift</div><div class="card-sub">Belum ada shift berjalan</div></div>' +
      '<span class="badge badge-gray"><span class="dot"></span>Nonaktif</span></div>' +
      '<div class="card-body">' +
        '<p class="small muted mb-16">Mulai shift untuk mencatat pemasukan dan pengeluaran kas secara otomatis.</p>' +
        '<button class="btn btn-primary" onclick="StayFlow.navigate(\'cash\')">' + SF.icon('plus') + ' Mulai Shift</button>' +
      '</div>' +
    '</div>';
  }

  function quickActions() {
    return '<div class="card">' +
      '<div class="card-head"><div><div class="card-title">Aksi Cepat</div><div class="card-sub">Pintasan operasional</div></div></div>' +
      '<div class="card-body">' +
        '<div class="grid grid-2 qa-grid">' +
          '<button class="btn btn-primary" onclick="StayFlow.navigate(\'rooms\')">' + SF.icon('bed') + ' Kelola Kamar</button>' +
          '<button class="btn btn-soft" onclick="StayFlow.navigate(\'transactions\')">' + SF.icon('banknote') + ' Proses Pembayaran</button>' +
          '<button class="btn btn-ghost" onclick="StayFlow.navigate(\'rooms\');setRoomTab(\'reservasi\')">' + SF.icon('calendarCheck') + ' Reservasi Grup</button>' +
          '<button class="btn btn-ghost" onclick="StayFlow.navigate(\'customers\')">' + SF.icon('users') + ' Data Pelanggan</button>' +
          '<button class="btn btn-ghost" onclick="StayFlow.navigate(\'cash\')">' + SF.icon('clock') + ' Kas Shift</button>' +
        '</div>' +
      '</div>' +
    '</div>';
  }

  function render() {
    var rooms = SF.getRooms();
    var txns = SF.getTransactions();
    var c = function (s) { return rooms.filter(function (r) { return r.status === s; }).length; };
    var ciToday = rooms.filter(function (r) { return r.status === 'occupied' && SF.isToday(r.checkInAt); }).length;
    var coToday = txns.filter(function (t) { return t.checkOutAt && SF.isToday(t.checkOutAt); }).length;
    var txnToday = txns.filter(function (t) { return SF.isToday(t.createdAt); }).length;
    var receivedToday = 0;
    txns.forEach(function (t) {
      (t.paidLog || []).forEach(function (p) { if (SF.isToday(p.at)) receivedToday += (Number(p.amount) || 0); });
    });
    var needsClean = c('needs_cleaning');
    var cleaning = c('cleaning');

    return '' +
    '<div class="flex between wrap mb-16">' +
      '<div><h2 style="font-size:17px;font-weight:800">Dashboard Staff</h2><div class="muted small">Ringkasan operasional hari ini</div></div>' +
      '<span class="badge badge-blue">' + SF.icon('clock', 12) + ' ' + SF.fmtDateTime(Date.now()) + '</span>' +
    '</div>' +
    '<div class="grid grid-4">' +
      statCard('checkCircle', 'green', c('available'), 'Kamar Tersedia') +
      statCard('bed', 'blue', c('occupied'), 'Kamar Terisi') +
      statCard('sparkles', 'cyan', needsClean, 'Perlu Dibersihkan', 'Sedang dibersihkan: ' + cleaning) +
      statCard('sliders', 'amber', c('maintenance'), 'Maintenance') +
    '</div>' +
    '<div class="grid grid-4 section-gap">' +
      statCard('login', 'cyan', ciToday, 'Check-in Hari Ini') +
      statCard('logout', 'purple', coToday, 'Check-out Hari Ini') +
      statCard('banknote', 'blue', txnToday, 'Transaksi Hari Ini') +
      statCard('banknote', 'green', SF.fmtIDR(receivedToday), 'Pembayaran Diterima', 'Uang masuk hari ini') +
    '</div>' +
    '<div class="grid grid-3 section-gap">' +
      '<div class="card"><div class="card-head"><div><div class="card-title">Aktivitas Terbaru</div><div class="card-sub">Operasional terkini</div></div></div>' +
        '<div class="card-body" style="padding:8px 20px">' + activityList(6) + '</div></div>' +
      '<div class="card"><div class="card-head"><div><div class="card-title">Notifikasi Operasional</div><div class="card-sub">Butuh tindakan segera</div></div></div>' +
        '<div class="card-body" style="padding:8px 20px">' + notifList() + '</div></div>' +
      '<div class="grid" style="grid-template-columns:1fr;gap:18px">' + shiftCard() + quickActions() + '</div>' +
    '</div>';
  }

  SF.registerView('staff', {
    title: 'Dashboard Staff',
    subtitle: 'Ringkasan operasional untuk staff',
    eyebrow: 'Operasional Staff',
    staffOnly: true,
    render: render
  });
})();
