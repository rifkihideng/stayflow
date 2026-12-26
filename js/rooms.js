/* =========================================================
   StayFlow — Manajemen Kamar
   Card kamar, check-in/out, maintenance, riwayat
   ========================================================= */
(function () {
  'use strict';

  var SF = window.StayFlow;
  var ROOM_TYPES = ['Standard', 'Deluxe', 'Suite', 'Family', 'Executive', 'Budget'];
  var roomFilter = 'all';

  function statusBadge(status) {
    var s = window.ROOM_STATUS[status] || window.ROOM_STATUS.available;
    return '<span class="badge ' + s.cls + '"><span class="dot"></span>' + s.label + '</span>';
  }

  function updateRoom(id, mutator) {
    var rooms = SF.getRooms();
    rooms = rooms.map(function (r) {
      if (r.id !== id) return r;
      var copy = Object.assign({}, r);
      copy.history = (r.history || []).slice();
      mutator(copy);
      return copy;
    });
    SF.setRooms(rooms);
  }

  /* ---------- Transaksi & tarif ---------- */
  function roomRate(room) { return SF.getRoomRate(room); }

  function activeTxnFor(room) {
    if (room.transactionId) {
      var t = SF.getTransactions().find(function (x) { return x.id === room.transactionId && x.status === 'active'; });
      if (t) return t;
    }
    // Fallback: bangun transaksi untuk kamar terisi yang belum punya catatan
    if (room.status === 'occupied' && room.checkInAt) {
      var rate = roomRate(room) || 0;
      var dur = Math.max(1, Math.ceil((Date.now() - room.checkInAt) / 3600000));
      var txn = {
        id: SF.genTxnId(), roomId: room.id, roomNumber: room.number,
        customerName: room.customer || '-', customerPhone: '-',
        staffName: 'Admin StayFlow',
        createdAt: room.checkInAt, checkInAt: room.checkInAt,
        estimatedCheckOutAt: room.checkInAt + dur * 3600000,
        checkOutAt: null, durationHours: dur, actualHours: null,
        pricePerHour: rate, extraFees: 0, discount: 0,
        totalBilled: Math.round(dur * rate), amountPaid: 0,
        paymentMethod: 'tunai', paymentStatus: 'belum_dibayar',
        status: 'active', paidAtCheckIn: false, paidLog: []
      };
      var txns = SF.getTransactions();
      txns.push(txn);
      SF.setTransactions(txns);
      updateRoom(room.id, function (r) { r.transactionId = txn.id; });
      return txn;
    }
    return null;
  }

  /* ---------- Aksi kamar ---------- */
  function roomCheckIn(id) {
    var room = SF.getRooms().find(function (r) { return r.id === id; });
    if (!room) return;
    if (room.status !== 'available') { SF.toast('Kamar ini tidak dapat di-check-in', 'warning'); return; }
    var rate = roomRate(room);
    if (!rate) { SF.toast('Tarif kamar belum diatur oleh Admin. Atur tarif di Pengaturan.', 'error'); return; }

    var methods = SF.PAYMENT_METHODS.map(function (m) {
      return '<option value="' + m.id + '">' + m.label + '</option>';
    }).join('');

    SF.openModal({
      title: 'Check-in — Kamar ' + room.number,
      large: true,
      body:
        '<div class="field-static"><span class="fs-label">Kamar</span><span class="fs-value">Kamar ' + SF.esc(room.number) + ' · ' + SF.esc(room.type) + '</span></div>' +
        '<div class="form-row">' +
          '<div class="field"><label class="label">Nama Pelanggan <span class="req">*</span></label>' +
          '<input class="input" id="ci-name" placeholder="Contoh: Budi Santoso" autocomplete="off" /></div>' +
          '<div class="field"><label class="label">No. WhatsApp <span class="req">*</span></label>' +
          '<input class="input" id="ci-phone" placeholder="Contoh: 0812-3456-7890" autocomplete="off" /></div>' +
        '</div>' +
        '<div class="field-static"><span class="fs-label">Waktu Check-in (otomatis)</span><span class="fs-value" id="ci-time"></span></div>' +
        '<div class="form-row">' +
          '<div class="field"><label class="label">Durasi Sewa (jam)</label>' +
          '<input class="input" id="ci-duration" type="number" min="1" max="720" step="0.5" value="1" /></div>' +
          '<div class="field"><label class="label">Harga per Jam (tarif admin)</label>' +
          '<input class="input" id="ci-rate" type="text" value="' + SF.fmtIDR(rate) + '" readonly /></div>' +
        '</div>' +
        '<div class="field-static"><span class="fs-label">Estimasi Check-out (otomatis)</span><span class="fs-value" id="ci-est"></span></div>' +
        '<div class="field"><label class="label">Diskon (Rp, opsional)</label>' +
        '<input class="input" id="ci-discount" type="number" min="0" step="1000" value="0" /></div>' +
        '<div class="field"><label class="label">Informasi Tambahan (opsional)</label>' +
        '<textarea class="textarea" id="ci-note" rows="2" placeholder="Catatan pelayanan, permintaan khusus, dll."></textarea></div>' +
        '<div class="field-static"><span class="fs-label">Total Harga Sewa</span><span class="fs-value" id="ci-total" style="color:var(--primary)"></span></div>' +
        '<div class="form-row">' +
          '<div class="field"><label class="label">Metode Pembayaran</label>' +
          '<select class="select" id="ci-method">' + methods + '</select></div>' +
          '<div class="field"><label class="label">Status Pembayaran</label>' +
          '<select class="select" id="ci-status">' +
            '<option value="belum_dibayar">Belum Dibayar (saat check-out)</option>' +
            '<option value="lunas">Lunas (dibayar di awal)</option>' +
          '</select></div>' +
        '</div>' +
        '<p class="hint">' + SF.icon('info', 12) + ' Estimasi check-out dan total biaya dihitung otomatis dari durasi × tarif.</p>',
      footer:
        '<button class="btn btn-ghost" onclick="StayFlow.closeModal()">Batal</button>' +
        '<button class="btn btn-primary" onclick="submitCheckIn(\'' + id + '\')">' + SF.icon('login') + ' Check-in</button>'
    });
    setTimeout(function () {
      var el = document.getElementById('ci-name');
      if (el) el.focus();
      ['ci-duration', 'ci-discount'].forEach(function (fid) {
        var f = document.getElementById(fid);
        if (f) f.addEventListener('input', function () { recalcCheckIn(id); });
      });
      recalcCheckIn(id);
    }, 50);
  }

  function recalcCheckIn(id) {
    var room = SF.getRooms().find(function (r) { return r.id === id; });
    if (!room) return;
    var rate = roomRate(room) || 0;
    var durEl = document.getElementById('ci-duration');
    var discEl = document.getElementById('ci-discount');
    var timeEl = document.getElementById('ci-time');
    var estEl = document.getElementById('ci-est');
    var totalEl = document.getElementById('ci-total');
    if (!durEl || !totalEl) return;
    var now = Date.now();
    var dur = parseFloat(durEl.value) || 0;
    var discount = Math.max(0, parseFloat(discEl.value) || 0);
    if (timeEl) timeEl.textContent = SF.fmtDateTime(now);
    if (estEl) estEl.textContent = dur > 0 ? SF.fmtDateTime(now + dur * 3600000) : '-';
    var subtotal = Math.round(dur * rate);
    var total = Math.max(0, subtotal - Math.min(discount, subtotal));
    totalEl.textContent = SF.fmtIDR(total);
  }

  var checkinBusy = false;
  function submitCheckIn(id) {
    if (checkinBusy) return;
    var room = SF.getRooms().find(function (r) { return r.id === id; });
    if (!room) return;
    var name = (document.getElementById('ci-name').value || '').trim();
    var phone = (document.getElementById('ci-phone').value || '').trim();
    var dur = parseFloat(document.getElementById('ci-duration').value);
    var discount = Math.max(0, parseFloat(document.getElementById('ci-discount').value) || 0);
    var note = (document.getElementById('ci-note').value || '').trim();
    var method = document.getElementById('ci-method').value;
    var paidNow = document.getElementById('ci-status').value === 'lunas';
    var rate = roomRate(room);

    if (!name) { SF.toast('Nama pelanggan wajib diisi', 'error'); return; }
    if (!/^[0-9+\-\s]{9,}$/.test(phone)) { SF.toast('Nomor WhatsApp tidak valid (min. 9 digit)', 'error'); return; }
    if (!dur || dur <= 0) { SF.toast('Durasi sewa wajib diisi', 'error'); return; }
    if (!rate) { SF.toast('Tarif kamar belum diatur oleh Admin', 'error'); return; }

    var subtotal = Math.round(dur * rate);
    if (discount > subtotal) { SF.toast('Diskon tidak boleh melebihi total', 'error'); return; }
    var total = Math.max(0, subtotal - discount);

    // Validasi anti ganda: kamar tersedia & tidak ada transaksi aktif
    var dup = SF.getTransactions().some(function (t) {
      return t.roomId === room.id && t.status === 'active';
    });
    if (dup) { checkinBusy = false; SF.toast('Transaksi aktif untuk kamar ini sudah ada', 'error'); return; }

    checkinBusy = true;

    var now = Date.now();
    var txn = {
      id: SF.genTxnId(), roomId: room.id, roomNumber: room.number,
      customerName: name, customerPhone: phone,
      staffName: (SF.currentUser() || {}).name || 'Staff',
      createdAt: now, checkInAt: now,
      estimatedCheckOutAt: now + dur * 3600000,
      checkOutAt: null, durationHours: dur, actualHours: null,
      pricePerHour: rate, extraFees: 0, discount: discount,
      totalBilled: total,
      amountPaid: 0,
      paymentMethod: method,
      paymentStatus: 'belum_dibayar',
      status: 'active', paidAtCheckIn: paidNow,
      bookingId: null,
      note: note,
      paidLog: []
    };
    var txns = SF.getTransactions();
    txns.push(txn);
    SF.setTransactions(txns);

    updateRoom(id, function (r) {
      r.status = 'occupied';
      r.customer = name;
      r.checkInAt = now;
      r.checkOutAt = null;
      r.transactionId = txn.id;
    });
    if (paidNow) {
      var payRes = SF.recordPayment({
        amount: total, method: method,
        allocations: [{ txnId: txn.id, amount: total }],
        bookingId: null, note: 'Pembayaran check-in'
      });
      if (!payRes.ok) { checkinBusy = false; SF.toast(payRes.message, 'error'); SF.refresh(); return; }
      SF.recordCashIncome(total, method, 'Check-in ' + name + ' — Kamar ' + room.number);
    }
    SF.logActivity('Check-in kamar ' + room.number + ' — ' + name + ' (' + SF.fmtIDR(total) + ')', 'checkin', txn.staffName, { room: room.number, detail: 'Durasi ' + dur + ' jam · ' + SF.methodLabel(method) + ' · ' + (paidNow ? 'Lunas' : 'Belum dibayar') });
    checkinBusy = false;
    SF.closeModal();
    SF.toast('Check-in berhasil. Transaksi ' + txn.id + ' tercatat.', 'success');
    SF.refresh();
    SF.updateBadges();
  }

  function roomNumber(id) {
    var room = SF.getRooms().find(function (r) { return r.id === id; });
    return room ? room.number : '';
  }

  /* ---------- Reservasi Grup (multi kamar) ---------- */
  function openGroupCheckIn() {
    var available = SF.getRooms().filter(function (r) { return r.status === 'available'; });
    if (!available.length) { SF.toast('Tidak ada kamar tersedia saat ini', 'warning'); return; }
    var roomsHtml = available.map(function (r) {
      var rate = SF.getRoomRate(r);
      return '<div class="gr-room" data-id="' + r.id + '" data-rate="' + rate + '">' +
        '<label class="hk-item" style="margin-bottom:0"><input type="checkbox" class="gr-check" data-id="' + r.id + '" />' +
        '<span><strong>Kamar ' + SF.esc(r.number) + '</strong> · ' + SF.esc(r.type) + ' · ' + SF.fmtIDR(rate) + '/jam</span></label>' +
        '<div class="gr-detail" hidden>' +
          '<div class="form-row" style="margin-top:10px">' +
            '<div class="field"><label class="label">Penghuni</label><input class="input gr-occupant" placeholder="Nama penghuni" /></div>' +
            '<div class="field"><label class="label">Durasi (jam)</label><input class="input gr-duration" type="number" min="1" max="720" step="0.5" value="1" /></div>' +
          '</div>' +
          '<div class="small muted" style="margin-top:2px">Estimasi check-out: <span class="gr-est">-</span> · Subtotal: <strong class="gr-sub">Rp 0</strong></div>' +
        '</div>' +
      '</div>';
    }).join('');
    SF.openModal({
      title: 'Reservasi Grup — Multi Kamar',
      large: true,
      body:
        '<div class="form-row">' +
          '<div class="field"><label class="label">Pelanggan Utama <span class="req">*</span></label>' +
          '<input class="input" id="gci-name" placeholder="Contoh: Andi" /></div>' +
          '<div class="field"><label class="label">No. WhatsApp <span class="req">*</span></label>' +
          '<input class="input" id="gci-phone" placeholder="Contoh: 081234567890" /></div>' +
        '</div>' +
        '<div class="field"><label class="label">Catatan (opsional)</label>' +
        '<input class="input" id="gci-note" placeholder="Catatan reservasi grup" /></div>' +
        '<div class="label" style="margin-top:6px">Pilih Kamar (hanya kamar tersedia)</div>' +
        '<div style="max-height:260px;overflow-y:auto;border:1px solid var(--border);border-radius:var(--radius-sm);padding:10px">' + roomsHtml + '</div>' +
        '<div class="field-static" style="margin-top:14px"><span class="fs-label">Total Seluruh Kamar</span><span class="fs-value" id="gci-total" style="color:var(--primary)">Rp 0</span></div>' +
        '<div class="form-row">' +
          '<div class="field"><label class="label">Metode Pembayaran</label>' +
          '<select class="select" id="gci-method">' + SF.PAYMENT_METHODS.map(function (m) { return '<option value="' + m.id + '">' + m.label + '</option>'; }).join('') + '</select></div>' +
          '<div class="field"><label class="label">Status Pembayaran</label>' +
          '<select class="select" id="gci-status">' +
            '<option value="belum_dibayar">Belum Dibayar</option>' +
            '<option value="lunas">Lunas — bayar semua sekaligus</option>' +
          '</select></div>' +
        '</div>' +
        '<p class="hint">' + SF.icon('info', 12) + ' Setiap kamar punya durasi, harga, dan estimasi check-out sendiri. Pembayaran lunas di awal dicatat sebagai satu pembayaran yang dialokasikan ke semua kamar.</p>',
      footer:
        '<button class="btn btn-ghost" onclick="StayFlow.closeModal()">Batal</button>' +
        '<button class="btn btn-primary" onclick="submitGroupCheckIn()">' + SF.icon('login') + ' Buat Reservasi & Check-in</button>'
    });
    bindGroupEvents();
  }

  function bindGroupEvents() {
    document.querySelectorAll('.gr-check').forEach(function (cb) {
      cb.addEventListener('change', function () {
        var wrap = cb.closest('.gr-room');
        var detail = wrap.querySelector('.gr-detail');
        detail.hidden = !cb.checked;
        if (cb.checked) {
          var occupant = wrap.querySelector('.gr-occupant');
          if (occupant && !occupant.value) {
            occupant.value = (document.getElementById('gci-name').value || '').trim();
          }
        }
        recalcGroup();
      });
    });
    document.querySelectorAll('.gr-duration, .gr-occupant').forEach(function (el) {
      el.addEventListener('input', recalcGroup);
    });
    var nameEl = document.getElementById('gci-name');
    if (nameEl) nameEl.addEventListener('input', function () {
      document.querySelectorAll('.gr-room').forEach(function (wrap) {
        var cb = wrap.querySelector('.gr-check');
        var occ = wrap.querySelector('.gr-occupant');
        if (cb.checked && occ) {
          var parts = (occ.value || '').split(' ');
          // hanya isi otomatis bila masih kosong atau sama dengan nama utama sebelumnya
          if (!occ.value || occ.value === occ.getAttribute('data-prev')) occ.value = nameEl.value;
          occ.setAttribute('data-prev', nameEl.value);
        }
      });
    });
  }

  function recalcGroup() {
    var grand = 0;
    var count = 0;
    document.querySelectorAll('.gr-room').forEach(function (wrap) {
      var cb = wrap.querySelector('.gr-check');
      if (!cb || !cb.checked) return;
      count++;
      var rate = Number(wrap.getAttribute('data-rate')) || 0;
      var dur = parseFloat(wrap.querySelector('.gr-duration').value) || 0;
      var sub = Math.round(dur * rate);
      wrap.querySelector('.gr-sub').textContent = SF.fmtIDR(sub);
      var est = wrap.querySelector('.gr-est');
      if (est) est.textContent = dur > 0 ? SF.fmtDateTime(Date.now() + dur * 3600000) : '-';
      grand += sub;
    });
    var totalEl = document.getElementById('gci-total');
    if (totalEl) totalEl.textContent = SF.fmtIDR(grand) + (count ? ' (' + count + ' kamar)' : '');
  }

  var groupCheckinBusy = false;
  function submitGroupCheckIn() {
    if (groupCheckinBusy) return;
    var name = (document.getElementById('gci-name').value || '').trim();
    var phone = (document.getElementById('gci-phone').value || '').trim();
    var note = (document.getElementById('gci-note').value || '').trim();
    var method = document.getElementById('gci-method').value;
    var paidNow = document.getElementById('gci-status').value === 'lunas';
    if (!name) { SF.toast('Nama pelanggan utama wajib diisi', 'error'); return; }
    if (!/^[0-9+\-\s]{9,}$/.test(phone)) { SF.toast('Nomor WhatsApp tidak valid', 'error'); return; }

    var picks = [];
    document.querySelectorAll('.gr-room').forEach(function (wrap) {
      var cb = wrap.querySelector('.gr-check');
      if (!cb || !cb.checked) return;
      var roomId = wrap.getAttribute('data-id');
      var rate = Number(wrap.getAttribute('data-rate')) || 0;
      var occupant = (wrap.querySelector('.gr-occupant').value || '').trim() || name;
      var dur = parseFloat(wrap.querySelector('.gr-duration').value);
      if (!dur || dur <= 0) { SF.toast('Durasi salah satu kamar tidak valid', 'error'); return; }
      picks.push({ roomId: roomId, rate: rate, occupant: occupant, dur: dur });
    });
    if (!picks.length) { SF.toast('Pilih minimal satu kamar', 'error'); return; }
    groupCheckinBusy = true;

    var now = Date.now();
    var bookingId = SF.genBookingId();
    var newTxns = [];
    var allocs = [];
    var grand = 0;
    var txnIds = SF.genTxnIds(picks.length);

    picks.forEach(function (p, idx) {
      var room = SF.getRooms().find(function (r) { return r.id === p.roomId; });
      if (!room || room.status !== 'available') { SF.toast('Kamar tidak lagi tersedia, silakan ulangi', 'error'); return; }
      var subtotal = Math.round(p.dur * p.rate);
      grand += subtotal;
      var txn = {
        id: txnIds[idx], roomId: room.id, roomNumber: room.number,
        customerName: p.occupant, customerPhone: phone,
        staffName: (SF.currentUser() || {}).name || 'Staff',
        createdAt: now, checkInAt: now,
        estimatedCheckOutAt: now + p.dur * 3600000,
        checkOutAt: null, durationHours: p.dur, actualHours: null,
        pricePerHour: p.rate, extraFees: 0, discount: 0,
        totalBilled: subtotal, amountPaid: 0,
        paymentMethod: method, paymentStatus: 'belum_dibayar',
        status: 'active', paidAtCheckIn: paidNow,
        bookingId: bookingId, note: note, paidLog: []
      };
      newTxns.push(txn);
      if (paidNow) allocs.push({ txnId: txn.id, amount: subtotal });
    });

    if (picks.length && !newTxns.length) return; // semua gagal

    SF.setTransactions(SF.getTransactions().concat(newTxns));
    newTxns.forEach(function (t) {
      updateRoom(t.roomId, function (r) {
        r.status = 'occupied';
        r.customer = t.customerName;
        r.checkInAt = now;
        r.checkOutAt = null;
        r.transactionId = t.id;
      });
    });
    SF.setBookings(SF.getBookings().concat([{
      id: bookingId, mainCustomer: name, mainPhone: phone,
      createdAt: now, status: 'active',
      staffName: (SF.currentUser() || {}).name || 'Staff',
      note: note, roomIds: newTxns.map(function (t) { return t.roomId; })
    }]));

    if (paidNow && allocs.length) {
      var payRes = SF.recordPayment({
        amount: grand, method: method,
        allocations: allocs, bookingId: bookingId,
        note: 'Pembayaran reservasi grup sekaligus'
      });
      if (!payRes.ok) { groupCheckinBusy = false; SF.toast(payRes.message, 'error'); SF.refresh(); return; }
      SF.recordCashIncome(grand, method, 'Reservasi grup ' + bookingId);
    }
    SF.logActivity('Reservasi grup ' + bookingId + ' — ' + name + ' (' + newTxns.length + ' kamar, ' + SF.fmtIDR(grand) + ')', 'booking', (SF.currentUser() || {}).name, { detail: paidNow ? 'Lunas sekaligus' : 'Belum dibayar' });
    groupCheckinBusy = false;
    SF.closeModal();
    SF.toast('Reservasi ' + bookingId + ' dibuat dengan ' + newTxns.length + ' kamar.', 'success');
    SF.refresh();
    SF.updateBadges();
  }

  function roomCheckOut(id) {
    var room = SF.getRooms().find(function (r) { return r.id === id; });
    if (!room || room.status !== 'occupied') { SF.toast('Kamar ini tidak sedang terisi', 'warning'); return; }
    var txn = activeTxnFor(room);
    if (!txn) { SF.toast('Transaksi untuk kamar ini tidak ditemukan', 'error'); return; }

    var now = Date.now();
    var rate = txn.pricePerHour || 0;
    var lateMs = now - txn.estimatedCheckOutAt;
    var otHours = lateMs > 0 ? Math.ceil(lateMs / 3600000) : 0;
    var otFee = Math.round(otHours * rate);
    var base = Math.max(0, Math.round((txn.durationHours || 0) * rate) - (txn.discount || 0));
    var final = base + otFee;
    var due = final - (txn.amountPaid || 0);

    var methods = SF.PAYMENT_METHODS.map(function (m) {
      return '<option value="' + m.id + '"' + (m.id === txn.paymentMethod ? ' selected' : '') + '>' + m.label + '</option>';
    }).join('');

    var paymentSection = '';
    if (due > 0) {
      paymentSection =
        '<div class="form-row">' +
          '<div class="field"><label class="label">Metode Pembayaran</label><select class="select" id="co-method">' + methods + '</select></div>' +
          '<div class="field"><label class="label">Uang Diterima (Rp)</label>' +
          '<input class="input" id="co-received" type="number" min="0" step="1000" value="' + due + '" oninput="recalcCheckOut()" /></div>' +
        '</div>' +
        '<div class="field-static"><span class="fs-label">Kembalian</span><span class="fs-value" id="co-change">' + SF.fmtIDR(0) + '</span></div>';
    } else if (due < 0) {
      paymentSection =
        '<div class="field-static"><span class="fs-label">Lebih Bayar — Kembalian untuk pelanggan</span><span class="fs-value" id="co-change">' + SF.fmtIDR(-due) + '</span></div>' +
        '<p class="hint">' + SF.icon('info', 12) + ' Kembalian dicatat otomatis sebagai pengembalian dana.</p>';
    } else {
      paymentSection =
        '<div class="field"><label class="label">Metode Pembayaran</label><select class="select" id="co-method">' + methods + '</select></div>' +
        '<div class="field-static"><span class="fs-label">Status</span><span class="fs-value" style="color:var(--green)">Sudah lunas — tidak ada tagihan tambahan</span></div>';
    }

    SF.openModal({
      title: 'Check-out — Kamar ' + room.number,
      large: true,
      body:
        '<div class="field-static"><span class="fs-label">Pelanggan</span><span class="fs-value">' + SF.esc(txn.customerName) + ' (' + SF.esc(txn.customerPhone) + ')</span></div>' +
        '<div class="form-row">' +
          '<div class="field-static"><span class="fs-label">Check-in</span><span class="fs-value" id="co-checkin">' + SF.fmtDateTime(txn.checkInAt) + '</span></div>' +
          '<div class="field-static"><span class="fs-label">Check-out Aktual</span><span class="fs-value">' + SF.fmtDateTime(now) + '</span></div>' +
        '</div>' +
        '<div class="form-row">' +
          '<div class="field-static"><span class="fs-label">Estimasi Check-out</span><span class="fs-value">' + SF.fmtDateTime(txn.estimatedCheckOutAt) + '</span></div>' +
          '<div class="field-static"><span class="fs-label">Durasi Sewa</span><span class="fs-value">' + txn.durationHours + ' jam × ' + SF.fmtIDR(rate) + '</span></div>' +
        '</div>' +
        '<div class="field-static">' +
          '<span class="fs-label">Overtime</span>' +
          '<span class="fs-value">' + (otHours > 0 ? otHours + ' jam — ' + SF.fmtIDR(otFee) : 'Tidak ada (tepat waktu)') + '</span>' +
        '</div>' +
        '<div class="field-static"><span class="fs-label">Total Tagihan Akhir</span><span class="fs-value" id="co-total" style="color:var(--primary)">' + SF.fmtIDR(final) + '</span></div>' +
        '<div class="field-static"><span class="fs-label">Sudah Dibayar</span><span class="fs-value">' + SF.fmtIDR(txn.amountPaid || 0) + '</span></div>' +
        (due > 0 ? '<div class="field-static"><span class="fs-label">Sisa Tagihan</span><span class="fs-value" style="color:var(--red)">' + SF.fmtIDR(due) + '</span></div>' : '') +
        paymentSection,
      footer:
        '<button class="btn btn-ghost" onclick="StayFlow.closeModal()">Batal</button>' +
        '<button class="btn btn-success" onclick="confirmCheckOut(\'' + id + '\')">' + SF.icon('logout') + ' Konfirmasi Check-out</button>'
    });
  }

  function recalcCheckOut() {
    var totalEl = document.getElementById('co-total');
    var receivedEl = document.getElementById('co-received');
    var changeEl = document.getElementById('co-change');
    if (!totalEl || !receivedEl || !changeEl) return;
    var total = parseFloat(totalEl.textContent.replace(/[^0-9]/g, '')) || 0;
    var received = Math.max(0, parseFloat(receivedEl.value) || 0);
    changeEl.textContent = SF.fmtIDR(Math.max(0, received - total));
  }

  var checkoutBusy = false;
  function confirmCheckOut(id) {
    if (checkoutBusy) return;
    var room = SF.getRooms().find(function (r) { return r.id === id; });
    if (!room || room.status !== 'occupied') return;
    var txn = activeTxnFor(room);
    if (!txn || txn.status !== 'active') { SF.toast('Transaksi sudah selesai atau tidak ditemukan', 'error'); return; }
    checkoutBusy = true;
    var btn = document.querySelector('.modal-foot .btn-success');
    if (btn) btn.disabled = true;

    var now = Date.now();
    var rate = txn.pricePerHour || 0;
    var lateMs = now - txn.estimatedCheckOutAt;
    var otHours = lateMs > 0 ? Math.ceil(lateMs / 3600000) : 0;
    var otFee = Math.round(otHours * rate);
    var base = Math.max(0, Math.round((txn.durationHours || 0) * rate) - (txn.discount || 0));
    var final = base + otFee;
    var due = final - (txn.amountPaid || 0);

    var received = 0;
    var receivedEl = document.getElementById('co-received');
    if (due > 0 && receivedEl) received = Math.max(0, parseFloat(receivedEl.value) || 0);
    if (due < 0) received = 0; // kembalian dikembalikan, kas disesuaikan

    var method = document.getElementById('co-method') ? document.getElementById('co-method').value : txn.paymentMethod;

    // Perbarui transaksi yang sama — tidak membuat transaksi baru
    SF.setTransactions(SF.getTransactions().map(function (t) {
      if (t.id !== txn.id) return t;
      return Object.assign({}, t, {
        checkOutAt: now,
        actualHours: Math.round(((now - txn.checkInAt) / 3600000) * 100) / 100,
        extraFees: otFee,
        totalBilled: final,
        paymentMethod: method,
        status: 'completed'
      });
    }));

    // Pembayaran lewat buku besar (satu ID pembayaran unik, alokasi ke transaksi kamar ini)
    if (due > 0 && received > 0) {
      var alloc = Math.min(received, due);
      var payRes = SF.recordPayment({
        amount: received, method: method,
        allocations: [{ txnId: txn.id, amount: alloc }],
        bookingId: txn.bookingId || null,
        note: 'Pelunasan check-out'
      });
        if (!payRes.ok) { checkoutBusy = false; if (btn) btn.disabled = false; SF.toast(payRes.message, 'error'); return; }
      SF.recordCashIncome(received, method, 'Check-out ' + txn.customerName + ' — Kamar ' + room.number);
      if (received > due) SF.toast('Kembalian ' + SF.fmtIDR(received - due), 'primary');
    } else if (due < 0) {
      SF.recordRefund({ txnId: txn.id, amount: -due, reason: 'Kembalian check-out (lebih bayar)' });
    }

    var checkInAt = room.checkInAt;
    var customer = room.customer;
    var staffName = (SF.currentUser() || {}).name;
    updateRoom(id, function (r) {
      r.status = 'needs_cleaning'; // otomatis masuk antrean housekeeping
      r.customer = '';
      r.checkInAt = null;
      r.checkOutAt = now;
      r.transactionId = null;
      r.housekeeping = { requestedAt: now, startedAt: null, startedBy: null, finishedAt: null, checklist: [false, false, false, false, false, false] };
      r.history.push({ customer: customer, checkInAt: checkInAt, checkOutAt: now, transactionId: txn.id });
    });

    var updated = SF.getTransactions().find(function (t) { return t.id === txn.id; });
    var lunas = updated ? updated.paymentStatus === 'lunas' : false;
    SF.refreshBookingStatus(txn.bookingId);

    SF.logActivity('Check-out kamar ' + room.number + ' — ' + customer + ' (' + SF.fmtIDR(final) + (lunas ? '' : ', belum lunas') + ')', 'checkout', staffName, { room: room.number, detail: otFee ? 'Overtime ' + SF.fmtIDR(otFee) : 'Tepat waktu' });
    checkoutBusy = false;
    SF.closeModal();
    SF.toast('Check-out selesai. Kamar ' + room.number + ' masuk antrean pembersihan.', 'success');
    SF.refresh();
    openReceiptModal(txn.id);
  }

  /* ---------- Struk ---------- */
  function receiptHTML(txn) {
    var s = SF.getSettings();
    var status = SF.PAYMENT_STATUS[txn.paymentStatus] || SF.PAYMENT_STATUS.belum_dibayar;
    var rows = [
      ['No. Transaksi', txn.id],
      ['Kamar', 'Kamar ' + txn.roomNumber],
      ['Pelanggan', txn.customerName],
      ['No. WhatsApp', txn.customerPhone || '-'],
      ['Staff', txn.staffName],
      ['Tanggal', SF.fmtDate(txn.checkInAt)],
      ['Check-in', SF.fmtTime(txn.checkInAt)],
      ['Estimasi Check-out', SF.fmtDateTime(txn.estimatedCheckOutAt)],
      ['Check-out Aktual', txn.checkOutAt ? SF.fmtDateTime(txn.checkOutAt) : '-'],
      ['Durasi Sewa', txn.durationHours + ' jam × ' + SF.fmtIDR(txn.pricePerHour)],
      ['Biaya Sewa', SF.fmtIDR(Math.round((txn.durationHours || 0) * (txn.pricePerHour || 0)))],
      ['Overtime', txn.extraFees ? SF.fmtIDR(txn.extraFees) : 'Rp 0'],
      ['Diskon', txn.discount ? '-' + SF.fmtIDR(txn.discount) : 'Rp 0'],
      ['Total Tagihan', SF.fmtIDR(txn.totalBilled)],
      ['Metode Pembayaran', SF.methodLabel(txn.paymentMethod)],
      ['Status Pembayaran', status.label],
      ['Sudah Dibayar', SF.fmtIDR(txn.amountPaid || 0)]
    ];
    var refunded = SF.txnRefunded(txn.id);
    if (refunded) rows.push(['Pengembalian Dana', SF.fmtIDR(refunded)]);
    var rowHtml = rows.map(function (r) {
      return '<div class="r-row"><span>' + SF.esc(r[0]) + '</span><span style="font-weight:600">' + SF.esc(r[1]) + '</span></div>';
    }).join('');

    return '<div class="receipt" style="max-width:340px;margin:0 auto">' +
      '<div class="r-head"><strong style="font-size:16px">' + SF.esc(s.businessName || 'StayFlow') + '</strong><br>' +
      '<span style="font-size:12px">' + SF.esc(s.propertyName || '') + '</span></div>' +
      rowHtml +
      '<div class="r-foot">Pembayaran simulasi (LocalStorage) — belum terverifikasi bank/payment gateway.<br>Terima kasih atas kunjungan Anda.<br>' + SF.esc(s.contactPhone || '') + '</div>' +
    '</div>';
  }

  function openReceiptModal(txnId) {
    var txn = SF.getTransactions().find(function (t) { return t.id === txnId; });
    if (!txn) return;
    SF.openModal({
      title: 'Struk Transaksi',
      body: receiptHTML(txn),
      footer:
        '<button class="btn btn-ghost" onclick="StayFlow.closeModal()">Tutup</button>' +
        '<button class="btn btn-primary" onclick="printReceipt(\'' + txn.id + '\')">' + SF.icon('printer') + ' Cetak Struk</button>'
    });
  }

  function printReceipt(txnId) {
    var txn = SF.getTransactions().find(function (t) { return t.id === txnId; });
    if (!txn) { SF.toast('Transaksi tidak ditemukan', 'error'); return; }
    try {
      var win = window.open('', '_blank', 'width=420,height=640');
      if (!win) { SF.toast('Pop-up diblokir browser. Izinkan pop-up lalu coba lagi.', 'warning'); return; }
      win.document.write('<!DOCTYPE html><html lang="id"><head><meta charset="UTF-8"><title>Struk ' + txn.id + '</title><style>' +
        'body{font-family:"Segoe UI",Arial,sans-serif;color:#17203a;padding:20px}' +
        '.r-head{text-align:center;padding:8px 0 12px;border-bottom:1px dashed #999;margin-bottom:10px}' +
        '.r-row{display:flex;justify-content:space-between;gap:10px;padding:3px 0;font-size:13px}' +
        '.r-total{font-weight:800;font-size:15px;border-top:1px dashed #999;margin-top:6px;padding-top:6px}' +
        '.r-foot{text-align:center;font-size:11.5px;color:#666;margin-top:16px}' +
        '</style></head><body>' + receiptHTML(txn) + '<script>window.onload=function(){window.print();}<\/script></body></html>');
      win.document.close();
    } catch (e) { SF.toast('Gagal mencetak struk', 'error'); }
  }

  function roomToggleMaintenance(id) {
    var room = SF.getRooms().find(function (r) { return r.id === id; });
    if (!room) return;
    if (room.status === 'occupied' || room.status === 'cleaning') { SF.toast('Tidak dapat mengubah status kamar ini saat ini', 'warning'); return; }

    var target = room.status === 'maintenance' ? 'available' : 'maintenance';
    updateRoom(id, function (r) { r.status = target; });
    SF.logActivity('Kamar ' + room.number + ' diubah menjadi ' + (target === 'maintenance' ? 'Maintenance' : 'Tersedia'), 'room', (SF.currentUser() || {}).name, { room: room.number });
    SF.toast('Status kamar ' + room.number + ' diperbarui', 'success');
    SF.refresh();
  }

  /* ---------- Housekeeping ---------- */
  var HK_ITEMS = [
    'Membersihkan tempat tidur',
    'Membersihkan kamar mandi',
    'Mengganti handuk',
    'Memeriksa fasilitas kamar',
    'Memeriksa barang tertinggal',
    'Memastikan kamar siap digunakan'
  ];

  function startCleaning(id) {
    var room = SF.getRooms().find(function (r) { return r.id === id; });
    if (!room || room.status !== 'needs_cleaning') { SF.toast('Kamar tidak dalam antrean pembersihan', 'warning'); return; }
    var staff = (SF.currentUser() || {}).name || 'Staff';
    updateRoom(id, function (r) {
      r.status = 'cleaning';
      r.housekeeping = r.housekeeping || {};
      r.housekeeping.startedAt = Date.now();
      r.housekeeping.startedBy = staff;
      r.housekeeping.checklist = r.housekeeping.checklist || [false, false, false, false, false, false];
    });
    SF.logActivity('Memulai housekeeping kamar ' + room.number, 'cleaning', staff, { room: room.number });
    SF.toast('Pembersihan kamar ' + room.number + ' dimulai oleh ' + staff, 'success');
    SF.refresh();
    openCleaningChecklist(id);
  }

  function openCleaningChecklist(id) {
    var room = SF.getRooms().find(function (r) { return r.id === id; });
    if (!room) return;
    var hk = room.housekeeping || {};
    var items = HK_ITEMS.map(function (label, i) {
      return '<label class="hk-item"><input type="checkbox" id="hk-' + i + '" ' + (hk.checklist && hk.checklist[i] ? 'checked' : '') + ' /><span>' + SF.esc(label) + '</span></label>';
    }).join('');
    SF.openModal({
      title: 'Checklist Housekeeping — Kamar ' + room.number,
      body: items + '<p class="hint mt-16" id="hk-progress">Progress dihitung otomatis.</p>',
      footer:
        '<button class="btn btn-ghost" onclick="StayFlow.closeModal()">Nanti dulu</button>' +
        '<button class="btn btn-success" id="hk-finish" onclick="finishCleaning(\'' + id + '\')">' + SF.icon('check') + ' Selesaikan Pembersihan</button>'
    });
    for (var i = 0; i < HK_ITEMS.length; i++) {
      (function (idx) {
        var el = document.getElementById('hk-' + idx);
        if (el) el.addEventListener('change', function () {
          updateRoom(id, function (r) {
            r.housekeeping = r.housekeeping || {};
            r.housekeeping.checklist = r.housekeeping.checklist || [false, false, false, false, false, false];
            r.housekeeping.checklist[idx] = el.checked;
          });
          var done = HK_ITEMS.filter(function (_, j) {
            var c = document.getElementById('hk-' + j);
            return c && c.checked;
          }).length;
          var prog = document.getElementById('hk-progress');
          if (prog) prog.textContent = 'Progress: ' + done + '/' + HK_ITEMS.length;
          var btn = document.getElementById('hk-finish');
          if (btn) btn.disabled = done !== HK_ITEMS.length;
        });
      })(i);
    }
    setTimeout(function () {
      var done = HK_ITEMS.filter(function (_, j) {
        var c = document.getElementById('hk-' + j);
        return c && c.checked;
      }).length;
      var prog = document.getElementById('hk-progress');
      if (prog) prog.textContent = 'Progress: ' + done + '/' + HK_ITEMS.length;
      var btn = document.getElementById('hk-finish');
      if (btn) btn.disabled = done !== HK_ITEMS.length;
    }, 40);
  }

  function finishCleaning(id) {
    var room = SF.getRooms().find(function (r) { return r.id === id; });
    if (!room || room.status !== 'cleaning') { SF.toast('Kamar tidak sedang dibersihkan', 'warning'); return; }
    var hk = room.housekeeping || {};
    var done = (hk.checklist || []).filter(Boolean).length;
    if (done !== HK_ITEMS.length) { SF.toast('Selesaikan semua checklist terlebih dahulu (' + done + '/' + HK_ITEMS.length + ')', 'warning'); return; }
    var finishedAt = Date.now();
    var startedAt = hk.startedAt || finishedAt;
    updateRoom(id, function (r) {
      r.status = 'available';
      r.housekeeping = null;
      r.cleaningHistory = (r.cleaningHistory || []).concat([{
        cleanedBy: hk.startedBy || 'Staff', startedAt: startedAt, finishedAt: finishedAt,
        minutes: Math.max(1, Math.round((finishedAt - startedAt) / 60000))
      }]);
    });
    SF.logActivity('Selesai housekeeping kamar ' + room.number + ' — kamar tersedia', 'cleaning', (SF.currentUser() || {}).name, { room: room.number, detail: Math.max(1, Math.round((finishedAt - startedAt) / 60000)) + ' menit' });
    SF.closeModal();
    SF.toast('Kamar ' + room.number + ' siap digunakan kembali', 'success');
    SF.refresh();
  }

  function roomDelete(id) {
    var room = SF.getRooms().find(function (r) { return r.id === id; });
    if (!room) return;
    var hasActive = SF.getTransactions().some(function (t) { return t.roomId === id && t.status === 'active'; });
    if (hasActive) { SF.toast('Kamar memiliki transaksi aktif. Selesaikan check-out terlebih dahulu.', 'warning'); return; }
    SF.confirmDialog('Hapus kamar ' + room.number + ' (' + room.type + ')? Riwayat kamar ini juga akan dihapus.', function () {
      SF.setRooms(SF.getRooms().filter(function (r) { return r.id !== id; }));
      SF.logActivity('Kamar ' + room.number + ' dihapus', 'room');
      SF.toast('Kamar ' + room.number + ' dihapus', 'success');
      SF.refresh();
    });
  }

  function roomShowHistory(id) {
    var room = SF.getRooms().find(function (r) { return r.id === id; });
    if (!room) return;
    var hist = room.history || [];
    var rows = hist.length ? hist.slice().reverse().map(function (h) {
      return '<tr><td class="cell-main">' + SF.esc(h.customer) + '</td>' +
        '<td>' + SF.fmtDateTime(h.checkInAt) + '</td>' +
        '<td>' + SF.fmtDateTime(h.checkOutAt) + '</td></tr>';
    }).join('') : '<tr><td colspan="3" class="muted" style="text-align:center;padding:18px">Belum ada riwayat penggunaan</td></tr>';

    SF.openModal({
      title: 'Riwayat — Kamar ' + room.number,
      large: true,
      body: '<div class="table-wrap"><table class="table"><thead><tr><th>Pelanggan</th><th>Check-in</th><th>Check-out</th></tr></thead><tbody>' + rows + '</tbody></table></div>'
    });
  }

  /* ---------- Tambah / Edit ---------- */
  function openRoomAdd() {
    SF.openModal({
      title: 'Tambah Kamar Baru',
      body:
        '<div class="field"><label class="label">Nomor Kamar <span class="req">*</span></label>' +
        '<input class="input" id="room-number" placeholder="Contoh: 203" /></div>' +
        '<div class="field"><label class="label">Tipe Kamar</label>' +
        '<select class="select" id="room-type">' + typeOptions('Deluxe') + '</select></div>' +
        '<div class="field"><label class="label">Harga per Jam (Rp, opsional)</label>' +
        '<input class="input" id="room-rate" type="number" min="0" step="1000" placeholder="Kosongkan untuk ikuti tarif tipe kamar" /></div>' +
        '<p class="hint">' + SF.icon('info', 12) + ' Harga khusus kamar ini mengesampingkan tarif tipe kamar di Pengaturan.</p>',
      footer:
        '<button class="btn btn-ghost" onclick="StayFlow.closeModal()">Batal</button>' +
        '<button class="btn btn-primary" onclick="submitRoomForm(\'add\')">' + SF.icon('plus') + ' Simpan Kamar</button>'
    });
  }

  function openRoomEdit(id) {
    var room = SF.getRooms().find(function (r) { return r.id === id; });
    if (!room) return;
    SF.openModal({
      title: 'Edit Kamar ' + room.number,
      body:
        '<div class="field"><label class="label">Nomor Kamar <span class="req">*</span></label>' +
        '<input class="input" id="room-number" value="' + SF.esc(room.number) + '" /></div>' +
        '<div class="field"><label class="label">Tipe Kamar</label>' +
        '<select class="select" id="room-type">' + typeOptions(room.type) + '</select></div>' +
        '<div class="field"><label class="label">Harga per Jam (Rp, opsional)</label>' +
        '<input class="input" id="room-rate" type="number" min="0" step="1000" value="' + (room.ratePerHour || '') + '" placeholder="Ikuti tarif tipe: ' + SF.fmtIDR(SF.getRoomRate(room)) + '" /></div>',
      footer:
        '<button class="btn btn-ghost" onclick="StayFlow.closeModal()">Batal</button>' +
        '<button class="btn btn-primary" onclick="submitRoomForm(\'edit\',\'' + id + '\')">' + SF.icon('check') + ' Simpan</button>'
    });
  }

  function typeOptions(selected) {
    return ROOM_TYPES.map(function (t) {
      return '<option value="' + t + '"' + (t === selected ? ' selected' : '') + '>' + t + '</option>';
    }).join('');
  }

  function submitRoomForm(mode, id) {
    var number = (document.getElementById('room-number').value || '').trim();
    var type = document.getElementById('room-type').value;
    var rateVal = (document.getElementById('room-rate').value || '').trim();
    var ratePerHour = rateVal === '' ? null : Math.max(0, parseFloat(rateVal) || 0);
    if (!number) { SF.toast('Nomor kamar wajib diisi', 'error'); return; }

    if (mode === 'add') {
      var dup = SF.getRooms().some(function (r) { return r.number.toLowerCase() === number.toLowerCase(); });
      if (dup) { SF.toast('Nomor kamar sudah terdaftar', 'error'); return; }
      var rooms = SF.getRooms();
      rooms.push({ id: SF.uid('r'), number: number, type: type, ratePerHour: ratePerHour, status: 'available', customer: '', checkInAt: null, checkOutAt: null, transactionId: null, history: [] });
      SF.setRooms(rooms);
      SF.logActivity('Kamar ' + number + ' ditambahkan', 'room', (SF.currentUser() || {}).name);
      SF.toast('Kamar ' + number + ' berhasil ditambahkan', 'success');
    } else {
      updateRoom(id, function (r) { r.number = number; r.type = type; r.ratePerHour = ratePerHour; });
      SF.logActivity('Info kamar ' + number + ' diperbarui', 'room', (SF.currentUser() || {}).name);
      SF.toast('Info kamar diperbarui', 'success');
    }
    SF.closeModal();
    SF.refresh();
  }

  /* ---------- Filter ---------- */
  function setRoomFilter(status) {
    roomFilter = status;
    SF.refresh();
  }

  /* ---------- Render ---------- */
  function roomCard(room) {
    var status = window.ROOM_STATUS[room.status] || window.ROOM_STATUS.available;
    var body = '';
    if (room.status === 'occupied') {
      body = '<div class="room-customer">' + SF.esc(room.customer) + '</div>' +
             '<div class="room-time">' + SF.icon('clock', 12) + ' Check-in ' + SF.fmtDateTime(room.checkInAt) + '</div>';
    } else if (room.status === 'maintenance') {
      body = '<div class="room-time">' + SF.icon('alert', 12) + ' Sedang dalam perawatan</div>';
    } else if (room.status === 'needs_cleaning') {
      body = '<div class="room-time">' + SF.icon('sparkles', 12) + ' Menunggu pembersihan (setelah check-out)</div>';
    } else if (room.status === 'cleaning') {
      var hk2 = room.housekeeping || {};
      var prog = (hk2.checklist || []).filter(Boolean).length;
      body = '<div class="room-time">' + SF.icon('sparkles', 12) + ' Dibersihkan oleh ' + SF.esc(hk2.startedBy || 'staff') + '</div>' +
             '<div class="room-time">Checklist ' + prog + '/6</div>';
    } else {
      body = '<div class="room-time">' + SF.icon('checkCircle', 12) + ' Siap untuk disewa</div>';
    }

    var actions = '';
    if (room.status === 'available') {
      actions += '<button class="btn btn-primary btn-sm" onclick="roomCheckIn(\'' + room.id + '\')">' + SF.icon('login', 14) + ' Check-in</button>';
    } else if (room.status === 'occupied') {
      actions += '<button class="btn btn-success btn-sm" onclick="roomCheckOut(\'' + room.id + '\')">' + SF.icon('logout', 14) + ' Check-out</button>';
    } else if (room.status === 'needs_cleaning') {
      actions += '<button class="btn btn-soft btn-sm" onclick="startCleaning(\'' + room.id + '\')">' + SF.icon('sparkles', 14) + ' Mulai Pembersihan</button>';
    } else if (room.status === 'cleaning') {
      actions += '<button class="btn btn-ghost btn-sm" onclick="openCleaningChecklist(\'' + room.id + '\')">' + SF.icon('check', 14) + ' Checklist</button>';
      actions += '<button class="btn btn-success btn-sm" onclick="openCleaningChecklist(\'' + room.id + '\')">' + SF.icon('checkCircle', 14) + ' Selesaikan</button>';
    }
    if (room.status === 'available' || room.status === 'needs_cleaning') {
      actions += '<button class="btn btn-amber btn-sm" onclick="roomToggleMaintenance(\'' + room.id + '\')" title="' + (room.status === 'maintenance' ? 'Tandai tersedia' : 'Tandai maintenance') + '">' + SF.icon('sliders', 14) + '</button>';
    }
    actions += '<button class="btn btn-ghost btn-sm" onclick="roomShowHistory(\'' + room.id + '\')" title="Riwayat">' + SF.icon('clock', 14) + '</button>';
    if (SF.isAdmin()) {
      actions += '<button class="btn btn-ghost btn-sm" onclick="openRoomEdit(\'' + room.id + '\')" title="Edit">' + SF.icon('edit', 14) + '</button>';
      actions += '<button class="btn btn-danger-soft btn-sm" onclick="roomDelete(\'' + room.id + '\')" title="Hapus">' + SF.icon('trash', 14) + '</button>';
    }

    return '<div class="room-card ' + room.status + '">' +
      '<div class="room-top">' +
        '<div><div class="room-number">Kamar ' + SF.esc(room.number) + '</div><div class="room-type">' + SF.esc(room.type) + '</div></div>' +
        statusBadge(room.status) +
      '</div>' +
      '<div class="room-body">' + body + '</div>' +
      '<div class="room-actions">' + actions + '</div>' +
    '</div>';
  }

  function historyTable() {
    var all = [];
    SF.getRooms().forEach(function (r) {
      (r.history || []).forEach(function (h) {
        all.push({ room: r.number, customer: h.customer, checkInAt: h.checkInAt, checkOutAt: h.checkOutAt });
      });
    });
    all.sort(function (a, b) { return b.checkOutAt - a.checkOutAt; });
    var rows = all.length ? all.map(function (h) {
      return '<tr><td class="cell-main">Kamar ' + SF.esc(h.room) + '</td>' +
        '<td>' + SF.esc(h.customer) + '</td>' +
        '<td>' + SF.fmtDateTime(h.checkInAt) + '</td>' +
        '<td>' + SF.fmtDateTime(h.checkOutAt) + '</td></tr>';
    }).join('') : '<tr><td colspan="4" class="muted" style="text-align:center;padding:20px">Belum ada riwayat penggunaan kamar</td></tr>';

    return '<div class="card section-gap">' +
      '<div class="card-head"><div><div class="card-title">Riwayat Penggunaan Kamar</div><div class="card-sub">Semua check-in dan check-out yang pernah tercatat</div></div></div>' +
      '<div class="table-wrap"><table class="table"><thead><tr><th>Kamar</th><th>Pelanggan</th><th>Check-in</th><th>Check-out</th></tr></thead><tbody>' + rows + '</tbody></table></div>' +
    '</div>';
  }

  function render() {
    var rooms = SF.getRooms();
    var filtered = roomFilter === 'all' ? rooms : rooms.filter(function (r) { return r.status === roomFilter; });
    var counts = {
      all: rooms.length,
      available: rooms.filter(function (r) { return r.status === 'available'; }).length,
      occupied: rooms.filter(function (r) { return r.status === 'occupied'; }).length,
      needs_cleaning: rooms.filter(function (r) { return r.status === 'needs_cleaning'; }).length,
      cleaning: rooms.filter(function (r) { return r.status === 'cleaning'; }).length,
      maintenance: rooms.filter(function (r) { return r.status === 'maintenance'; }).length
    };

    function tab(status, label) {
      return '<button class="tab' + (roomFilter === status ? ' active' : '') + '" onclick="setRoomFilter(\'' + status + '\')">' + label + ' <span class="kbd">' + counts[status] + '</span></button>';
    }

    var grid = filtered.length ? '<div class="room-grid">' + filtered.map(roomCard).join('') + '</div>'
      : '<div class="card"><div class="empty"><div class="empty-icon">' + SF.icon('bed') + '</div><div class="empty-title">Tidak ada kamar pada filter ini</div><div class="empty-sub">Tambahkan kamar atau ubah filter.</div></div></div>';

    return '' +
      '<div class="flex between wrap mb-16">' +
        '<div><h2 style="font-size:17px;font-weight:800">Daftar Kamar</h2><div class="muted small">Pantau dan kelola seluruh kamar properti Anda</div></div>' +
        '<div class="flex wrap">' +
          '<button class="btn btn-soft" onclick="openGroupCheckIn()">' + SF.icon('users') + ' Reservasi Grup</button>' +
          (SF.isAdmin() ? '<button class="btn btn-primary" onclick="openRoomAdd()">' + SF.icon('plus') + ' Tambah Kamar</button>' : '') +
        '</div>' +
      '</div>' +
      '<div class="card">' +
        '<div class="tabs">' +
          tab('all', 'Semua') +
          tab('available', 'Tersedia') +
          tab('occupied', 'Terisi') +
          tab('needs_cleaning', 'Perlu Dibersihkan') +
          tab('cleaning', 'Sedang Dibersihkan') +
          tab('maintenance', 'Maintenance') +
        '</div>' +
        '<div class="card-body">' + grid + '</div>' +
      '</div>' +
      historyTable();
  }

  SF.registerView('rooms', {
    title: 'Manajemen Kamar',
    subtitle: 'Kelola kamar, check-in, check-out, dan riwayat',
    render: render
  });

  /* Expose ke global scope untuk inline handler */
  window.roomCheckIn = roomCheckIn;
  window.roomCheckOut = roomCheckOut;
  window.roomToggleMaintenance = roomToggleMaintenance;
  window.roomDelete = roomDelete;
  window.roomShowHistory = roomShowHistory;
  window.openRoomAdd = openRoomAdd;
  window.openRoomEdit = openRoomEdit;
  window.submitRoomForm = submitRoomForm;
  window.submitCheckIn = submitCheckIn;
  window.setRoomFilter = setRoomFilter;
  window.recalcCheckIn = recalcCheckIn;
  window.recalcCheckOut = recalcCheckOut;
  window.confirmCheckOut = confirmCheckOut;
  window.openReceiptModal = openReceiptModal;
  window.printReceipt = printReceipt;
  window.startCleaning = startCleaning;
  window.openCleaningChecklist = openCleaningChecklist;
  window.finishCleaning = finishCleaning;
  window.openGroupCheckIn = openGroupCheckIn;
  window.submitGroupCheckIn = submitGroupCheckIn;
  window.recalcGroup = recalcGroup;
})();
