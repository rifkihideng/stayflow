/* =========================================================
   StayFlow — Gaji Staff (Payroll)
   Skema gaji fleksibel: harian, per-shift, fee per kamar
   dibersihkan, atau on-call. Dihitung otomatis dari data
   shift & housekeeping, lalu dicatat & ditandai dibayar.
   ========================================================= */
(function () {
  'use strict';

  var SF = window.StayFlow;

  var SCHEMES = [
    { id: 'harian', label: 'Harian' },
    { id: 'per_shift', label: 'Per Shift' },
    { id: 'fee_kamar', label: 'Fee per Kamar Dibersihkan' },
    { id: 'oncall', label: 'On-Call' }
  ];

  function currentPeriod() {
    var d = new Date();
    return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2);
  }

  function staffList() {
    return SF.getUsers().filter(function (u) { return u.role === 'staff'; });
  }

  function staffUnits(u) {
    var shifts = SF.getShifts().filter(function (s) { return s.staffId === u.id; });
    var shiftsDone = shifts.filter(function (s) { return s.status === 'selesai'; }).length;
    var days = {};
    shifts.forEach(function (s) {
      var d = new Date(s.openedAt);
      days[d.getFullYear() + '-' + d.getMonth() + '-' + d.getDate()] = true;
    });
    var roomsCleaned = 0;
    SF.getRooms().forEach(function (r) {
      (r.cleaningHistory || []).forEach(function (c) {
        if (c.cleanedById === u.id || (!c.cleanedById && c.cleanedBy === u.name)) roomsCleaned++;
      });
    });
    return { shiftsDone: shiftsDone, days: Object.keys(days).length, roomsCleaned: roomsCleaned };
  }

  function schemeOf(u) {
    var cfg = SF.getPayrollConfig()[u.id] || {};
    return { scheme: cfg.scheme || 'per_shift', rate: Number(cfg.rate) || 0 };
  }

  function unitsFor(scheme, st) {
    if (scheme === 'harian') return st.days;
    if (scheme === 'fee_kamar') return st.roomsCleaned;
    return st.shiftsDone; // per_shift & oncall memakai jumlah shift selesai
  }

  function unitLabel(scheme) {
    if (scheme === 'harian') return 'hari kerja';
    if (scheme === 'fee_kamar') return 'kamar';
    return 'shift';
  }

  function estimateFor(u, st) {
    var sc = schemeOf(u);
    var units = unitsFor(sc.scheme, st);
    return { scheme: sc.scheme, rate: sc.rate, units: units, amount: Math.round((Number(sc.rate) || 0) * units) };
  }

  /* ---------- Aksi simpan konfigurasi skema ---------- */
  function setStaffScheme(staffId, scheme) {
    var cfg = SF.getPayrollConfig();
    cfg[staffId] = cfg[staffId] || {};
    cfg[staffId].scheme = scheme;
    SF.setPayrollConfig(cfg);
  }

  function setStaffRate(staffId, rate) {
    var cfg = SF.getPayrollConfig();
    cfg[staffId] = cfg[staffId] || {};
    cfg[staffId].rate = Math.max(0, parseFloat(rate) || 0);
    SF.setPayrollConfig(cfg);
  }

  /* ---------- Bayarkan gaji ---------- */
  function openPayModal(staffId) {
    var u = staffList().find(function (x) { return x.id === staffId; });
    if (!u) return;
    var st = staffUnits(u);
    var est = estimateFor(u, st);
    var schemeMeta = SCHEMES.filter(function (s) { return s.id === est.scheme; })[0] || SCHEMES[1];
    SF.openModal({
      title: 'Bayar Gaji — ' + u.name,
      body:
        '<div class="field-static"><span class="fs-label">Staff</span><span class="fs-value">' + SF.esc(u.name) + ' (' + SF.esc(u.jabatan || 'Staff') + ')</span></div>' +
        '<div class="field-static"><span class="fs-label">Skema</span><span class="fs-value">' + schemeMeta.label + ' — tarif ' + SF.fmtIDR(est.rate) + '</span></div>' +
        '<div class="form-row">' +
          '<div class="field-static"><span class="fs-label">Shift selesai</span><span class="fs-value">' + st.shiftsDone + '</span></div>' +
          '<div class="field-static"><span class="fs-label">Kamar dibersihkan</span><span class="fs-value">' + st.roomsCleaned + '</span></div>' +
        '</div>' +
        '<div class="field-static"><span class="fs-label">Satuan dihitung (' + unitLabel(est.scheme) + ')</span><span class="fs-value">' + est.units + ' × ' + SF.fmtIDR(est.rate) + ' = <strong>' + SF.fmtIDR(est.amount) + '</strong></span></div>' +
        '<div class="field"><label class="label">Nominal Dibayar (Rp) <span class="req">*</span></label>' +
        '<input class="input" id="pay-amount" type="number" min="0" step="1000" value="' + est.amount + '" /></div>' +
        '<div class="field"><label class="label">Catatan (opsional)</label>' +
        '<input class="input" id="pay-note" placeholder="Contoh: gaji minggu ini + bonus" /></div>',
      footer:
        '<button class="btn btn-ghost" onclick="StayFlow.closeModal()">Batal</button>' +
        '<button class="btn btn-primary" onclick="submitPay(\'' + SF.esc(staffId) + '\')">' + SF.icon('check') + ' Catat Pembayaran</button>'
    });
    setTimeout(function () { var el = document.getElementById('pay-amount'); if (el) el.focus(); }, 50);
  }

  function submitPay(staffId) {
    var u = staffList().find(function (x) { return x.id === staffId; });
    if (!u) return;
    var amount = Math.max(0, Math.round(parseFloat(document.getElementById('pay-amount').value) || 0));
    var note = (document.getElementById('pay-note').value || '').trim();
    if (!amount) { SF.toast('Isi nominal gaji yang valid', 'error'); return; }
    var est = estimateFor(u, staffUnits(u));
    var rec = {
      id: SF.uid('pay'), staffId: u.id, staffName: u.name,
      period: currentPeriod(), scheme: est.scheme, rate: est.rate, units: est.units,
      amount: amount, paid: true, paidAt: Date.now(), note: note, createdAt: Date.now()
    };
    SF.setPayroll(SF.getPayroll().concat([rec]));
    SF.closeModal();
    SF.toast('Pembayaran gaji ' + u.name + ' dicatat (' + SF.fmtIDR(amount) + ')', 'success');
    SF.logActivity('Membayar gaji ' + u.name + ' — ' + SF.fmtIDR(amount) + ' (' + rec.period + ')', 'payroll');
    SF.refresh();
  }

  function openManualModal() {
    var staff = staffList();
    if (!staff.length) { SF.toast('Belum ada staff terdaftar', 'warning'); return; }
    var opts = staff.map(function (u) { return '<option value="' + u.id + '">' + SF.esc(u.name) + '</option>'; }).join('');
    SF.openModal({
      title: 'Catat Gaji / Bonus Manual',
      body:
        '<div class="form-row">' +
          '<div class="field"><label class="label">Staff <span class="req">*</span></label><select class="select" id="man-staff">' + opts + '</select></div>' +
          '<div class="field"><label class="label">Periode</label><input class="input" id="man-period" type="month" value="' + currentPeriod() + '" /></div>' +
        '</div>' +
        '<div class="field"><label class="label">Nominal (Rp) <span class="req">*</span></label>' +
        '<input class="input" id="man-amount" type="number" min="0" step="1000" placeholder="Contoh: 150000" /></div>' +
        '<div class="field"><label class="label">Catatan</label>' +
        '<input class="input" id="man-note" placeholder="Contoh: bonus, lembur, potongan..." /></div>' +
        '<div class="field"><label class="switch"><input type="checkbox" id="man-paid" checked /><span class="switch-track"></span><span class="switch-text">Sudah dibayar</span></label></div>',
      footer:
        '<button class="btn btn-ghost" onclick="StayFlow.closeModal()">Batal</button>' +
        '<button class="btn btn-primary" onclick="submitManual()">' + SF.icon('check') + ' Simpan</button>'
    });
  }

  function submitManual() {
    var staffId = document.getElementById('man-staff').value;
    var u = staffList().find(function (x) { return x.id === staffId; });
    if (!u) return;
    var amount = Math.max(0, Math.round(parseFloat(document.getElementById('man-amount').value) || 0));
    var period = document.getElementById('man-period').value || currentPeriod();
    var note = (document.getElementById('man-note').value || '').trim();
    var paid = document.getElementById('man-paid').checked;
    if (!amount) { SF.toast('Isi nominal yang valid', 'error'); return; }
    SF.setPayroll(SF.getPayroll().concat([{
      id: SF.uid('pay'), staffId: u.id, staffName: u.name, period: period,
      scheme: 'manual', rate: 0, units: 0, amount: amount, paid: paid,
      paidAt: paid ? Date.now() : null, note: note, createdAt: Date.now()
    }]));
    SF.closeModal();
    SF.toast('Catatan gaji disimpan', 'success');
    SF.refresh();
  }

  function togglePaid(id) {
    SF.setPayroll(SF.getPayroll().map(function (r) {
      if (r.id !== id) return r;
      return Object.assign({}, r, { paid: !r.paid, paidAt: !r.paid ? Date.now() : null });
    }));
    SF.toast('Status pembayaran diperbarui', 'success');
    SF.refresh();
  }

  function deletePay(id) {
    SF.confirmDialog('Hapus catatan gaji ini?', function () {
      SF.setPayroll(SF.getPayroll().filter(function (r) { return r.id !== id; }));
      SF.toast('Catatan gaji dihapus', 'success');
      SF.refresh();
    });
  }

  /* ---------- Render ---------- */
  function calcCard() {
    var staff = staffList();
    if (!staff.length) {
      return '<div class="card"><div class="card-body"><div class="empty"><div class="empty-icon">' + SF.icon('users') + '</div><div class="empty-title">Belum ada staff</div><div class="empty-sub">Tambahkan staff di Pengaturan → Manajemen Staff.</div></div></div></div>';
    }
    var rows = staff.map(function (u) {
      var st = staffUnits(u);
      var sc = schemeOf(u);
      var est = estimateFor(u, st);
      var schemeOpts = SCHEMES.map(function (s) {
        return '<option value="' + s.id + '"' + (sc.scheme === s.id ? ' selected' : '') + '>' + s.label + '</option>';
      }).join('');
      return '<tr>' +
        '<td class="cell-main">' + SF.esc(u.name) + '<div class="cell-sub">' + SF.esc(u.jabatan || 'Staff') + '</div></td>' +
        '<td><select class="select select-sm" onchange="setStaffScheme(\'' + SF.esc(u.id) + '\', this.value)">' + schemeOpts + '</select></td>' +
        '<td><input class="input input-sm" type="number" min="0" step="1000" value="' + sc.rate + '" onchange="setStaffRate(\'' + SF.esc(u.id) + '\', this.value)" /></td>' +
        '<td class="mono text-center">' + st.shiftsDone + '</td>' +
        '<td class="mono text-center">' + st.roomsCleaned + '</td>' +
        '<td class="mono text-right">' + est.units + ' × ' + SF.fmtIDR(est.rate) + '<div style="font-weight:700;color:var(--primary)">' + SF.fmtIDR(est.amount) + '</div></td>' +
        '<td><div class="cell-actions"><button class="btn btn-primary btn-sm" onclick="openPayModal(\'' + SF.esc(u.id) + '\')">' + SF.icon('banknote', 14) + ' Bayar</button></div></td>' +
      '</tr>';
    }).join('');
    return '<div class="card">' +
      '<div class="card-head"><div><div class="card-title">Perhitungan Gaji</div><div class="card-sub">Skema fleksibel: harian, per-shift, fee per kamar, atau on-call</div></div></div>' +
      '<div class="table-wrap"><table class="table"><thead><tr>' +
        '<th>Staff</th><th>Skema</th><th>Tarif (Rp)</th><th>Shift Selesai</th><th>Kamar Dibersihkan</th><th>Perkiraan Gaji</th><th>Aksi</th>' +
      '</tr></thead><tbody>' + rows + '</tbody></table></div>' +
      '<div class="small muted" style="padding:10px 20px">' + SF.icon('info', 12) + ' Shift dihitung dari laporan kas yang sudah diperiksa Owner; kamar dibersihkan dihitung dari riwayat housekeeping. Perkiraan otomatis tersimpan saat tarif/skema diubah.</div>' +
    '</div>';
  }

  function historyCard() {
    var list = SF.getPayroll().slice().sort(function (a, b) { return b.createdAt - a.createdAt; });
    var rows = list.length ? list.map(function (r) {
      return '<tr>' +
        '<td class="mono small">' + SF.esc(r.id) + '</td>' +
        '<td class="cell-main">' + SF.esc(r.staffName) + '</td>' +
        '<td class="mono">' + SF.esc(r.period) + '</td>' +
        '<td>' + SF.esc((SCHEMES.filter(function (s) { return s.id === r.scheme; })[0] || { label: 'Manual' }).label) + '</td>' +
        '<td class="mono text-right">' + SF.fmtIDR(r.amount) + '</td>' +
        '<td>' + (r.paid ? '<span class="badge badge-green"><span class="dot"></span>Dibayar</span>' : '<span class="badge badge-red"><span class="dot"></span>Belum</span>') + '</td>' +
        '<td class="small muted">' + (r.paidAt ? SF.fmtDateTime(r.paidAt) : '-') + '</td>' +
        '<td class="small muted">' + SF.esc(r.note || '-') + '</td>' +
        '<td><div class="cell-actions">' +
          '<button class="btn btn-ghost btn-sm" onclick="togglePaid(\'' + r.id + '\')" title="Ubah status bayar">' + SF.icon(r.paid ? 'x' : 'check', 14) + '</button>' +
          '<button class="btn btn-danger-soft btn-sm" onclick="deletePay(\'' + r.id + '\')">' + SF.icon('trash', 14) + '</button>' +
        '</div></td>' +
      '</tr>';
    }).join('') : '<tr><td colspan="9" class="muted" style="text-align:center;padding:22px">Belum ada catatan gaji</td></tr>';

    return '<div class="card section-gap">' +
      '<div class="card-head"><div><div class="card-title">Riwayat Pembayaran Gaji</div><div class="card-sub">Semua catatan gaji, bonus, dan potongan</div></div>' +
      '<button class="btn btn-primary btn-sm" onclick="openManualModal()">' + SF.icon('plus', 14) + ' Catat Manual</button></div>' +
      '<div class="table-wrap"><table class="table"><thead><tr>' +
        '<th>ID</th><th>Staff</th><th>Periode</th><th>Skema</th><th>Nominal</th><th>Status</th><th>Dibayar</th><th>Catatan</th><th>Aksi</th>' +
      '</tr></thead><tbody>' + rows + '</tbody></table></div>' +
    '</div>';
  }

  function render() {
    var period = currentPeriod();
    var paidThisMonth = SF.getPayroll().filter(function (r) { return r.period === period && r.paid; })
      .reduce(function (s, r) { return s + (Number(r.amount) || 0); }, 0);
    var pending = SF.getPayroll().filter(function (r) { return !r.paid; })
      .reduce(function (s, r) { return s + (Number(r.amount) || 0); }, 0);

    function stat(iconName, cls, value, label) {
      return '<div class="stat-card"><div class="stat-icon ' + cls + '">' + SF.icon(iconName, 22) + '</div>' +
        '<div class="stat-info"><div class="stat-value" style="font-size:18px">' + value + '</div>' +
        '<div class="stat-label">' + label + '</div></div></div>';
    }

    return '' +
    '<div class="flex between wrap mb-16">' +
      '<div><h2 style="font-size:17px;font-weight:800">Gaji Staff</h2><div class="muted small">Skema fleksibel &amp; riwayat pembayaran</div></div>' +
      '<button class="btn btn-primary" onclick="openManualModal()">' + SF.icon('plus') + ' Catat Manual</button></div>' +
    '<div class="grid grid-3">' +
      stat('users', 'blue', staffList().length, 'Staff Terdaftar') +
      stat('banknote', 'green', SF.fmtIDR(paidThisMonth), 'Dibayar Bulan Ini') +
      stat('alert', 'red', SF.fmtIDR(pending), 'Belum Dibayar') +
    '</div>' +
    '<div class="section-gap">' + calcCard() + '</div>' +
    historyCard();
  }

  SF.registerView('payroll', {
    title: 'Gaji Staff',
    subtitle: 'Skema gaji fleksibel & riwayat pembayaran',
    eyebrow: 'Sumber Daya',
    adminOnly: true,
    render: render
  });

  window.setStaffScheme = setStaffScheme;
  window.setStaffRate = setStaffRate;
  window.openPayModal = openPayModal;
  window.submitPay = submitPay;
  window.openManualModal = openManualModal;
  window.submitManual = submitManual;
  window.togglePaid = togglePaid;
  window.deletePay = deletePay;
})();
