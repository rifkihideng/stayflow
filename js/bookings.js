/* =========================================================
   StayFlow — Reservasi Grup (Multi-Room Booking)
   Satu Booking ID -> banyak transaksi kamar.
   Pembayaran gabungan dialokasikan ke beberapa transaksi
   tanpa penghitungan ganda. Per kamar: check-out, bayar, batal.
   ========================================================= */
(function () {
  'use strict';

  var SF = window.StayFlow;
  var bk = { q: '', status: '' };

  var BK_STATUS = {
    active: { label: 'Aktif', cls: 'badge-green' },
    done: { label: 'Selesai', cls: 'badge-blue' },
    cancelled: { label: 'Dibatalkan', cls: 'badge-gray' }
  };

  function bookings() {
    return SF.getBookings().slice().sort(function (a, b) { return b.createdAt - a.createdAt; });
  }

  function bookingStats(b) {
    var txns = SF.bookingTxns(b.id);
    var activeTxns = txns.filter(function (t) { return t.status !== 'cancelled'; });
    var billed = activeTxns.reduce(function (s, t) { return s + (Number(t.totalBilled) || 0); }, 0);
    var paid = activeTxns.reduce(function (s, t) { return s + (Number(t.amountPaid) || 0); }, 0);
    var refunded = txns.reduce(function (s, t) { return s + SF.txnRefunded(t.id); }, 0);
    return { rooms: txns.length, billed: billed, paid: paid, refunded: refunded, sisa: billed - paid, activeRooms: txns.filter(function (t) { return t.status === 'active'; }).length };
  }

  function ownerStats() {
    var list = bookings();
    var totals = list.reduce(function (a, b) {
      var s = bookingStats(b);
      a.rooms += s.rooms; a.billed += s.billed; a.paid += s.paid; a.refunded += s.refunded; a.sisa += s.sisa;
      return a;
    }, { rooms: 0, billed: 0, paid: 0, refunded: 0, sisa: 0 });
    var groupPayments = SF.getPayments().filter(function (p) { return p.allocations && p.allocations.length > 1; }).length;
    var roomTxns = SF.getTransactions().filter(function (t) { return t.bookingId; }).length;

    function stat(iconName, cls, value, label, sub) {
      return '<div class="stat-card"><div class="stat-icon ' + cls + '">' + SF.icon(iconName, 22) + '</div>' +
        '<div class="stat-info"><div class="stat-value" style="font-size:18px">' + value + '</div>' +
        '<div class="stat-label">' + label + '</div>' + (sub ? '<div class="stat-trend">' + sub + '</div>' : '') + '</div></div>';
    }
    return '<div class="grid grid-4">' +
      stat('calendarCheck', 'blue', list.length, 'Jumlah Reservasi') +
      stat('bed', 'blue', totals.rooms, 'Kamar Dipesan') +
      stat('banknote', 'purple', SF.fmtIDR(totals.billed), 'Total Nilai Tagihan') +
      stat('banknote', 'green', SF.fmtIDR(totals.paid), 'Total Diterima', 'Refund: ' + SF.fmtIDR(totals.refunded)) +
      stat('moneyTransfer', 'cyan', groupPayments, 'Pembayaran Gabungan', '1 bayar untuk beberapa kamar') +
      stat('file', 'purple', roomTxns, 'Transaksi per Kamar') +
      stat('alert', 'red', SF.fmtIDR(totals.sisa), 'Sisa Pembayaran') +
      stat('checkCircle', 'green', list.filter(function (b) { return b.status === 'done'; }).length, 'Reservasi Selesai', 'Aktif: ' + list.filter(function (b) { return b.status === 'active'; }).length) +
    '</div>';
  }

  /* ---------- Tabel & detail ---------- */
  function renderTable() {
    var tbody = document.getElementById('bk-tbody');
    if (!tbody) return;
    var q = bk.q.toLowerCase();
    var list = bookings().filter(function (b) {
      if (q) {
        var hay = ((b.id || '') + ' ' + (b.mainCustomer || '') + ' ' + (b.mainPhone || '')).toLowerCase();
        if (hay.indexOf(q) === -1) return false;
      }
      if (bk.status && b.status !== bk.status) return false;
      return true;
    });
    if (!list.length) {
      tbody.innerHTML = '<tr><td colspan="8" class="muted" style="text-align:center;padding:22px">Belum ada reservasi grup</td></tr>';
      return;
    }
    tbody.innerHTML = list.map(function (b) {
      var s = bookingStats(b);
      var meta = BK_STATUS[b.status] || BK_STATUS.active;
      return '<tr>' +
        '<td class="mono cell-main">' + SF.esc(b.id) + '</td>' +
        '<td>' + SF.esc(b.mainCustomer) + '<div class="cell-sub">' + SF.esc(b.mainPhone) + '</div></td>' +
        '<td>' + s.rooms + ' kamar' + (s.activeRooms ? '<div class="cell-sub">' + s.activeRooms + ' masih menginap</div>' : '') + '</td>' +
        '<td class="mono text-right">' + SF.fmtIDR(s.billed) + '</td>' +
        '<td class="mono text-right">' + SF.fmtIDR(s.paid) + '</td>' +
        '<td class="mono text-right" style="color:' + (s.sisa > 0 ? 'var(--red)' : 'var(--green)') + ';font-weight:700">' + SF.fmtIDR(s.sisa) + '</td>' +
        '<td><span class="badge ' + meta.cls + '"><span class="dot"></span>' + meta.label + '</span></td>' +
        '<td><div class="cell-actions">' +
          '<button class="btn btn-primary btn-sm" onclick="openBookingDetail(\'' + b.id + '\')">' + SF.icon('eye', 14) + ' Detail</button>' +
          '<button class="btn btn-ghost btn-sm" onclick="openBookingEdit(\'' + b.id + '\')" title="Edit reservasi">' + SF.icon('edit', 14) + '</button>' +
          '<button class="btn btn-ghost btn-sm" onclick="openBookingStatus(\'' + b.id + '\')" title="Ubah status">' + SF.icon('refresh', 14) + '</button>' +
          '<button class="btn btn-danger-soft btn-sm" onclick="deleteBooking(\'' + b.id + '\')" title="Hapus reservasi">' + SF.icon('trash', 14) + '</button>' +
        '</div></td>' +
      '</tr>';
    }).join('');
  }

  function openBookingDetail(id) {
    var b = bookings().find(function (x) { return x.id === id; });
    if (!b) return;
    var txns = SF.bookingTxns(id).sort(function (a, z) { return a.createdAt - z.createdAt; });
    var payments = SF.getPayments().filter(function (p) { return p.bookingId === id || p.allocations.some(function (a) { return txns.some(function (t) { return t.id === a.txnId; }); }); });
    var refunds = SF.getRefunds().filter(function (r) { return txns.some(function (t) { return t.id === r.txnId; }); });

    var roomRows = txns.map(function (t) {
      var st = SF.PAYMENT_STATUS[t.paymentStatus] || SF.PAYMENT_STATUS.belum_dibayar;
      var sisa = SF.txnSisa(t);
      var actions = '';
      if (t.status === 'active') {
        actions += '<button class="btn btn-success btn-sm" onclick="bkCheckout(\'' + t.roomId + '\')">' + SF.icon('logout', 14) + ' Check-out</button>';
        actions += '<button class="btn btn-danger-soft btn-sm" onclick="bkCancelRoom(\'' + t.id + '\')">' + SF.icon('x', 14) + ' Batal</button>';
      }
      if (sisa > 0 && t.status !== 'cancelled') {
        actions += '<button class="btn btn-soft btn-sm" onclick="bkPayRoom(\'' + t.id + '\')">' + SF.icon('banknote', 14) + ' Bayar</button>';
      }
      return '<tr>' +
        '<td class="cell-main">Kamar ' + SF.esc(t.roomNumber) + '</td>' +
        '<td>' + SF.esc(t.customerName) + '<div class="cell-sub">' + (Number(t.guestCount) || 1) + ' tamu' + ((Number(t.guestFee) || 0) > 0 ? ' · +' + SF.fmtIDR(t.guestFee) : '') + (t.guest2Name ? ' · dengan ' + SF.esc(t.guest2Name) : '') + '</div></td>' +
        '<td>' + t.durationHours + ' jam</td>' +
        '<td>' + SF.fmtDateTime(t.checkInAt) + '</td>' +
        '<td>' + SF.fmtDateTime(t.estimatedCheckOutAt) + '</td>' +
        '<td>' + (t.checkOutAt ? SF.fmtDateTime(t.checkOutAt) : (t.status === 'cancelled' ? 'Dibatalkan' : '-')) + '</td>' +
        '<td class="mono text-right">' + SF.fmtIDR(t.totalBilled) + '</td>' +
        '<td class="mono text-right">' + SF.fmtIDR(t.amountPaid || 0) + '</td>' +
        '<td class="mono text-right" style="color:' + (sisa > 0 ? 'var(--red)' : 'var(--green)') + ';font-weight:700">' + SF.fmtIDR(sisa) + '</td>' +
        '<td><span class="badge ' + st.cls + '"><span class="dot"></span>' + st.label + '</span></td>' +
        '<td><div class="cell-actions">' + actions + '</div></td>' +
      '</tr>';
    }).join('');

    var payRows = payments.length ? payments.map(function (p) {
      var alloc = p.allocations.map(function (a) {
        var t = txns.find(function (x) { return x.id === a.txnId; });
        return 'Kamar ' + (t ? t.roomNumber : '?') + ': ' + SF.fmtIDR(a.amount);
      }).join(' · ');
      return '<tr><td class="mono small">' + SF.esc(p.id) + '</td>' +
        '<td class="mono text-right">' + SF.fmtIDR(p.amount) + '</td>' +
        '<td>' + SF.esc(SF.methodLabel(p.method)) + '</td>' +
        '<td class="small muted">' + SF.esc(alloc || '-') + '</td>' +
        '<td>' + SF.fmtDateTime(p.at) + '</td>' +
        '<td>' + SF.esc(p.staffName) + '</td></tr>';
    }).join('') : '<tr><td colspan="6" class="muted" style="text-align:center;padding:16px">Belum ada pembayaran</td></tr>';

    var refundRows = refunds.length ? refunds.map(function (r) {
      var t = txns.find(function (x) { return x.id === r.txnId; });
      return '<tr><td class="mono small">' + SF.esc(r.id) + '</td>' +
        '<td class="mono text-right" style="color:var(--red)">' + SF.fmtIDR(r.amount) + '</td>' +
        '<td>Kamar ' + (t ? t.roomNumber : '?') + '</td>' +
        '<td class="small muted">' + SF.esc(r.reason) + '</td>' +
        '<td>' + SF.fmtDateTime(r.at) + '</td>' +
        '<td>' + SF.esc(r.staffName) + '</td></tr>';
    }).join('') : '';

    SF.openModal({
      title: 'Reservasi ' + b.id,
      large: true,
      body:
        '<div class="form-row">' +
          '<div class="field-static"><span class="fs-label">Pelanggan Utama</span><span class="fs-value">' + SF.esc(b.mainCustomer) + ' (' + SF.esc(b.mainPhone) + ')</span></div>' +
          '<div class="field-static"><span class="fs-label">Status</span><span class="fs-value">' + (BK_STATUS[b.status] || BK_STATUS.active).label + '</span></div>' +
        '</div>' +
        (b.mainAge ? '<div class="field-static"><span class="fs-label">Umur</span><span class="fs-value">' + b.mainAge + ' tahun</span></div>' : '') +
        (b.ktpData ? '<div class="field-static"><span class="fs-label">Foto KTP Utama</span><span class="fs-value"><img src="' + b.ktpData + '" alt="Foto KTP" style="max-width:200px;width:100%;border-radius:8px;border:1px solid var(--border);display:block" /></span></div>' : '') +
        '<div class="form-row">' +
          '<div class="field-static"><span class="fs-label">Dibuat</span><span class="fs-value">' + SF.fmtDateTime(b.createdAt) + ' · ' + SF.esc(b.staffName) + '</span></div>' +
          '<div class="field-static"><span class="fs-label">Catatan</span><span class="fs-value small">' + SF.esc(b.note || '-') + '</span></div>' +
        '</div>' +
        '<div class="settings-row-title mb-16 mt-8">Transaksi Kamar</div>' +
        '<div class="table-wrap"><table class="table"><thead><tr><th>Kamar</th><th>Penghuni</th><th>Durasi</th><th>Check-in</th><th>Estimasi</th><th>Check-out</th><th>Tagihan</th><th>Dibayar</th><th>Sisa</th><th>Status</th><th>Aksi</th></tr></thead><tbody>' + roomRows + '</tbody></table></div>' +
        '<div class="flex between wrap mt-16"><div class="settings-row-title">Riwayat Pembayaran</div>' +
        '<button class="btn btn-primary btn-sm" onclick="openGroupPaymentModal(\'' + b.id + '\')">' + SF.icon('banknote', 14) + ' Pembayaran Gabungan</button></div>' +
        '<div class="table-wrap mt-8"><table class="table"><thead><tr><th>ID Pembayaran</th><th>Nominal</th><th>Metode</th><th>Alokasi</th><th>Waktu</th><th>Staff</th></tr></thead><tbody>' + payRows + '</tbody></table></div>' +
        (refundRows ? '<div class="settings-row-title mt-16">Riwayat Refund</div><div class="table-wrap mt-8"><table class="table"><thead><tr><th>ID</th><th>Nominal</th><th>Kamar</th><th>Alasan</th><th>Waktu</th><th>Staff</th></tr></thead><tbody>' + refundRows + '</tbody></table></div>' : '')
    });
  }

  /* ---------- Edit / ubah status / hapus reservasi ---------- */
  function cancelActiveRooms(bookingId, reason) {
    var txns = SF.bookingTxns(bookingId).filter(function (t) { return t.status === 'active'; });
    if (!txns.length) return;
    var now = Date.now();
    var staff = (SF.currentUser() || {}).name || 'Staff';
    var txnsAll = SF.getTransactions().map(function (x) {
      var t = txns.find(function (y) { return y.id === x.id; });
      if (!t) return x;
      return Object.assign({}, x, {
        status: 'cancelled', cancelledAt: now, cancelledBy: staff,
        cancelReason: reason || ('Reservasi dibatalkan')
      });
    });
    SF.setTransactions(txnsAll);
    txns.forEach(function (t) {
      var paid = Number(t.amountPaid) || 0;
      var refundable = Math.max(0, paid - SF.txnRefunded(t.id));
      if (refundable > 0) {
        SF.recordRefund({ txnId: t.id, amount: refundable, reason: reason || 'Pembatalan reservasi' });
      }
    });
    SF.setRooms(SF.getRooms().map(function (r) {
      var t = txns.find(function (y) { return y.roomId === r.id; });
      if (!t || r.status !== 'occupied') return r;
      var copy = Object.assign({}, r);
      copy.status = 'needs_cleaning';
      copy.customer = '';
      copy.checkInAt = null;
      copy.checkOutAt = now;
      copy.transactionId = null;
      copy.housekeeping = { requestedAt: now, startedAt: null, startedBy: null, finishedAt: null, checklist: [false, false, false, false, false, false] };
      return copy;
    }));
  }

  function openBookingEdit(id) {
    var b = bookings().find(function (x) { return x.id === id; });
    if (!b) return;
    SF.openModal({
      title: 'Edit Reservasi ' + b.id,
      body:
        '<div class="form-row">' +
          '<div class="field"><label class="label">Pelanggan Utama <span class="req">*</span></label>' +
          '<input class="input" id="be-name" value="' + SF.esc(b.mainCustomer) + '" /></div>' +
          '<div class="field"><label class="label">No. WhatsApp <span class="req">*</span></label>' +
          '<input class="input" id="be-phone" value="' + SF.esc(b.mainPhone) + '" /></div>' +
        '</div>' +
        '<div class="field"><label class="label">Umur Pelanggan Utama</label>' +
        '<input class="input" id="be-age" type="number" min="1" max="120" step="1" value="' + (Number(b.mainAge) || '') + '" /></div>' +
        '<div class="field"><label class="label">Catatan</label>' +
        '<input class="input" id="be-note" value="' + SF.esc(b.note || '') + '" placeholder="Catatan reservasi" /></div>',
      footer:
        '<button class="btn btn-ghost" onclick="StayFlow.closeModal()">Batal</button>' +
        '<button class="btn btn-primary" onclick="submitBookingEdit(\'' + b.id + '\')">' + SF.icon('check') + ' Simpan Perubahan</button>'
    });
  }

  function submitBookingEdit(id) {
    var b = bookings().find(function (x) { return x.id === id; });
    if (!b) return;
    var name = (document.getElementById('be-name').value || '').trim();
    var phone = (document.getElementById('be-phone').value || '').trim();
    var note = (document.getElementById('be-note').value || '').trim();
    var age = parseInt(document.getElementById('be-age').value, 10);
    if (!name) { SF.toast('Nama pelanggan utama wajib diisi', 'error'); return; }
    if (!/^[0-9+\-\s]{9,}$/.test(phone)) { SF.toast('Nomor WhatsApp tidak valid', 'error'); return; }
    if (age && (age < 1 || age > 120)) { SF.toast('Umur tidak valid (1–120 tahun)', 'error'); return; }
    SF.setBookings(SF.getBookings().map(function (x) {
      return x.id === id ? Object.assign({}, x, {
        mainCustomer: name, mainPhone: phone,
        mainAge: age || x.mainAge || null, note: note
      }) : x;
    }));
    SF.logActivity('Reservasi ' + id + ' diperbarui', 'booking', (SF.currentUser() || {}).name, { detail: name });
    SF.closeModal();
    SF.toast('Reservasi ' + id + ' diperbarui', 'success');
    SF.refresh();
  }

  function openBookingStatus(id) {
    var b = bookings().find(function (x) { return x.id === id; });
    if (!b) return;
    var activeRooms = SF.bookingTxns(id).filter(function (t) { return t.status === 'active'; }).length;
    SF.openModal({
      title: 'Ubah Status — ' + b.id,
      body:
        '<div class="field"><label class="label">Status Reservasi</label>' +
        '<select class="select" id="bs-status">' +
          '<option value="active"' + (b.status === 'active' ? ' selected' : '') + '>Aktif</option>' +
          '<option value="done"' + (b.status === 'done' ? ' selected' : '') + '>Selesai</option>' +
          '<option value="cancelled"' + (b.status === 'cancelled' ? ' selected' : '') + '>Dibatalkan</option>' +
        '</select></div>' +
        (activeRooms > 0
          ? '<div class="warning-box">' + SF.icon('info') + '<div>Masih ada <strong>' + activeRooms + ' kamar aktif</strong> pada reservasi ini. Mengubah status ke <em>Dibatalkan</em> akan membatalkan seluruh kamar aktif dan mencatat refund otomatis.</div></div>'
          : '<p class="hint">' + SF.icon('info', 12) + ' Ubah status untuk menandai progres reservasi.</p>'),
      footer:
        '<button class="btn btn-ghost" onclick="StayFlow.closeModal()">Batal</button>' +
        '<button class="btn btn-primary" onclick="submitBookingStatus(\'' + b.id + '\')">' + SF.icon('check') + ' Simpan Status</button>'
    });
  }

  function submitBookingStatus(id) {
    var b = bookings().find(function (x) { return x.id === id; });
    if (!b) return;
    var newStatus = document.getElementById('bs-status').value;
    if (newStatus === b.status) { SF.closeModal(); return; }
    var activeRooms = SF.bookingTxns(id).filter(function (t) { return t.status === 'active'; }).length;
    if (newStatus === 'done' && activeRooms > 0) {
      SF.toast('Masih ada ' + activeRooms + ' kamar aktif. Selesaikan check-out terlebih dahulu.', 'error');
      return;
    }
    if (newStatus === 'cancelled') {
      cancelActiveRooms(id, 'Pembatalan reservasi ' + id);
    }
    SF.setBookings(SF.getBookings().map(function (x) {
      return x.id === id ? Object.assign({}, x, { status: newStatus }) : x;
    }));
    SF.logActivity('Status reservasi ' + id + ' diubah menjadi ' + newStatus, 'booking', (SF.currentUser() || {}).name);
    SF.closeModal();
    SF.toast('Status reservasi ' + id + ' diubah', 'success');
    SF.refresh();
  }

  function deleteBooking(id) {
    var b = bookings().find(function (x) { return x.id === id; });
    if (!b) return;
    var txns = SF.bookingTxns(id);
    var active = txns.filter(function (t) { return t.status === 'active'; }).length;
    if (active > 0) {
      SF.toast('Tidak dapat menghapus: ' + active + ' kamar masih aktif. Check-out atau batalkan terlebih dahulu.', 'error');
      return;
    }
    SF.confirmDialog('Hapus reservasi ' + b.id + ' (' + b.mainCustomer + ')? Seluruh ' + txns.length + ' transaksi kamar pada reservasi ini juga akan dihapus.', function () {
      var ids = txns.map(function (t) { return t.id; });
      SF.setTransactions(SF.getTransactions().filter(function (t) { return ids.indexOf(t.id) === -1; }));
      SF.setRooms(SF.getRooms().map(function (r) {
        if (ids.indexOf(r.transactionId) !== -1 && r.status !== 'occupied') {
          return Object.assign({}, r, { status: 'available', customer: '', checkInAt: null, checkOutAt: null, transactionId: null });
        }
        return r;
      }));
      SF.setBookings(SF.getBookings().filter(function (x) { return x.id !== id; }));
      SF.logActivity('Reservasi ' + id + ' dihapus', 'booking', (SF.currentUser() || {}).name, { detail: b.mainCustomer });
      SF.toast('Reservasi ' + id + ' dihapus', 'success');
      SF.refresh();
    });
  }

  /* ---------- Pembayaran gabungan (alokasi ke beberapa kamar) ---------- */
  function openGroupPaymentModal(id) {
    var b = bookings().find(function (x) { return x.id === id; });
    if (!b) return;
    var txns = SF.bookingTxns(id).filter(function (t) { return t.status !== 'cancelled' && SF.txnSisa(t) > 0; });
    if (!txns.length) { SF.toast('Semua kamar sudah lunas atau dibatalkan', 'warning'); return; }
    var roomRows = txns.map(function (t) {
      var sisa = SF.txnSisa(t);
      return '<div class="pay-row">' +
        '<span class="pay-name">Kamar ' + SF.esc(t.roomNumber) + ' <span class="pay-count">(' + SF.esc(t.customerName) + ')</span></span>' +
        '<span class="pay-count">Sisa ' + SF.fmtIDR(sisa) + '</span>' +
        '<input class="input gp-alloc" data-id="' + t.id + '" data-sisa="' + sisa + '" type="number" min="0" step="1000" value="0" oninput="recalcGroupPayment()" />' +
      '</div>';
    }).join('');
    SF.openModal({
      title: 'Pembayaran Gabungan — ' + b.id,
      large: true,
      body:
        '<div class="field"><label class="label">Jumlah Diterima (Rp) <span class="req">*</span></label>' +
        '<input class="input" id="gp-amount" type="number" min="0" step="1000" placeholder="Nominal pembayaran" oninput="autoAllocateGroupPayment()" /></div>' +
        '<div class="field"><label class="label">Metode Pembayaran</label>' +
        '<select class="select" id="gp-method" onchange="StayFlow.toggleQrisBox(this)">' + SF.PAYMENT_METHODS.map(function (m) { return '<option value="' + m.id + '">' + m.label + '</option>'; }).join('') + '</select></div>' +
        SF.qrisBoxHtml() +
        '<div class="label">Alokasi per Kamar (isi otomatis, boleh disesuaikan)</div>' + roomRows +
        '<div class="field-static" style="margin-top:12px"><span class="fs-label">Sisa Belum Dialokasikan</span><span class="fs-value" id="gp-left">Rp 0</span></div>' +
        '<div class="field-static"><span class="fs-label">Kembalian</span><span class="fs-value" id="gp-change">Rp 0</span></div>' +
        '<p class="hint mt-16">' + SF.icon('info', 12) + ' Simulasi pembayaran (LocalStorage) — bukan pembayaran terverifikasi bank/payment gateway.</p>',
      footer:
        '<button class="btn btn-ghost" onclick="StayFlow.closeModal()">Batal</button>' +
        '<button class="btn btn-success" id="gp-submit" onclick="submitGroupPayment(\'' + id + '\')">' + SF.icon('check') + ' Simpan Pembayaran</button>'
    });
  }

  function autoAllocateGroupPayment() {
    var amtEl = document.getElementById('gp-amount');
    var amount = Math.max(0, parseFloat(amtEl.value) || 0);
    var left = amount;
    var allocs = document.querySelectorAll('.gp-alloc');
    allocs.forEach(function (el) {
      var sisa = Number(el.getAttribute('data-sisa')) || 0;
      var give = Math.min(left, sisa);
      el.value = give;
      left -= give;
    });
    recalcGroupPayment();
  }

  function recalcGroupPayment() {
    var amtEl = document.getElementById('gp-amount');
    var leftEl = document.getElementById('gp-left');
    var changeEl = document.getElementById('gp-change');
    if (!amtEl || !leftEl || !changeEl) return;
    var amount = Math.max(0, parseFloat(amtEl.value) || 0);
    var sum = 0;
    document.querySelectorAll('.gp-alloc').forEach(function (el) {
      sum += Math.max(0, parseFloat(el.value) || 0);
    });
    leftEl.textContent = SF.fmtIDR(Math.max(0, amount - sum));
    changeEl.textContent = SF.fmtIDR(Math.max(0, amount - sum));
  }

  var gpBusy = false;
  function submitGroupPayment(id) {
    if (gpBusy) return;
    var amtEl = document.getElementById('gp-amount');
    var amount = Math.round(Math.max(0, parseFloat(amtEl.value) || 0));
    var method = document.getElementById('gp-method').value;
    if (!amount) { SF.toast('Masukkan nominal pembayaran', 'error'); return; }
    var allocs = [];
    document.querySelectorAll('.gp-alloc').forEach(function (el) {
      var v = Math.round(Math.max(0, parseFloat(el.value) || 0));
      if (v > 0) allocs.push({ txnId: el.getAttribute('data-id'), amount: v });
    });
    gpBusy = true;
    var btn = document.querySelector('#gp-submit');
    if (btn) btn.disabled = true;
    var res = SF.recordPayment({ amount: amount, method: method, allocations: allocs, bookingId: id, note: 'Pembayaran gabungan reservasi' });
    if (!res.ok) { gpBusy = false; if (btn) btn.disabled = false; SF.toast(res.message, 'error'); return; }
    SF.recordCashIncome(amount, method, 'Pembayaran gabungan ' + id);
    SF.logActivity('Pembayaran gabungan ' + SF.fmtIDR(amount) + ' (' + SF.methodLabel(method) + ') untuk reservasi ' + id, 'payment', (SF.currentUser() || {}).name, { detail: res.payment.id + ' · ' + allocs.length + ' kamar' });
    gpBusy = false;
    SF.closeModal();
    SF.toast('Pembayaran ' + res.payment.id + ' dialokasikan ke ' + allocs.length + ' kamar', 'success');
    SF.refresh();
  }

  /* ---------- Aksi per kamar ---------- */
  function bkCheckout(roomId) {
    SF.closeModal();
    window.roomCheckOut(roomId); // memakai alur check-out standar (per kamar)
  }

  function bkPayRoom(txnId) {
    SF.closeModal();
    window.openPaymentModal(txnId); // pembayaran satu kamar (transaksi staff)
  }

  function bkCancelRoom(txnId) {
    var t = SF.getTransactions().find(function (x) { return x.id === txnId; });
    if (!t || t.status !== 'active') { SF.toast('Transaksi kamar tidak aktif', 'warning'); return; }
    var refunded = SF.txnRefunded(t.id);
    var paid = (Number(t.amountPaid) || 0);
    SF.openModal({
      title: 'Batalkan Kamar ' + t.roomNumber + ' — ' + t.customerName,
      body:
        '<p class="small" style="margin-bottom:12px">Pembatalan <strong>hanya untuk kamar ini</strong> — kamar lain dalam reservasi tetap aktif.</p>' +
        (paid > 0 ? '<div class="warning-box mb-16">' + SF.icon('alert') + '<div>Kamar ini sudah membayar ' + SF.fmtIDR(paid) + ' (refund tercatat ' + SF.fmtIDR(refunded) + '). Pembatalan akan mencatat refund otomatis.</div></div>' : '') +
        '<div class="field"><label class="label">Alasan Pembatalan <span class="req">*</span></label>' +
        '<textarea class="textarea" id="bk-cancel-reason" rows="2" placeholder="Contoh: tamu membatalkan, perubahan jumlah peserta..."></textarea></div>',
      footer:
        '<button class="btn btn-ghost" onclick="StayFlow.closeModal()">Kembali</button>' +
        '<button class="btn btn-danger" onclick="confirmCancelRoom(\'' + txnId + '\')">' + SF.icon('x') + ' Batalkan Kamar Ini</button>'
    });
  }

  function confirmCancelRoom(txnId) {
    var t = SF.getTransactions().find(function (x) { return x.id === txnId; });
    if (!t) return;
    var reason = (document.getElementById('bk-cancel-reason').value || '').trim();
    if (!reason) { SF.toast('Alasan pembatalan wajib diisi', 'error'); return; }
    var paid = Number(t.amountPaid) || 0;
    var refunded = SF.txnRefunded(t.id);
    var refundable = Math.max(0, paid - refunded);

    SF.setTransactions(SF.getTransactions().map(function (x) {
      if (x.id !== txnId) return x;
      return Object.assign({}, x, {
        status: 'cancelled', cancelledAt: Date.now(),
        cancelledBy: (SF.currentUser() || {}).name || 'Staff',
        cancelReason: reason
      });
    }));
    if (refundable > 0) {
      SF.recordRefund({ txnId: txnId, amount: refundable, reason: 'Pembatalan kamar: ' + reason });
    }
    // Lepaskan kamar (tidak memengaruhi kamar lain dalam reservasi)
    var rooms = SF.getRooms();
    rooms = rooms.map(function (r) {
      if (r.id !== t.roomId) return r;
      var copy = Object.assign({}, r);
      if (copy.status === 'occupied') {
        copy.status = 'needs_cleaning';
        copy.customer = '';
        copy.checkInAt = null;
        copy.checkOutAt = Date.now();
        copy.transactionId = null;
        copy.housekeeping = { requestedAt: Date.now(), startedAt: null, startedBy: null, finishedAt: null, checklist: [false, false, false, false, false, false] };
      }
      return copy;
    });
    SF.setRooms(rooms);
    SF.refreshBookingStatus(t.bookingId);
    SF.logActivity('Membatalkan kamar ' + t.roomNumber + ' pada reservasi ' + (t.bookingId || '-') + (refundable > 0 ? ' — refund ' + SF.fmtIDR(refundable) : ''), 'booking', (SF.currentUser() || {}).name, { room: t.roomNumber, detail: reason });
    SF.closeModal();
    SF.toast('Kamar ' + t.roomNumber + ' dibatalkan. Reservasi lain tetap berjalan.', 'success');
    SF.refresh();
  }

  /* ---------- Render ---------- */
  function render() {
    var owner = SF.isAdmin();
    return '' +
    '<div class="flex between wrap mb-16">' +
      '<div><h2 style="font-size:17px;font-weight:800">Reservasi Grup</h2><div class="muted small">Pemesanan beberapa kamar dalam satu reservasi</div></div>' +
      '<button class="btn btn-primary" onclick="openGroupCheckIn()">' + SF.icon('plus') + ' Reservasi Baru</button>' +
    '</div>' +
    (owner ? ownerStats() + '<div class="section-gap"></div>' : '') +
    '<div class="card">' +
      '<div class="card-head"><div><div class="card-title">Riwayat Reservasi</div><div class="card-sub">Klik Detail untuk melihat seluruh transaksi kamar</div></div>' +
        '<div class="flex wrap" style="gap:10px">' +
          '<input class="input" id="bk-q" placeholder="Cari Booking ID / nama / WA..." value="' + SF.esc(bk.q) + '" />' +
          '<select class="select" id="bk-status">' +
            '<option value="">Semua Status</option>' +
            '<option value="active"' + (bk.status === 'active' ? ' selected' : '') + '>Aktif</option>' +
            '<option value="done"' + (bk.status === 'done' ? ' selected' : '') + '>Selesai</option>' +
            '<option value="cancelled"' + (bk.status === 'cancelled' ? ' selected' : '') + '>Dibatalkan</option>' +
          '</select>' +
        '</div>' +
      '</div>' +
      '<div class="card-body no-pad">' +
        '<div class="table-wrap"><table class="table"><thead><tr>' +
          '<th>Booking ID</th><th>Pelanggan Utama</th><th>Kamar</th><th>Tagihan</th><th>Diterima</th><th>Sisa</th><th>Status</th><th>Aksi</th>' +
        '</tr></thead><tbody id="bk-tbody"></tbody></table></div>' +
      '</div>' +
    '</div>';
  }

  function afterRender() {
    var q = document.getElementById('bk-q');
    if (q) q.addEventListener('input', function () { bk.q = q.value; renderTable(); });
    var s = document.getElementById('bk-status');
    if (s) s.addEventListener('change', function () { bk.status = s.value; renderTable(); });
    renderTable();
  }

  SF.registerView('bookings', {
    title: 'Reservasi',
    subtitle: 'Reservasi grup multi kamar',
    eyebrow: 'Reservasi',
    render: render,
    afterRender: afterRender
  });

  window.openBookingDetail = openBookingDetail;
  window.openGroupPaymentModal = openGroupPaymentModal;
  window.autoAllocateGroupPayment = autoAllocateGroupPayment;
  window.recalcGroupPayment = recalcGroupPayment;
  window.submitGroupPayment = submitGroupPayment;
  window.bkCheckout = bkCheckout;
  window.bkPayRoom = bkPayRoom;
  window.bkCancelRoom = bkCancelRoom;
  window.confirmCancelRoom = confirmCancelRoom;
  window.openBookingEdit = openBookingEdit;
  window.submitBookingEdit = submitBookingEdit;
  window.openBookingStatus = openBookingStatus;
  window.submitBookingStatus = submitBookingStatus;
  window.deleteBooking = deleteBooking;
  window.renderReservationsTab = render;
  window.afterRenderReservationsTab = afterRender;
})();
