/* =========================================================
   StayFlow — Dashboard
   Ringkasan statistik, grafik okupansi, aktivitas terbaru
   ========================================================= */
(function () {
  'use strict';

  var SF = window.StayFlow;

  /* Status kamar bersama (dipakai juga oleh rooms.js & spreadsheet.js) */
  window.ROOM_STATUS = {
    available: { label: 'Tersedia', cls: 'badge-green', color: '#1b9e6e' },
    occupied: { label: 'Terisi', cls: 'badge-blue', color: '#3b82c4' },
    needs_cleaning: { label: 'Perlu Dibersihkan', cls: 'badge-cyan', color: '#07829f' },
    cleaning: { label: 'Sedang Dibersihkan', cls: 'badge-purple', color: '#6d5ae0' },
    maintenance: { label: 'Maintenance', cls: 'badge-amber', color: '#c27308' }
  };

  function countByStatus(rooms, status) {
    return rooms.filter(function (r) { return r.status === status; }).length;
  }

  function checkinsToday(rooms) {
    return rooms.filter(function (r) { return r.status === 'occupied' && SF.isToday(r.checkInAt); }).length;
  }

  function checkoutsToday(rooms) {
    var count = 0;
    rooms.forEach(function (r) {
      (r.history || []).forEach(function (h) {
        if (SF.isToday(h.checkOutAt)) count++;
      });
    });
    return count;
  }

  function last7Days() {
    var days = [];
    var names = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];
    for (var i = 6; i >= 0; i--) {
      var d = new Date();
      d.setDate(d.getDate() - i);
      days.push({ date: d, label: names[d.getDay()] });
    }
    return days;
  }

  function sameDay(ts, date) {
    if (!ts) return false;
    var d = new Date(ts);
    return d.getDate() === date.getDate() && d.getMonth() === date.getMonth() && d.getFullYear() === date.getFullYear();
  }

  function weeklySeries(rooms) {
    var days = last7Days();
    var checkins = days.map(function (d) {
      return rooms.filter(function (r) { return sameDay(r.checkInAt, d.date); }).length;
    });
    var checkouts = days.map(function (d) {
      var c = 0;
      rooms.forEach(function (r) {
        (r.history || []).forEach(function (h) { if (sameDay(h.checkOutAt, d.date)) c++; });
      });
      return c;
    });
    return { labels: days.map(function (d) { return d.label; }), checkins: checkins, checkouts: checkouts };
  }

  function statCard(iconName, iconCls, value, label, sub) {
    return '<div class="stat-card">' +
      '<div class="stat-icon ' + iconCls + '">' + SF.icon(iconName, 22) + '</div>' +
      '<div class="stat-info">' +
        '<div class="stat-value">' + value + '</div>' +
        '<div class="stat-label">' + label + '</div>' +
        (sub ? '<div class="stat-trend">' + sub + '</div>' : '') +
      '</div>' +
    '</div>';
  }

  function kpiCard(iconName, iconCls, value, label, sub) {
    return '<div class="stat-card kpi-card">' +
      '<div class="stat-icon ' + iconCls + '">' + SF.icon(iconName, 23) + '</div>' +
      '<div class="stat-info">' +
        '<div class="stat-value">' + value + '</div>' +
        '<div class="stat-label">' + label + '</div>' +
        (sub ? '<div class="stat-trend" style="font-weight:600;color:var(--muted)">' + sub + '</div>' : '') +
      '</div>' +
    '</div>';
  }

  function metricCell(value, label, sub) {
    return '<div class="metric-cell">' +
      '<span class="mc-value">' + value + '</span>' +
      '<span class="mc-label">' + label + '</span>' +
      (sub ? '<span class="mc-sub">' + sub + '</span>' : '') +
    '</div>';
  }

  function renderActivity() {
    var list = SF.getActivity().slice(0, 8);
    if (!list.length) {
      return '<div class="empty"><div class="empty-icon">' + SF.icon('clock') + '</div><div class="empty-title">Belum ada aktivitas</div><div class="empty-sub">Aktivitas akan muncul di sini.</div></div>';
    }
    var colors = { checkin: 'var(--green)', checkout: 'var(--primary)', ai: 'var(--purple)', sync: 'var(--cyan)', marketing: 'var(--amber)', info: 'var(--muted)', room: 'var(--primary)' };
    return list.map(function (a) {
      return '<div class="activity-item">' +
        '<span class="activity-dot" style="background:' + (colors[a.type] || 'var(--muted)') + '"></span>' +
        '<div><div class="activity-text">' + SF.esc(a.text) + '</div><div class="activity-time">' + SF.timeAgo(a.time) + (a.staff ? ' · ' + SF.esc(a.staff) : '') + '</div></div>' +
      '</div>';
    }).join('');
  }

  function render() {
    var rooms = SF.getRooms();
    var total = rooms.length;
    var available = countByStatus(rooms, 'available');
    var occupied = countByStatus(rooms, 'occupied');
    var maintenance = countByStatus(rooms, 'maintenance');
    var ciToday = checkinsToday(rooms);
    var coToday = checkoutsToday(rooms);
    var convos = SF.getChats().length;
    var aiChats = SF.getAIChatCount();
    var aiCost = SF.getAICost();
    var occupancy = total ? Math.round((occupied / total) * 100) : 0;
    var week = weeklySeries(rooms);
    var revenueToday = SF.getPayments().filter(function (p) { return SF.isToday(p.at); })
      .reduce(function (s, p) { return s + (Number(p.amount) || 0); }, 0);

    return '' +
      '<div class="section-eyebrow">Ringkasan Kinerja</div>' +
      '<div class="grid grid-4">' +
        kpiCard('banknote', 'green', SF.fmtIDR(revenueToday), 'Pendapatan Hari Ini', 'Kas masuk hari ini') +
        kpiCard('bed', 'blue', occupied, 'Kamar Terisi', 'Okupansi ' + occupancy + '%') +
        kpiCard('checkCircle', 'green', available, 'Kamar Tersedia') +
        kpiCard('login', 'cyan', ciToday, 'Check-in Hari Ini') +
      '</div>' +

      '<div class="metric-strip section-gap">' +
        metricCell(total, 'Total Kamar') +
        metricCell(maintenance, 'Maintenance') +
        metricCell(coToday, 'Check-out Hari Ini') +
        metricCell(convos, 'Percakapan WA') +
        metricCell(aiChats, 'Chat AI', 'Biaya ' + SF.fmtIDR(aiCost)) +
      '</div>' +

      '<div class="section-eyebrow section-gap">Analisis Okupansi & Aktivitas</div>' +
      '<div class="grid grid-3">' +
        // Okupansi donut
        '<div class="card">' +
          '<div class="card-head"><div><div class="card-title">Okupansi Kamar</div><div class="card-sub">Distribusi status kamar saat ini</div></div></div>' +
          '<div class="card-body">' +
            '<div class="chart-box" style="height:230px">' +
              '<canvas id="donut-chart" style="width:100%;height:100%"></canvas>' +
            '</div>' +
            '<div class="legend mt-16">' +
              '<span class="legend-item"><span class="legend-swatch" style="background:#1b9e6e"></span>Tersedia (' + available + ')</span>' +
              '<span class="legend-item"><span class="legend-swatch" style="background:#3b82c4"></span>Terisi (' + occupied + ')</span>' +
              '<span class="legend-item"><span class="legend-swatch" style="background:#07829f"></span>Perlu Dibersihkan (' + countByStatus(rooms, 'needs_cleaning') + ')</span>' +
              '<span class="legend-item"><span class="legend-swatch" style="background:#6d5ae0"></span>Sedang Dibersihkan (' + countByStatus(rooms, 'cleaning') + ')</span>' +
              '<span class="legend-item"><span class="legend-swatch" style="background:#c27308"></span>Maintenance (' + maintenance + ')</span>' +
            '</div>' +
          '</div>' +
        '</div>' +
        // Grafik mingguan
        '<div class="card" style="grid-column: span 2">' +
          '<div class="card-head"><div><div class="card-title">Aktivitas Check-in / Check-out</div><div class="card-sub">7 hari terakhir</div></div>' +
            '<div class="legend"><span class="legend-item"><span class="legend-swatch" style="background:#3b82c4"></span>Check-in</span>' +
            '<span class="legend-item"><span class="legend-swatch" style="background:#1b9e6e"></span>Check-out</span></div>' +
          '</div>' +
          '<div class="card-body"><canvas id="bars-chart" style="width:100%;height:230px"></canvas></div>' +
        '</div>' +
      '</div>' +

      '<div class="section-eyebrow section-gap">Operasional & Ringkasan AI</div>' +
      '<div class="grid grid-2">' +
        '<div class="card">' +
          '<div class="card-head"><div><div class="card-title">Aktivitas Terbaru</div><div class="card-sub">Jejak operasional terkini</div></div>' +
            '<button class="btn btn-ghost btn-sm" onclick="StayFlow.navigate(\'rooms\')">Kelola Kamar</button></div>' +
          '<div class="card-body" style="padding-top:8px;padding-bottom:8px">' + renderActivity() + '</div>' +
        '</div>' +
        '<div class="card">' +
          '<div class="card-head"><div><div class="card-title">Ringkasan AI</div><div class="card-sub">Penggunaan balasan otomatis berbasis AI</div></div></div>' +
          '<div class="card-body">' +
            '<div class="settings-row"><div><div class="settings-row-title">Tarif AI per chat</div><div class="settings-row-desc">' + SF.fmtIDR(SF.getSettings().aiRate) + '</div></div><span class="badge badge-purple">' + SF.icon('sparkles', 12) + ' Aktif</span></div>' +
            '<div class="settings-row"><div><div class="settings-row-title">Total chat AI</div><div class="settings-row-desc">Jumlah balasan yang dihasilkan AI</div></div><strong class="mono">' + aiChats + ' chat</strong></div>' +
            '<div class="settings-row"><div><div class="settings-row-title">Estimasi biaya AI</div><div class="settings-row-desc">Akumulasi pemakaian saat ini</div></div><strong class="mono">' + SF.fmtIDR(aiCost) + '</strong></div>' +
            '<div class="mt-16 flex wrap">' +
              '<button class="btn btn-soft" onclick="StayFlow.navigate(\'whatsapp\')">' + SF.icon('message') + ' Buka WhatsApp</button>' +
              (SF.isAdmin() ? '<button class="btn btn-ghost" onclick="StayFlow.navigate(\'settings\')">' + SF.icon('sliders') + ' Atur Tarif</button>' : '') +
            '</div>' +
          '</div>' +
        '</div>' +
      '</div>';
  }

  function afterRender() {
    var rooms = SF.getRooms();
    var available = countByStatus(rooms, 'available');
    var occupied = countByStatus(rooms, 'occupied');
    var maintenance = countByStatus(rooms, 'maintenance');
    var total = rooms.length;
    var occupancy = total ? Math.round((occupied / total) * 100) : 0;

    var donut = document.getElementById('donut-chart');
    if (donut) {
      var needsClean = countByStatus(rooms, 'needs_cleaning');
      var cleaning = countByStatus(rooms, 'cleaning');
      SF.drawDonut(donut, [
        { label: 'Tersedia', value: available, color: '#1b9e6e' },
        { label: 'Terisi', value: occupied, color: '#3b82c4' },
        { label: 'Perlu Dibersihkan', value: needsClean, color: '#07829f' },
        { label: 'Sedang Dibersihkan', value: cleaning, color: '#6d5ae0' },
        { label: 'Maintenance', value: maintenance, color: '#c27308' }
      ], occupancy + '%', 'Okupansi');
    }

    var bars = document.getElementById('bars-chart');
    if (bars) {
      var week = weeklySeries(rooms);
      SF.drawBars(bars, week.labels, [
        { label: 'Check-in', color: '#3b82c4', data: week.checkins },
        { label: 'Check-out', color: '#1b9e6e', data: week.checkouts }
      ]);
    }
  }

  SF.registerView('dashboard', {
    title: 'Dashboard',
    subtitle: 'Ringkasan performa bisnis Anda',
    eyebrow: 'Ringkasan Owner',
    staffBlocked: true,
    render: render,
    afterRender: afterRender
  });
})();
