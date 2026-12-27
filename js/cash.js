/* =========================================================
   StayFlow — Kas Shift
   Staff: mulai shift, catat pemasukan/pengeluaran, tutup kas.
   Owner: pantau seluruh laporan kas & selisih, periksa shift.
   ========================================================= */
(function () {
  'use strict';

  var SF = window.StayFlow;
  var SHIFT_STATUS = {
    aktif: { label: 'Shift Aktif', cls: 'badge-green' },
    menunggu: { label: 'Menunggu Pemeriksaan', cls: 'badge-amber' },
    selesai: { label: 'Shift Selesai', cls: 'badge-blue' }
  };
  var EXPENSE_CATEGORIES = [
    { id: 'umum', label: 'Umum' },
    { id: 'air', label: 'Air' },
    { id: 'listrik', label: 'Listrik' },
    { id: 'lainnya', label: 'Lainnya' }
  ];

  function categoryBreakdown(sum) {
    var rows = EXPENSE_CATEGORIES.map(function (c) {
      var v = sum.byCategory[c.id] || 0;
      if (!v) return '';
      return '<div class="pay-row"><span class="pay-name">' + c.label + '</span><span class="pay-count"></span><span class="pay-amount">' + SF.fmtIDR(v) + '</span></div>';
    }).join('');
    if (!rows) return '';
    return '<div class="settings-row-title mt-16">Rincian Pengeluaran</div>' + rows;
  }

  function shifts() {
    return SF.getShifts().slice().sort(function (a, b) { return b.openedAt - a.openedAt; });
  }

  /* ---------- Bagian Staff ---------- */
  function staffNoShiftCard() {
    return '<div class="card">' +
      '<div class="card-head"><div><div class="card-title">Mulai Shift</div><div class="card-sub">Catat saldo awal kas sebelum bertugas</div></div></div>' +
      '<div class="card-body">' +
        '<div class="field"><label class="label">Saldo Awal Kas (Rp) <span class="req">*</span></label>' +
        '<input class="input" id="shift-opening" type="number" min="0" step="1000" placeholder="Contoh: 100000" /></div>' +
        '<button class="btn btn-primary" onclick="startShift()">' + SF.icon('plus') + ' Mulai Shift</button>' +
      '</div>' +
    '</div>';
  }

  function staffActiveShiftCard(shift) {
    var sum = SF.shiftSummary(shift);
    var methods = SF.PAYMENT_METHODS.map(function (m) {
      return '<div class="pay-row"><span class="pay-name">' + m.label + '</span>' +
        '<span class="pay-count"></span>' +
        '<span class="pay-amount">' + SF.fmtIDR(sum.byMethod[m.id] || 0) + '</span></div>';
    }).join('');
    var allowExpenses = !!(SF.getSettings().allowExpenses);

    return '<div class="card">' +
      '<div class="card-head"><div><div class="card-title">Shift Berjalan</div><div class="card-sub">Dibuka ' + SF.fmtDateTime(shift.openedAt) + ' oleh ' + SF.esc(shift.staffName) + '</div></div>' +
      '<span class="badge badge-green"><span class="dot"></span>Aktif</span></div>' +
      '<div class="card-body">' +
        '<div class="settings-row"><div class="settings-row-title">Saldo awal</div><strong>' + SF.fmtIDR(shift.openingBalance) + '</strong></div>' +
        '<div class="settings-row"><div class="settings-row-title">Pemasukan per metode</div><div style="flex:1;max-width:320px">' + methods + '</div></div>' +
        '<div class="settings-row"><div class="settings-row-title">Total pemasukan</div><strong>' + SF.fmtIDR(sum.totalIn) + '</strong></div>' +
        '<div class="settings-row"><div class="settings-row-title">Pengeluaran operasional</div><strong style="color:var(--red)">' + SF.fmtIDR(sum.expenses) + '</strong></div>' +
        '<div class="settings-row"><div class="settings-row-title">Kas seharusnya tersedia</div><strong style="color:var(--primary)">' + SF.fmtIDR(sum.expectedCash) + '</strong></div>' +
        (allowExpenses
          ? '<div class="divider"></div><div class="settings-row-title mb-16">Catat Pengeluaran Operasional</div>' +
            '<div class="form-row form-row-spread">' +
              '<div class="field"><select class="select" id="exp-category">' +
                EXPENSE_CATEGORIES.map(function (c) { return '<option value="' + c.id + '">' + c.label + '</option>'; }).join('') +
              '</select></div>' +
              '<div class="field"><input class="input" id="exp-amount" type="number" min="0" step="1000" placeholder="Jumlah (Rp)" /></div>' +
              '<div class="field"><input class="input" id="exp-note" placeholder="Keterangan pengeluaran" /></div>' +
              '<div class="field"><button class="btn btn-ghost" onclick="addExpense()">' + SF.icon('plus') + ' Tambah</button></div>' +
            '</div>'
          : '<p class="hint">' + SF.icon('info', 12) + ' Pengeluaran operasional tidak diizinkan oleh Admin.</p>') +
        '<div class="divider"></div>' +
        '<button class="btn btn-primary" onclick="openCloseShift(\'' + shift.id + '\')">' + SF.icon('logout') + ' Akhiri Shift &amp; Laporan</button>' +
      '</div>' +
    '</div>';
  }

  function startShift() {
    var val = parseFloat(document.getElementById('shift-opening').value);
    if (!val || val < 0) { SF.toast('Isi saldo awal kas dengan angka yang valid', 'error'); return; }
    var u = SF.currentUser();
    if (SF.getActiveShift(u.id)) { SF.toast('Anda sudah memiliki shift aktif', 'warning'); return; }
    var shift = {
      id: SF.uid('sh'), staffId: u.id, staffName: u.name,
      openedAt: Date.now(), openingBalance: Math.round(val),
      closedAt: null, actualCash: null, diff: null, note: '',
      status: 'aktif', entries: [], report: null
    };
    SF.setShifts(SF.getShifts().concat([shift]));
    SF.logActivity('Memulai shift kas dengan saldo ' + SF.fmtIDR(shift.openingBalance), 'shift', u.name, { detail: shift.id });
    SF.toast('Shift dimulai. Selamat bertugas!', 'success');
    SF.refresh();
  }

  function addExpense() {
    var u = SF.currentUser();
    var shift = SF.getActiveShift(u.id);
    if (!shift) { SF.toast('Mulai shift terlebih dahulu', 'warning'); return; }
    var amt = Math.max(0, parseFloat(document.getElementById('exp-amount').value) || 0);
    var note = (document.getElementById('exp-note').value || '').trim();
    var catEl = document.getElementById('exp-category');
    var category = catEl ? catEl.value : 'umum';
    if (!amt) { SF.toast('Isi jumlah pengeluaran', 'error'); return; }
    if (!note) { SF.toast('Isi keterangan pengeluaran', 'error'); return; }
    SF.setShifts(SF.getShifts().map(function (s) {
      if (s.id !== shift.id) return s;
      var copy = Object.assign({}, s);
      copy.entries = (s.entries || []).concat([{ id: SF.uid('e'), kind: 'out', method: 'tunai', amount: amt, note: note, category: category, at: Date.now() }]);
      return copy;
    }));
    SF.logActivity('Mencatat pengeluaran ' + SF.fmtIDR(amt) + ' — ' + note, 'shift', u.name, { detail: shift.id });
    SF.toast('Pengeluaran dicatat', 'success');
    SF.refresh();
  }

  function openCloseShift(id) {
    var shift = SF.getShifts().find(function (s) { return s.id === id; });
    if (!shift) return;
    var sum = SF.shiftSummary(shift);
    var staffName = shift.staffName;
    var ci = SF.getTransactions().filter(function (t) {
      return t.staffName === staffName && t.checkInAt >= shift.openedAt && t.status !== 'cancelled';
    }).length;
    var co = SF.getTransactions().filter(function (t) { return t.staffName === staffName && t.checkOutAt && t.checkOutAt >= shift.openedAt; }).length;
    var txnCount = SF.getTransactions().filter(function (t) { return t.staffName === staffName && t.createdAt >= shift.openedAt; }).length;

    SF.openModal({
      title: 'Penutupan Kas — ' + shift.id,
      large: true,
      body:
        '<div class="field-static"><span class="fs-label">Saldo awal</span><span class="fs-value">' + SF.fmtIDR(shift.openingBalance) + '</span></div>' +
        '<div class="field-static"><span class="fs-label">Total pemasukan tunai</span><span class="fs-value" style="color:var(--green)">' + SF.fmtIDR(sum.cashIn) + '</span></div>' +
        '<div class="field-static"><span class="fs-label">Total pengeluaran</span><span class="fs-value" style="color:var(--red)">' + SF.fmtIDR(sum.expenses) + '</span></div>' +
        categoryBreakdown(sum) +
        '<div class="field-static"><span class="fs-label">Kas yang seharusnya tersedia</span><span class="fs-value" id="cash-expected" style="color:var(--primary)">' + SF.fmtIDR(sum.expectedCash) + '</span></div>' +
        '<div class="field"><label class="label">Jumlah Uang Tunai Aktual (Rp) <span class="req">*</span></label>' +
        '<input class="input" id="cash-actual" type="number" min="0" step="1000" value="' + sum.expectedCash + '" oninput="recalcCash()" /></div>' +
        '<div class="field-static"><span class="fs-label">Selisih Kas (sistem − aktual)</span><span class="fs-value" id="cash-diff" style="color:var(--amber)">' + SF.fmtIDR(0) + '</span></div>' +
        '<div class="field"><label class="label">Keterangan Selisih (wajib jika ada selisih)</label>' +
        '<textarea class="textarea" id="cash-note" rows="2" placeholder="Jelaskan penyebab selisih kas..."></textarea></div>' +
        '<div class="divider"></div>' +
        '<div class="settings-row-title mb-16">Laporan Shift</div>' +
        '<div class="form-row-3">' +
          '<div class="field"><label class="label">Jumlah Check-in</label><input class="input" id="rep-ci" type="number" min="0" value="' + ci + '" /></div>' +
          '<div class="field"><label class="label">Jumlah Check-out</label><input class="input" id="rep-co" type="number" min="0" value="' + co + '" /></div>' +
          '<div class="field"><label class="label">Total Transaksi</label><input class="input" id="rep-tx" type="number" min="0" value="' + txnCount + '" /></div>' +
        '</div>' +
        '<div class="form-row">' +
          '<div class="field"><label class="label">Kondisi Kamar</label><select class="select" id="rep-rooms"><option>Baik</option><option>Sedang</option><option>Butuh Perhatian</option></select></div>' +
          '<div class="field"><label class="label">Kondisi Kas</label><select class="select" id="rep-cash"><option>Seimbang</option><option>Selisih Kecil</option><option>Selisih Besar</option></select></div>' +
        '</div>' +
        '<div class="field"><label class="label">Kendala Operasional</label><textarea class="textarea" id="rep-issue" rows="2" placeholder="Kendala selama shift (opsional)"></textarea></div>' +
        '<div class="field"><label class="label">Catatan untuk Staff Berikutnya</label><textarea class="textarea" id="rep-next" rows="2" placeholder="Serah terima untuk shift selanjutnya (opsional)"></textarea></div>',
      footer:
        '<button class="btn btn-ghost" onclick="StayFlow.closeModal()">Batal</button>' +
        '<button class="btn btn-primary" onclick="confirmCloseShift(\'' + shift.id + '\')">' + SF.icon('check') + ' Akhiri Shift</button>'
    });
  }

  function recalcCash() {
    var expectedEl = document.getElementById('cash-expected');
    var actualEl = document.getElementById('cash-actual');
    var diffEl = document.getElementById('cash-diff');
    if (!expectedEl || !actualEl || !diffEl) return;
    var expected = parseFloat(expectedEl.textContent.replace(/[^0-9]/g, '')) || 0;
    var actual = Math.max(0, parseFloat(actualEl.value) || 0);
    var diff = expected - actual;
    diffEl.textContent = (diff > 0 ? '-' : '') + SF.fmtIDR(Math.abs(diff));
    diffEl.style.color = diff === 0 ? 'var(--green)' : 'var(--amber)';
  }

  function confirmCloseShift(id) {
    var shift = SF.getShifts().find(function (s) { return s.id === id; });
    if (!shift || shift.status !== 'aktif') { SF.toast('Shift tidak aktif', 'error'); return; }
    var sum = SF.shiftSummary(shift);
    var actual = Math.max(0, parseFloat(document.getElementById('cash-actual').value) || 0);
    var diff = sum.expectedCash - actual;
    var note = (document.getElementById('cash-note').value || '').trim();
    if (diff !== 0 && !note) { SF.toast('Isi keterangan selisih kas', 'error'); return; }
    var report = {
      checkins: parseInt(document.getElementById('rep-ci').value, 10) || 0,
      checkouts: parseInt(document.getElementById('rep-co').value, 10) || 0,
      transactions: parseInt(document.getElementById('rep-tx').value, 10) || 0,
      roomCondition: document.getElementById('rep-rooms').value,
      cashCondition: document.getElementById('rep-cash').value,
      issues: (document.getElementById('rep-issue').value || '').trim(),
      nextNotes: (document.getElementById('rep-next').value || '').trim()
    };
    SF.setShifts(SF.getShifts().map(function (s) {
      if (s.id !== id) return s;
      return Object.assign({}, s, {
        closedAt: Date.now(), actualCash: actual, diff: diff,
        note: note, status: 'menunggu', report: report
      });
    }));
    SF.logActivity('Menutup shift kas — selisih ' + SF.fmtIDR(diff), 'shift', shift.staffName, { detail: shift.id });
    SF.closeModal();
    SF.toast('Shift diakhiri. Laporan menunggu pemeriksaan Owner.', 'success');
    SF.refresh();
  }

  /* ---------- Bagian Owner ---------- */
  function ownerShiftsTable() {
    var list = shifts();
    var rows = list.length ? list.map(function (s) {
      var meta = SHIFT_STATUS[s.status] || SHIFT_STATUS.menunggu;
      var actions = '<button class="btn btn-ghost btn-sm" onclick="openShiftDetail(\'' + s.id + '\')" title="Detail">' + SF.icon('eye', 14) + '</button>';
      if (s.status === 'menunggu') {
        actions += '<button class="btn btn-success btn-sm" onclick="approveShift(\'' + s.id + '\')">' + SF.icon('check', 14) + ' Selesai</button>';
      }
      return '<tr>' +
        '<td class="mono small">' + SF.esc(s.id) + '</td>' +
        '<td class="cell-main">' + SF.esc(s.staffName) + '</td>' +
        '<td>' + SF.fmtDateTime(s.openedAt) + '</td>' +
        '<td>' + (s.closedAt ? SF.fmtDateTime(s.closedAt) : '-') + '</td>' +
        '<td class="mono text-right">' + SF.fmtIDR(s.openingBalance) + '</td>' +
        '<td class="mono text-right">' + (s.actualCash !== null ? SF.fmtIDR(s.actualCash) : '-') + '</td>' +
        '<td class="mono text-right" style="color:' + ((s.diff || 0) !== 0 ? 'var(--amber)' : 'var(--green)') + ';font-weight:700">' + (s.diff !== null ? SF.fmtIDR(s.diff) : '-') + '</td>' +
        '<td><span class="badge ' + meta.cls + '"><span class="dot"></span>' + meta.label + '</span></td>' +
        '<td><div class="cell-actions">' + actions + '</div></td>' +
      '</tr>';
    }).join('') : '<tr><td colspan="9" class="muted" style="text-align:center;padding:22px">Belum ada laporan shift</td></tr>';

    return '<div class="card">' +
      '<div class="card-head"><div><div class="card-title">Laporan Kas Shift</div><div class="card-sub">Seluruh shift staff + selisih kas</div></div></div>' +
      '<div class="table-wrap"><table class="table"><thead><tr>' +
        '<th>ID</th><th>Staff</th><th>Dibuka</th><th>Ditutup</th><th>Saldo Awal</th><th>Kas Aktual</th><th>Selisih</th><th>Status</th><th>Aksi</th>' +
      '</tr></thead><tbody>' + rows + '</tbody></table></div>' +
    '</div>';
  }

  function openShiftDetail(id) {
    var s = SF.getShifts().find(function (x) { return x.id === id; });
    if (!s) return;
    var sum = SF.shiftSummary(s);
    var meta = SHIFT_STATUS[s.status] || SHIFT_STATUS.menunggu;
    var rep = s.report || {};
    SF.openModal({
      title: 'Detail Shift — ' + s.staffName,
      large: true,
      body:
        '<div class="field-static"><span class="fs-label">Status</span><span class="fs-value"><span class="badge ' + meta.cls + '">' + meta.label + '</span></span></div>' +
        '<div class="form-row">' +
          '<div class="field-static"><span class="fs-label">Dibuka</span><span class="fs-value">' + SF.fmtDateTime(s.openedAt) + '</span></div>' +
          '<div class="field-static"><span class="fs-label">Ditutup</span><span class="fs-value">' + (s.closedAt ? SF.fmtDateTime(s.closedAt) : '-') + '</span></div>' +
        '</div>' +
        '<div class="settings-row"><div class="settings-row-title">Saldo awal</div><strong>' + SF.fmtIDR(s.openingBalance) + '</strong></div>' +
        '<div class="settings-row"><div class="settings-row-title">Pemasukan tunai</div><strong style="color:var(--green)">' + SF.fmtIDR(sum.cashIn) + '</strong></div>' +
        '<div class="settings-row"><div class="settings-row-title">Pemasukan non-tunai</div><strong>' + SF.fmtIDR(sum.totalIn - sum.cashIn) + '</strong></div>' +
        '<div class="settings-row"><div class="settings-row-title">Pengeluaran</div><strong style="color:var(--red)">' + SF.fmtIDR(sum.expenses) + '</strong></div>' +
        categoryBreakdown(sum) +
        '<div class="settings-row"><div class="settings-row-title">Kas seharusnya</div><strong style="color:var(--primary)">' + SF.fmtIDR(sum.expectedCash) + '</strong></div>' +
        '<div class="settings-row"><div class="settings-row-title">Kas aktual</div><strong>' + (s.actualCash !== null ? SF.fmtIDR(s.actualCash) : '-') + '</strong></div>' +
        '<div class="settings-row"><div class="settings-row-title">Selisih kas</div><strong style="color:' + ((s.diff || 0) !== 0 ? 'var(--amber)' : 'var(--green)') + '">' + (s.diff !== null ? SF.fmtIDR(s.diff) : '-') + '</strong></div>' +
        (s.note ? '<div class="settings-row"><div class="settings-row-title">Keterangan selisih</div><span class="small">' + SF.esc(s.note) + '</span></div>' : '') +
        '<div class="divider"></div><div class="settings-row-title mb-16">Laporan Shift</div>' +
        '<div class="form-row-3">' +
          '<div class="field-static"><span class="fs-label">Check-in</span><span class="fs-value">' + (rep.checkins || 0) + '</span></div>' +
          '<div class="field-static"><span class="fs-label">Check-out</span><span class="fs-value">' + (rep.checkouts || 0) + '</span></div>' +
          '<div class="field-static"><span class="fs-label">Transaksi</span><span class="fs-value">' + (rep.transactions || 0) + '</span></div>' +
        '</div>' +
        '<div class="form-row">' +
          '<div class="field-static"><span class="fs-label">Kondisi kamar</span><span class="fs-value">' + SF.esc(rep.roomCondition || '-') + '</span></div>' +
          '<div class="field-static"><span class="fs-label">Kondisi kas</span><span class="fs-value">' + SF.esc(rep.cashCondition || '-') + '</span></div>' +
        '</div>' +
        '<div class="settings-row"><div class="settings-row-title">Kendala operasional</div><span class="small">' + SF.esc(rep.issues || '-') + '</span></div>' +
        '<div class="settings-row"><div class="settings-row-title">Catatan untuk staff berikutnya</div><span class="small">' + SF.esc(rep.nextNotes || '-') + '</span></div>'
    });
  }

  function approveShift(id) {
    if (!SF.isAdmin()) { SF.toast('Hanya Owner yang dapat memeriksa laporan shift', 'error'); return; }
    SF.confirmDialog('Tandai shift ini selesai diperiksa?', function () {
      SF.setShifts(SF.getShifts().map(function (s) {
        return s.id === id ? Object.assign({}, s, { status: 'selesai' }) : s;
      }));
      SF.toast('Shift ditandai selesai', 'success');
      SF.logActivity('Memeriksa & menyelesaikan laporan shift ' + id, 'shift', (SF.currentUser() || {}).name);
      SF.refresh();
    });
  }

  function render() {
    var u = SF.currentUser();
    var isOwner = u && u.role === 'admin';
    var shift = !isOwner ? SF.getActiveShift(u.id) : null;
    var body = '';

    if (isOwner) {
      body = ownerShiftsTable();
    } else if (shift) {
      body = staffActiveShiftCard(shift);
    } else {
      body = staffNoShiftCard();
    }
    return '' +
    '<div class="flex between wrap mb-16">' +
      '<div><h2 style="font-size:17px;font-weight:800">' + (isOwner ? 'Laporan Kas Shift' : 'Kas Shift') + '</h2>' +
      '<div class="muted small">' + (isOwner ? 'Pantau kas, selisih, dan laporan seluruh staff' : 'Kelola kas harian Anda selama bertugas') + '</div></div>' +
    '</div>' +
    body;
  }

  SF.registerView('cash', {
    title: 'Kas Shift',
    subtitle: 'Pengelolaan kas & laporan shift',
    eyebrow: 'Kas',
    render: render
  });

  window.startShift = startShift;
  window.addExpense = addExpense;
  window.openCloseShift = openCloseShift;
  window.recalcCash = recalcCash;
  window.confirmCloseShift = confirmCloseShift;
  window.openShiftDetail = openShiftDetail;
  window.approveShift = approveShift;
})();
