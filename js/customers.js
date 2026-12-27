/* =========================================================
   StayFlow — Data Pelanggan
   Diperoleh langsung dari transaksi (satu sumber data).
   Catatan pelayanan tersimpan terpisah per nomor WhatsApp.
   ========================================================= */
(function () {
  'use strict';

  var SF = window.StayFlow;
  var custQ = '';

  function customers() {
    var map = {};
    SF.getTransactions().forEach(function (t) {
      if (!t.customerPhone || t.customerPhone === '-') return;
      var key = t.customerPhone;
      if (!map[key]) {
        map[key] = { phone: key, name: t.customerName, visits: 0, billed: 0, paid: 0, lastRoom: '-', txns: [] };
      }
      map[key].visits += 1;
      map[key].billed += (Number(t.totalBilled) || 0);
      map[key].paid += (Number(t.amountPaid) || 0);
      map[key].name = t.customerName;
      map[key].lastRoom = t.roomNumber;
      map[key].txns.push(t);
    });
    return Object.keys(map).map(function (k) { return map[k]; })
      .sort(function (a, b) { return b.visits - a.visits; });
  }

  function renderTable() {
    var tbody = document.getElementById('cust-tbody');
    var count = document.getElementById('cust-count');
    if (!tbody) return;
    var q = custQ.toLowerCase();
    var list = customers().filter(function (c) {
      return !q || (c.name + ' ' + c.phone).toLowerCase().indexOf(q) !== -1;
    });
    if (!list.length) {
      tbody.innerHTML = '<tr><td colspan="7" class="muted" style="text-align:center;padding:22px">Belum ada data pelanggan</td></tr>';
      if (count) count.textContent = '0 pelanggan';
      return;
    }
    var notes = SF.getCustomerNotes();
    tbody.innerHTML = list.map(function (c) {
      var note = notes[c.phone] || '';
      return '<tr>' +
        '<td class="cell-main">' + SF.esc(c.name) + '</td>' +
        '<td>' + SF.esc(c.phone) + '</td>' +
        '<td>' + c.visits + 'x</td>' +
        '<td class="mono text-right">' + SF.fmtIDR(c.billed) + '</td>' +
        '<td class="mono text-right" style="color:var(--green);font-weight:700">' + SF.fmtIDR(c.paid) + '</td>' +
        '<td>Kamar ' + SF.esc(c.lastRoom) + '</td>' +
        '<td class="small muted" style="max-width:200px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + SF.esc(note || '-') + '</td>' +
        '<td><div class="cell-actions">' +
          '<button class="btn btn-ghost btn-sm" onclick="openCustomerHistory(\'' + SF.esc(c.phone) + '\')" title="Riwayat">' + SF.icon('clock', 14) + '</button>' +
          '<button class="btn btn-ghost btn-sm" onclick="openCustomerNote(\'' + SF.esc(c.phone) + '\')" title="Catatan pelayanan">' + SF.icon('edit', 14) + '</button>' +
        '</div></td>' +
      '</tr>';
    }).join('');
    if (count) count.textContent = list.length + ' pelanggan';
  }

  function openCustomerHistory(phone) {
    var c = customers().find(function (x) { return x.phone === phone; });
    if (!c) return;
    var rows = c.txns.slice().sort(function (a, b) { return b.createdAt - a.createdAt; }).map(function (t) {
      var status = SF.PAYMENT_STATUS[t.paymentStatus] || SF.PAYMENT_STATUS.belum_dibayar;
      return '<tr><td class="mono small">' + SF.esc(t.id) + '</td>' +
        '<td>Kamar ' + SF.esc(t.roomNumber) + '</td>' +
        '<td>' + SF.fmtDate(t.checkInAt) + '</td>' +
        '<td>' + (t.checkOutAt ? SF.fmtDateTime(t.checkOutAt) : '<span class="badge badge-blue"><span class="dot"></span>Menginap</span>') + '</td>' +
        '<td class="mono text-right">' + SF.fmtIDR(t.totalBilled) + '</td>' +
        '<td><span class="badge ' + status.cls + '"><span class="dot"></span>' + status.label + '</span></td>' +
      '</tr>';
    }).join('');
    SF.openModal({
      title: 'Riwayat — ' + c.name,
      large: true,
      body:
        '<div class="field-static"><span class="fs-label">No. WhatsApp</span><span class="fs-value">' + SF.esc(c.phone) + '</span></div>' +
        '<div class="field-static"><span class="fs-label">Total transaksi</span><span class="fs-value">' + c.visits + 'x · ' + SF.fmtIDR(c.billed) + '</span></div>' +
        '<div class="table-wrap"><table class="table"><thead><tr><th>ID</th><th>Kamar</th><th>Check-in</th><th>Check-out</th><th>Tagihan</th><th>Status</th></tr></thead>' +
        '<tbody>' + rows + '</tbody></table></div>'
    });
  }

  function openCustomerNote(phone) {
    var c = customers().find(function (x) { return x.phone === phone; });
    if (!c) return;
    var notes = SF.getCustomerNotes();
    SF.openModal({
      title: 'Catatan Pelayanan — ' + c.name,
      body:
        '<div class="field"><label class="label">Catatan (alergi, preferensi, permintaan khusus)</label>' +
        '<textarea class="textarea" id="cust-note" rows="4" placeholder="Contoh: preferensi kamar lantai 1, alergi debu...">' + SF.esc(notes[phone] || '') + '</textarea></div>' +
        '<p class="hint">' + SF.icon('info', 12) + ' Hanya informasi pelayanan — hindari data sensitif berlebihan.</p>',
      footer:
        '<button class="btn btn-ghost" onclick="StayFlow.closeModal()">Batal</button>' +
        '<button class="btn btn-primary" onclick="saveCustomerNote(\'' + SF.esc(phone) + '\')">' + SF.icon('check') + ' Simpan</button>'
    });
  }

  function saveCustomerNote(phone) {
    var val = (document.getElementById('cust-note').value || '').trim();
    var notes = SF.getCustomerNotes();
    if (val) notes[phone] = val;
    else delete notes[phone];
    SF.setCustomerNotes(notes);
    SF.closeModal();
    SF.toast('Catatan pelayanan disimpan', 'success');
    SF.refresh();
  }

  function render() {
    return '' +
    '<div class="flex between wrap mb-16">' +
      '<div><h2 style="font-size:17px;font-weight:800">Data Pelanggan</h2><div class="muted small">Diperoleh otomatis dari riwayat transaksi</div></div>' +
    '</div>' +
    '<div class="card">' +
      '<div class="card-head"><div><div class="card-title">Daftar Pelanggan</div><div class="card-sub">Cari berdasarkan nama atau nomor WhatsApp</div></div>' +
      '<div class="search-box"><input class="input" id="cust-q" placeholder="Cari nama / nomor WhatsApp..." value="' + SF.esc(custQ) + '" /></div></div>' +
      '<div class="card-body no-pad">' +
        '<div class="table-wrap"><table class="table"><thead><tr>' +
          '<th>Nama</th><th>No. WhatsApp</th><th>Kunjungan</th><th>Total Transaksi</th><th>Sudah Dibayar</th><th>Kamar Terakhir</th><th>Catatan</th><th>Aksi</th>' +
        '</tr></thead><tbody id="cust-tbody"></tbody></table></div>' +
        '<div class="small muted" id="cust-count" style="padding:10px 20px"></div>' +
      '</div>' +
    '</div>';
  }

  function afterRender() {
    var q = document.getElementById('cust-q');
    if (q) q.addEventListener('input', function () { custQ = q.value; renderTable(); });
    renderTable();
  }

  SF.registerView('customers', {
    title: 'Pelanggan',
    subtitle: 'Data pelanggan dari riwayat transaksi',
    eyebrow: 'Data Pelanggan',
    render: render,
    afterRender: afterRender
  });

  window.openCustomerHistory = openCustomerHistory;
  window.openCustomerNote = openCustomerNote;
  window.saveCustomerNote = saveCustomerNote;
})();
