/* =========================================================
   StayFlow — Transaksi Staff
   Halaman operasional staff: lihat & proses pembayaran,
   cetak struk, pantau yang belum lunas.
   ========================================================= */
(function () {
  'use strict';

  var SF = window.StayFlow;
  var trState = { q: '', status: '', mine: false };
  var trDefaultedFor = null;

  function txns() {
    return SF.getTransactions().slice().sort(function (a, b) { return b.createdAt - a.createdAt; });
  }

  function filtered() {
    var q = trState.q.toLowerCase();
    var u = SF.currentUser();
    var meName = u ? u.name : '';
    return txns().filter(function (t) {
      if (q) {
        var hay = ((t.id || '') + ' ' + (t.customerName || '') + ' ' + (t.staffName || '') + ' ' + (t.roomNumber || '')).toLowerCase();
        if (hay.indexOf(q) === -1) return false;
      }
      if (trState.status && t.paymentStatus !== trState.status) return false;
      if (trState.mine && t.staffName !== meName) return false;
      return true;
    });
  }

  function renderTable() {
    var tbody = document.getElementById('trx-tbody');
    var count = document.getElementById('trx-count');
    if (!tbody) return;
    var list = filtered();
    if (!list.length) {
      tbody.innerHTML = '<tr><td colspan="10" class="muted" style="text-align:center;padding:22px">Tidak ada transaksi yang cocok</td></tr>';
      if (count) count.textContent = '0 transaksi';
      return;
    }
    tbody.innerHTML = list.map(function (t) {
      var status = SF.PAYMENT_STATUS[t.paymentStatus] || SF.PAYMENT_STATUS.belum_dibayar;
      var remaining = Math.max(0, (Number(t.totalBilled) || 0) - (Number(t.amountPaid) || 0));
      var actions = '<button class="btn btn-ghost btn-sm" onclick="printReceipt(\'' + t.id + '\')" title="Cetak struk">' + SF.icon('printer', 14) + '</button>';
      if (t.paymentStatus !== 'lunas' && t.status !== 'cancelled') {
        actions += '<button class="btn btn-success btn-sm" onclick="openPaymentModal(\'' + t.id + '\')" title="Proses pembayaran">' + SF.icon('banknote', 14) + ' Bayar</button>';
      }
      return '<tr>' +
        '<td class="mono small">' + SF.esc(t.id) + '</td>' +
        '<td>' + SF.fmtDate(t.createdAt) + '<div class="cell-sub">' + SF.fmtTime(t.createdAt) + '</div></td>' +
        '<td class="cell-main">Kamar ' + SF.esc(t.roomNumber) + '</td>' +
        '<td>' + SF.esc(t.customerName) + ((Number(t.guestCount) || 1) > 1 || t.guest2Name ? '<div class="cell-sub">' + (Number(t.guestCount) || 1) + ' tamu' + (t.guest2Name ? ' · ' + SF.esc(t.guest2Name) : '') + '</div>' : '') + '</td>' +
        '<td>' + SF.esc(t.staffName) + '</td>' +
        '<td class="mono text-right">' + SF.fmtIDR(t.totalBilled) + '</td>' +
        '<td class="mono text-right">' + SF.fmtIDR(t.amountPaid || 0) + '</td>' +
        '<td class="mono text-right" style="color:' + (remaining > 0 ? 'var(--red)' : 'var(--green)') + ';font-weight:700">' + SF.fmtIDR(remaining) + '</td>' +
        '<td><span class="badge badge-gray">' + SF.esc(SF.methodLabel(t.paymentMethod)) + '</span></td>' +
        '<td><span class="badge ' + status.cls + '"><span class="dot"></span>' + status.label + '</span>' +
        (t.bookingId ? '<span class="badge badge-cyan" style="margin-left:4px">' + SF.icon('calendarCheck', 11) + ' Grup</span>' : '') +
        (t.status === 'active' ? '<div class="cell-sub">sedang menginap</div>' : '') + '</td>' +
        '<td><div class="cell-actions">' + actions + '</div></td>' +
      '</tr>';
    }).join('');
    if (count) count.textContent = list.length + ' transaksi';
  }

  function openPaymentModal(id) {
    var t = SF.getTransactions().find(function (x) { return x.id === id; });
    if (!t) return;
    if (t.status === 'cancelled') { SF.toast('Transaksi ini telah dibatalkan', 'warning'); return; }
    if (t.paymentStatus === 'lunas') { SF.toast('Transaksi sudah lunas', 'warning'); return; }
    var remaining = Math.max(0, (Number(t.totalBilled) || 0) - (Number(t.amountPaid) || 0));
    var methods = SF.PAYMENT_METHODS.map(function (m) {
      return '<option value="' + m.id + '"' + (m.id === t.paymentMethod ? ' selected' : '') + '>' + m.label + '</option>';
    }).join('');
    SF.openModal({
      title: 'Proses Pembayaran — ' + t.id,
      body:
        '<div class="field-static"><span class="fs-label">Kamar</span><span class="fs-value">Kamar ' + SF.esc(t.roomNumber) + ' · ' + SF.esc(t.customerName) + '</span></div>' +
        '<div class="field-static"><span class="fs-label">Total Tagihan</span><span class="fs-value">' + SF.fmtIDR(t.totalBilled) + '</span></div>' +
        '<div class="field-static"><span class="fs-label">Sudah Dibayar</span><span class="fs-value">' + SF.fmtIDR(t.amountPaid || 0) + '</span></div>' +
        '<div class="field-static"><span class="fs-label">Sisa Tagihan</span><span class="fs-value" id="pay-remaining" style="color:var(--red)">' + SF.fmtIDR(remaining) + '</span></div>' +
        '<div class="form-row">' +
          '<div class="field"><label class="label">Jumlah Diterima (Rp)</label>' +
          '<input class="input" id="pay-amount" type="number" min="0" step="1000" value="' + remaining + '" oninput="recalcPayment()" /></div>' +
          '<div class="field"><label class="label">Metode Pembayaran</label><select class="select" id="pay-method" onchange="StayFlow.toggleQrisBox(this)">' + methods + '</select></div>' +
        '</div>' +
        SF.qrisBoxHtml() +
        '<div class="field-static"><span class="fs-label">Kembalian</span><span class="fs-value" id="pay-change">' + SF.fmtIDR(0) + '</span></div>' +
        '<p class="hint">' + SF.icon('info', 12) + ' Simulasi pembayaran (LocalStorage) — bukan pembayaran terverifikasi bank/payment gateway.</p>',
      footer:
        '<button class="btn btn-ghost" onclick="StayFlow.closeModal()">Batal</button>' +
        '<button class="btn btn-success" onclick="submitPayment(\'' + id + '\')">' + SF.icon('check') + ' Simpan Pembayaran</button>'
    });
  }

  function recalcPayment() {
    var remEl = document.getElementById('pay-remaining');
    var amtEl = document.getElementById('pay-amount');
    var changeEl = document.getElementById('pay-change');
    if (!remEl || !amtEl || !changeEl) return;
    var remaining = parseFloat(remEl.textContent.replace(/[^0-9]/g, '')) || 0;
    var amt = Math.max(0, parseFloat(amtEl.value) || 0);
    changeEl.textContent = SF.fmtIDR(Math.max(0, amt - remaining));
  }

  var payBusy = false;
  function submitPayment(id) {
    if (payBusy) return;
    var t = SF.getTransactions().find(function (x) { return x.id === id; });
    if (!t) return;
    if (t.status === 'cancelled') { SF.toast('Transaksi telah dibatalkan', 'warning'); return; }
    var amt = Math.max(0, parseFloat(document.getElementById('pay-amount').value) || 0);
    var method = document.getElementById('pay-method').value;
    if (!amt) { SF.toast('Masukkan jumlah pembayaran', 'error'); return; }
    payBusy = true;
    var btn = document.querySelector('.modal-foot .btn-success');
    if (btn) btn.disabled = true;
    var sisa = SF.txnSisa(t);
    var alloc = Math.min(amt, sisa);
    var res = SF.recordPayment({
      amount: amt, method: method,
      allocations: alloc > 0 ? [{ txnId: t.id, amount: alloc }] : [],
      bookingId: t.bookingId || null,
      note: 'Pembayaran transaksi ' + t.id
    });
    if (!res.ok) { payBusy = false; if (btn) btn.disabled = false; SF.toast(res.message, 'error'); return; }
    SF.recordCashIncome(amt, method, 'Pembayaran ' + t.id + ' — Kamar ' + t.roomNumber);
    var updated = SF.getTransactions().find(function (x) { return x.id === id; });
    var lunas = updated ? updated.paymentStatus === 'lunas' : false;
    SF.logActivity('Menerima pembayaran ' + SF.fmtIDR(amt) + ' (' + SF.methodLabel(method) + ') untuk ' + t.customerName, 'payment', (SF.currentUser() || {}).name, { room: t.roomNumber, detail: t.id });
    payBusy = false;
    SF.closeModal();
    SF.toast(lunas ? 'Pembayaran lunas. Terima kasih!' : 'Pembayaran dicatat. Sisa ' + SF.fmtIDR(Math.max(0, (t.totalBilled || 0) - (updated ? updated.amountPaid : 0))) + '.', lunas ? 'success' : 'warning');
    SF.refresh();
  }

  function render() {
    var txnAll = txns();
    var today = txnAll.filter(function (t) { return SF.isToday(t.createdAt); }).length;
    var unpaid = txnAll.filter(function (t) { return t.status !== 'cancelled' && t.paymentStatus !== 'lunas'; }).length;
    var receivedToday = 0;
    txnAll.forEach(function (t) {
      (t.paidLog || []).forEach(function (p) { if (SF.isToday(p.at)) receivedToday += (Number(p.amount) || 0); });
    });
    var u = SF.currentUser();
    // Default di-set sekali per user: staff melihat transaksinya sendiri, Admin melihat semua
    if (u && trDefaultedFor !== u.id) {
      trState.mine = u.role !== 'admin';
      trDefaultedFor = u.id;
    }
    var mine = txnAll.filter(function (t) { return t.staffName === (u ? u.name : ''); }).length;

    return '' +
    '<div class="flex between wrap mb-16">' +
      '<div><h2 style="font-size:17px;font-weight:800">Transaksi</h2><div class="muted small">Proses pembayaran & pantau tagihan</div></div>' +
    '</div>' +
    '<div class="grid grid-4">' +
      '<div class="stat-card"><div class="stat-icon blue">' + SF.icon('file', 22) + '</div><div class="stat-info"><div class="stat-value" style="font-size:18px">' + today + '</div><div class="stat-label">Transaksi Hari Ini</div></div></div>' +
      '<div class="stat-card"><div class="stat-icon red">' + SF.icon('alert', 22) + '</div><div class="stat-info"><div class="stat-value" style="font-size:18px">' + unpaid + '</div><div class="stat-label">Belum Lunas</div></div></div>' +
      '<div class="stat-card"><div class="stat-icon green">' + SF.icon('banknote', 22) + '</div><div class="stat-info"><div class="stat-value" style="font-size:18px">' + SF.fmtIDR(receivedToday) + '</div><div class="stat-label">Diterima Hari Ini</div></div></div>' +
      '<div class="stat-card"><div class="stat-icon purple">' + SF.icon('users', 22) + '</div><div class="stat-info"><div class="stat-value" style="font-size:18px">' + mine + '</div><div class="stat-label">Transaksi Saya</div></div></div>' +
    '</div>' +
    '<div class="card section-gap">' +
      '<div class="card-head"><div><div class="card-title">Riwayat Transaksi</div><div class="card-sub">Transaksi otomatis tercatat dari check-in/out</div></div>' +
        '<label class="switch"><input type="checkbox" id="trx-mine" ' + (trState.mine ? 'checked' : '') + ' /><span class="switch-track"></span><span class="switch-text">Transaksi Saya</span></label>' +
      '</div>' +
      '<div class="card-body no-pad">' +
        '<div style="padding:14px 20px 0" class="filter-bar">' +
          '<div class="search-box"><input class="input" id="trx-q" placeholder="Cari ID, pelanggan, kamar..." value="' + SF.esc(trState.q) + '" /></div>' +
          '<div><select class="select" id="trx-status">' +
            '<option value="">Semua Status</option>' +
            '<option value="belum_dibayar"' + (trState.status === 'belum_dibayar' ? ' selected' : '') + '>Belum Lunas</option>' +
            '<option value="lunas"' + (trState.status === 'lunas' ? ' selected' : '') + '>Lunas</option>' +
          '</select></div>' +
        '</div>' +
        '<div class="table-wrap"><table class="table"><thead><tr>' +
          '<th>ID</th><th>Tanggal</th><th>Kamar</th><th>Pelanggan</th><th>Staff</th><th>Tagihan</th><th>Diterima</th><th>Sisa</th><th>Metode</th><th>Status</th><th>Aksi</th>' +
        '</tr></thead><tbody id="trx-tbody"></tbody></table></div>' +
        '<div class="small muted" id="trx-count" style="padding:10px 20px"></div>' +
      '</div>' +
    '</div>';
  }

  function afterRender() {
    var q = document.getElementById('trx-q');
    if (q) q.addEventListener('input', function () { trState.q = q.value; renderTable(); });
    var s = document.getElementById('trx-status');
    if (s) s.addEventListener('change', function () { trState.status = s.value; renderTable(); });
    var m = document.getElementById('trx-mine');
    if (m) m.addEventListener('change', function () { trState.mine = m.checked; renderTable(); });
    renderTable();
  }

  SF.registerView('transactions', {
    title: 'Transaksi',
    subtitle: 'Pembayaran & riwayat transaksi operasional',
    eyebrow: 'Operasional',
    render: render,
    afterRender: afterRender
  });

  window.openPaymentModal = openPaymentModal;
  window.recalcPayment = recalcPayment;
  window.submitPayment = submitPayment;
})();
