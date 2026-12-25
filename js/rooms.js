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

  /* ---------- Aksi kamar ---------- */
  function roomCheckIn(id) {
    var room = SF.getRooms().find(function (r) { return r.id === id; });
    if (!room) return;
    if (room.status !== 'available') { SF.toast('Kamar ini tidak dapat di-check-in', 'warning'); return; }

    SF.openModal({
      title: 'Check-in — Kamar ' + room.number,
      body:
        '<div class="field"><label class="label">Nama Pelanggan <span class="req">*</span></label>' +
        '<input class="input" id="checkin-customer" placeholder="Contoh: Budi Santoso" autocomplete="off" /></div>' +
        '<p class="hint">Waktu check-in akan dicatat otomatis saat ini.</p>',
      footer:
        '<button class="btn btn-ghost" onclick="StayFlow.closeModal()">Batal</button>' +
        '<button class="btn btn-primary" onclick="submitCheckIn(\'' + id + '\')">' + SF.icon('login') + ' Check-in</button>'
    });
    setTimeout(function () {
      var el = document.getElementById('checkin-customer');
      if (el) el.focus();
    }, 50);
  }

  function submitCheckIn(id) {
    var name = (document.getElementById('checkin-customer').value || '').trim();
    if (!name) { SF.toast('Nama pelanggan wajib diisi', 'error'); return; }
    updateRoom(id, function (r) {
      r.status = 'occupied';
      r.customer = name;
      r.checkInAt = Date.now();
      r.checkOutAt = null;
    });
    SF.logActivity('Check-in kamar ' + roomNumber(id) + ' — ' + name, 'checkin');
    SF.closeModal();
    SF.toast('Check-in berhasil dicatat', 'success');
    SF.refresh();
    SF.updateBadges();
  }

  function roomNumber(id) {
    var room = SF.getRooms().find(function (r) { return r.id === id; });
    return room ? room.number : '';
  }

  function roomCheckOut(id) {
    var room = SF.getRooms().find(function (r) { return r.id === id; });
    if (!room || room.status !== 'occupied') { SF.toast('Kamar ini tidak sedang terisi', 'warning'); return; }

    SF.confirmDialog('Check-out kamar ' + room.number + ' atas nama ' + room.customer + '?', function () {
      var checkInAt = room.checkInAt;
      var customer = room.customer;
      updateRoom(id, function (r) {
        r.status = 'available';
        r.customer = '';
        r.checkInAt = null;
        r.checkOutAt = Date.now();
        r.history.push({ customer: customer, checkInAt: checkInAt, checkOutAt: Date.now() });
      });
      SF.logActivity('Check-out kamar ' + roomNumber(id) + ' — ' + customer, 'checkout');
      SF.toast('Check-out berhasil. Kamar ' + room.number + ' tersedia kembali.', 'success');
      SF.refresh();
    });
  }

  function roomToggleMaintenance(id) {
    var room = SF.getRooms().find(function (r) { return r.id === id; });
    if (!room) return;
    if (room.status === 'occupied') { SF.toast('Lakukan check-out terlebih dahulu', 'warning'); return; }

    var target = room.status === 'maintenance' ? 'available' : 'maintenance';
    updateRoom(id, function (r) { r.status = target; });
    SF.logActivity('Kamar ' + room.number + ' diubah menjadi ' + (target === 'maintenance' ? 'Maintenance' : 'Tersedia'), 'room');
    SF.toast('Status kamar ' + room.number + ' diperbarui', 'success');
    SF.refresh();
  }

  function roomDelete(id) {
    var room = SF.getRooms().find(function (r) { return r.id === id; });
    if (!room) return;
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
        '<select class="select" id="room-type">' + typeOptions('Deluxe') + '</select></div>',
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
        '<select class="select" id="room-type">' + typeOptions(room.type) + '</select></div>',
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
    if (!number) { SF.toast('Nomor kamar wajib diisi', 'error'); return; }

    if (mode === 'add') {
      var dup = SF.getRooms().some(function (r) { return r.number.toLowerCase() === number.toLowerCase(); });
      if (dup) { SF.toast('Nomor kamar sudah terdaftar', 'error'); return; }
      var rooms = SF.getRooms();
      rooms.push({ id: SF.uid('r'), number: number, type: type, status: 'available', customer: '', checkInAt: null, checkOutAt: null, history: [] });
      SF.setRooms(rooms);
      SF.logActivity('Kamar ' + number + ' ditambahkan', 'room');
      SF.toast('Kamar ' + number + ' berhasil ditambahkan', 'success');
    } else {
      updateRoom(id, function (r) { r.number = number; r.type = type; });
      SF.logActivity('Info kamar ' + number + ' diperbarui', 'room');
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
    } else {
      body = '<div class="room-time">' + SF.icon('checkCircle', 12) + ' Siap untuk disewa</div>';
    }

    var actions = '';
    if (room.status === 'available') {
      actions += '<button class="btn btn-primary btn-sm" onclick="roomCheckIn(\'' + room.id + '\')">' + SF.icon('login', 14) + ' Check-in</button>';
    } else if (room.status === 'occupied') {
      actions += '<button class="btn btn-success btn-sm" onclick="roomCheckOut(\'' + room.id + '\')">' + SF.icon('logout', 14) + ' Check-out</button>';
    }
    if (room.status !== 'occupied') {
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
        (SF.isAdmin() ? '<button class="btn btn-primary" onclick="openRoomAdd()">' + SF.icon('plus') + ' Tambah Kamar</button>' : '') +
      '</div>' +
      '<div class="card">' +
        '<div class="tabs">' +
          tab('all', 'Semua') +
          tab('available', 'Tersedia') +
          tab('occupied', 'Terisi') +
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
})();
