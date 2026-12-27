/* =========================================================
   StayFlow — Pengaturan Admin
   Profil bisnis, tarif AI, template WhatsApp, notifikasi, tampilan
   ========================================================= */
(function () {
  'use strict';

  var SF = window.StayFlow;
  var ACCENTS = ['#0f6b54', '#3b82c4', '#6d5ae0', '#1b9e6e', '#c27308', '#d92d20'];

  /* ---------- Simpan pengaturan ---------- */
  function saveSettings() {
    var s = SF.getSettings();
    s.businessName = (document.getElementById('set-business').value || '').trim() || 'StayFlow';
    s.propertyName = (document.getElementById('set-property').value || '').trim();
    s.contactPhone = (document.getElementById('set-phone').value || '').trim();
    s.contactEmail = (document.getElementById('set-email').value || '').trim();
    s.contactAddress = (document.getElementById('set-address').value || '').trim();

    var rate = Number(document.getElementById('set-ai-rate').value);
    if (isNaN(rate) || rate < 0) { SF.toast('Tarif AI per chat tidak valid', 'error'); return; }
    s.aiRate = rate;

    s.notifications = {
      checkin: document.getElementById('notif-checkin').checked,
      checkout: document.getElementById('notif-checkout').checked,
      chat: document.getElementById('notif-chat').checked,
      marketing: document.getElementById('notif-marketing').checked
    };

    SF.setSettings(s);
    SF.applyTheme();
    SF.toast('Pengaturan berhasil disimpan', 'success');
    SF.logActivity('Pengaturan admin diperbarui', 'info');
  }

  function setThemeLive(dark) {
    var s = SF.getSettings();
    s.appearance = s.appearance || {};
    s.appearance.theme = dark ? 'dark' : 'light';
    SF.setSettings(s);
    SF.applyTheme();
    SF.toast(dark ? 'Mode gelap diaktifkan' : 'Mode terang diaktifkan', 'success');
  }

  function setAccentLive(color) {
    var s = SF.getSettings();
    s.appearance = s.appearance || {};
    s.appearance.accent = color;
    SF.setSettings(s);
    SF.applyTheme();
    SF.toast('Warna aksen diperbarui', 'success');
  }

  /* ---------- Template WhatsApp ---------- */
  function openWaTemplateModal(id) {
    var s = SF.getSettings();
    var tpl = id ? s.waTemplates.find(function (t) { return t.id === id; }) : null;
    SF.openModal({
      title: tpl ? 'Edit Template WhatsApp' : 'Tambah Template WhatsApp',
      body:
        '<div class="field"><label class="label">Nama Template <span class="req">*</span></label>' +
        '<input class="input" id="wat-name" value="' + SF.esc(tpl ? tpl.name : '') + '" placeholder="Contoh: Balasan Umum" /></div>' +
        '<div class="field"><label class="label">Isi Template <span class="req">*</span></label>' +
        '<textarea class="textarea" id="wat-content" placeholder="Gunakan {{1}} untuk variabel...">' + SF.esc(tpl ? tpl.content : '') + '</textarea></div>' +
        '<p class="hint">' + SF.icon('info', 12) + ' Template pesan harus sesuai kebijakan WhatsApp Business.</p>',
      footer:
        '<button class="btn btn-ghost" onclick="StayFlow.closeModal()">Batal</button>' +
        '<button class="btn btn-primary" onclick="submitWaTemplate(\'' + (tpl ? tpl.id : '') + '\')">' + SF.icon('check') + ' Simpan</button>'
    });
  }

  function submitWaTemplate(id) {
    var name = (document.getElementById('wat-name').value || '').trim();
    var content = (document.getElementById('wat-content').value || '').trim();
    if (!name || !content) { SF.toast('Nama dan isi template wajib diisi', 'error'); return; }
    var s = SF.getSettings();
    if (id) s.waTemplates = s.waTemplates.map(function (t) { return t.id === id ? { id: t.id, name: name, content: content } : t; });
    else s.waTemplates.push({ id: SF.uid('wt'), name: name, content: content });
    SF.setSettings(s);
    SF.closeModal();
    SF.toast('Template WhatsApp disimpan', 'success');
    SF.refresh();
  }

  function deleteWaTemplate(id) {
    SF.confirmDialog('Hapus template WhatsApp ini?', function () {
      var s = SF.getSettings();
      s.waTemplates = s.waTemplates.filter(function (t) { return t.id !== id; });
      SF.setSettings(s);
      SF.toast('Template dihapus', 'success');
      SF.refresh();
    });
  }

  /* ---------- Cabang / lokasi ---------- */
  function branchesCard() {
    var branches = SF.getBranches();
    var active = SF.activeBranchId();
    var rows = branches.map(function (b) {
      var isActive = b.id === active;
      return '<div class="settings-row">' +
        '<div><div class="settings-row-title">' + SF.esc(b.name) + (isActive ? ' <span class="badge badge-green"><span class="dot"></span>Aktif</span>' : '') + '</div>' +
        '<div class="settings-row-desc">' + SF.esc(b.address || '-') + '</div></div>' +
        '<div class="flex wrap">' +
        '<button class="btn btn-ghost btn-sm" onclick="openBranchModal(\'' + SF.esc(b.id) + '\')" title="Edit">' + SF.icon('edit', 14) + '</button>' +
        '<button class="btn btn-danger-soft btn-sm" onclick="removeBranch(\'' + SF.esc(b.id) + '\')">' + SF.icon('trash', 14) + '</button>' +
        '</div></div>';
    }).join('');
    return '<div class="card">' +
      '<div class="card-head"><div><div class="card-title">Cabang / Lokasi</div><div class="card-sub">Kelola unit atau buka cabang baru — data tiap cabang terpisah</div></div>' +
      '<button class="btn btn-primary btn-sm" onclick="openBranchModal()">' + SF.icon('plus', 14) + ' Tambah Cabang</button></div>' +
      '<div class="card-body" style="padding:8px 20px">' + rows +
      '<p class="hint mt-16">' + SF.icon('info', 12) + ' Kamar, transaksi, kas, dan WhatsApp dipisah per cabang. Pindah cabang lewat dropdown di pojok kanan atas.</p>' +
      '</div></div>';
  }

  function openBranchModal(id) {
    var b = id ? SF.getBranches().find(function (x) { return x.id === id; }) : null;
    SF.openModal({
      title: b ? 'Edit Cabang — ' + b.name : 'Tambah Cabang Baru',
      body:
        '<div class="field"><label class="label">Nama Cabang <span class="req">*</span></label>' +
        '<input class="input" id="branch-name" placeholder="Contoh: Apartemen Cabang Selatan" value="' + SF.esc(b ? b.name : '') + '" /></div>' +
        '<div class="field"><label class="label">Alamat</label>' +
        '<input class="input" id="branch-address" placeholder="Alamat lokasi" value="' + SF.esc(b ? b.address : '') + '" /></div>',
      footer:
        '<button class="btn btn-ghost" onclick="StayFlow.closeModal()">Batal</button>' +
        '<button class="btn btn-primary" onclick="submitBranch(\'' + (b ? SF.esc(b.id) : '') + '\')">' + SF.icon('check') + ' Simpan</button>'
    });
  }

  function submitBranch(id) {
    var name = (document.getElementById('branch-name').value || '').trim();
    var address = (document.getElementById('branch-address').value || '').trim();
    var res = id ? SF.updateBranch(id, name, address) : SF.addBranch(name, address);
    if (!res.ok) { SF.toast(res.message, 'error'); return; }
    SF.closeModal();
    if (!id) {
      SF.toast('Cabang baru dibuat', 'success');
      SF.switchBranch(res.branch.id);
    } else {
      SF.toast('Cabang diperbarui', 'success');
      SF.refresh();
      SF.updateBadges();
    }
  }

  function removeBranch(id) {
    var res = SF.deleteBranch(id);
    if (!res.ok) { SF.toast(res.message, 'error'); return; }
    SF.toast('Cabang dihapus', 'success');
    SF.refresh();
    SF.updateBadges();
  }

  /* ---------- Reset data demo ---------- */
  function resetDemo() {
    SF.confirmDialog('Reset seluruh data ke kondisi awal (data demo)? Semua perubahan Anda akan hilang.', function () {
      Object.keys(SF.KEYS).forEach(function (k) { SF.store.remove(SF.KEYS[k]); });
      Object.keys(localStorage).forEach(function (k) { if (k.indexOf('br_') === 0) localStorage.removeItem(k); });
      SF.setBranches([{ id: 'default', name: 'Cabang Utama', address: '', createdAt: Date.now() }]);
      localStorage.setItem(SF.KEYS.activeBranch, 'default');
      SF.seedData();
      SF.applyTheme();
      SF.toast('Data berhasil di-reset', 'success');
      location.hash = '#dashboard';
      SF.navigate('dashboard');
      SF.updateBadges();
    });
  }

  /* ---------- Render ---------- */
  function profileCard(s) {
    return '<div class="card">' +
      '<div class="card-head"><div><div class="card-title">Profil Bisnis</div><div class="card-sub">Informasi properti dan kontak</div></div></div>' +
      '<div class="settings-section">' +
        '<div class="form-row">' +
          '<div class="field"><label class="label">Nama Bisnis</label><input class="input" id="set-business" value="' + SF.esc(s.businessName) + '" /></div>' +
          '<div class="field"><label class="label">Nama Properti</label><input class="input" id="set-property" value="' + SF.esc(s.propertyName) + '" /></div>' +
        '</div>' +
        '<div class="form-row">' +
          '<div class="field"><label class="label">Telepon</label><input class="input" id="set-phone" value="' + SF.esc(s.contactPhone) + '" /></div>' +
          '<div class="field"><label class="label">Email</label><input class="input" id="set-email" value="' + SF.esc(s.contactEmail) + '" /></div>' +
        '</div>' +
        '<div class="field"><label class="label">Alamat</label><input class="input" id="set-address" value="' + SF.esc(s.contactAddress) + '" /></div>' +
      '</div>' +
    '</div>';
  }

  function aiRateCard(s) {
    return '<div class="card">' +
      '<div class="card-head"><div><div class="card-title">Tarif AI per Chat</div><div class="card-sub">Biaya setiap balasan yang dihasilkan AI</div></div>' +
      '<span class="badge badge-purple">' + SF.icon('sparkles', 11) + ' AI</span></div>' +
      '<div class="settings-section">' +
        '<div class="field"><label class="label">Tarif per Chat (Rp)</label>' +
        '<input class="input" id="set-ai-rate" type="number" min="0" value="' + (Number(s.aiRate) || 0) + '" /></div>' +
        '<div class="settings-row"><div class="settings-row-title">Total chat AI</div><strong>' + SF.getAIChatCount() + ' chat</strong></div>' +
        '<div class="settings-row"><div class="settings-row-title">Estimasi biaya saat ini</div><strong>' + SF.fmtIDR(SF.getAICost()) + '</strong></div>' +
      '</div>' +
    '</div>';
  }

  function notificationsCard(s) {
    var n = s.notifications || {};
    function row(id, title, desc, checked) {
      return '<div class="settings-row"><div><div class="settings-row-title">' + title + '</div><div class="settings-row-desc">' + desc + '</div></div>' +
        '<label class="switch"><input type="checkbox" id="' + id + '" ' + (checked ? 'checked' : '') + ' /><span class="switch-track"></span></label></div>';
    }
    return '<div class="card">' +
      '<div class="card-head"><div><div class="card-title">Notifikasi</div><div class="card-sub">Pilih aktivitas yang ingin diberitahukan</div></div></div>' +
      '<div class="settings-section">' +
        row('notif-checkin', 'Notifikasi Check-in', 'Beri tahu saat ada tamu check-in', n.checkin !== false) +
        row('notif-checkout', 'Notifikasi Check-out', 'Beri tahu saat kamar kembali tersedia', n.checkout !== false) +
        row('notif-chat', 'Notifikasi Pesan WhatsApp', 'Beri tahu saat ada pesan masuk', n.chat !== false) +
        row('notif-marketing', 'Notifikasi Marketing', 'Pengingat jadwal campaign', !!n.marketing) +
      '</div>' +
    '</div>';
  }

  function appearanceCard(s) {
    var app = s.appearance || {};
    var dark = app.theme === 'dark';
    var swatches = ACCENTS.map(function (c) {
      return '<button class="swatch' + ((app.accent || '#0f6b54') === c ? ' active' : '') + '" style="background:' + c + '" onclick="setAccentLive(\'' + c + '\')" title="' + c + '"></button>';
    }).join('');
    return '<div class="card">' +
      '<div class="card-head"><div><div class="card-title">Tampilan</div><div class="card-sub">Tema dan warna aksen aplikasi</div></div></div>' +
      '<div class="settings-section">' +
        '<div class="settings-row"><div><div class="settings-row-title">Mode Gelap</div><div class="settings-row-desc">Aktifkan tema gelap</div></div>' +
        '<label class="switch"><input type="checkbox" ' + (dark ? 'checked' : '') + ' onchange="setThemeLive(this.checked)" /><span class="switch-track"></span></label></div>' +
        '<div class="settings-row"><div><div class="settings-row-title">Warna Aksen</div><div class="settings-row-desc">Diterapkan langsung</div></div>' +
        '<div class="flex" style="gap:8px">' + swatches + '</div></div>' +
      '</div>' +
    '</div>';
  }

  function waTemplatesCard(s) {
    var list = (s.waTemplates || []);
    var items = list.length ? list.map(function (t) {
      return '<div class="settings-row">' +
        '<div style="min-width:0;flex:1"><div class="settings-row-title">' + SF.esc(t.name) + '</div>' +
        '<div class="small muted" style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:420px">' + SF.esc(t.content) + '</div></div>' +
        '<div class="flex"><button class="btn btn-ghost btn-sm" onclick="openWaTemplateModal(\'' + t.id + '\')">' + SF.icon('edit', 14) + '</button>' +
        '<button class="btn btn-danger-soft btn-sm" onclick="deleteWaTemplate(\'' + t.id + '\')">' + SF.icon('trash', 14) + '</button></div>' +
      '</div>';
    }).join('') : '<div class="empty"><div class="empty-icon">' + SF.icon('file') + '</div><div class="empty-title">Belum ada template</div></div>';

    return '<div class="card">' +
      '<div class="card-head"><div><div class="card-title">Template WhatsApp</div><div class="card-sub">Template pesan sesuai kebijakan WhatsApp</div></div>' +
      '<button class="btn btn-primary btn-sm" onclick="openWaTemplateModal()">' + SF.icon('plus', 14) + ' Tambah</button></div>' +
      '<div class="card-body" style="padding:8px 20px">' + items + '</div>' +
    '</div>';
  }

  function ratesCard(s) {
    var rates = s.roomRates || {};
    var types = {};
    Object.keys(rates).forEach(function (t) { types[t] = true; });
    SF.getRooms().forEach(function (r) { types[r.type] = true; });
    var rows = Object.keys(types).sort().map(function (t) {
      return '<div class="settings-row">' +
        '<div><div class="settings-row-title">Tipe ' + SF.esc(t) + '</div>' +
        '<div class="settings-row-desc">Harga dasar per jam untuk kamar tipe ini</div></div>' +
        '<input class="input input-num rate-input" data-type="' + SF.esc(t) + '" type="number" min="0" step="1000" value="' + (Number(rates[t]) || 0) + '" />' +
      '</div>';
    }).join('');
    return '<div class="card">' +
      '<div class="card-head"><div><div class="card-title">Tarif Kamar per Jam</div><div class="card-sub">Harga dasar kamar mengikuti tarif di sini</div></div>' +
      '<button class="btn btn-primary btn-sm" onclick="saveRoomRates()">' + SF.icon('check', 14) + ' Simpan Tarif</button></div>' +
      '<div class="card-body" style="padding:8px 20px">' + rows +
      '<div class="settings-row">' +
        '<div><div class="settings-row-title">Biaya Tamu Tambahan</div>' +
        '<div class="settings-row-desc">Dikenakan sekali per tamu tambahan (tamu ke-2 dan seterusnya), di luar tarif per jam. Isi 0 bila gratis.</div></div>' +
        '<input class="input input-num" id="guest-fee-input" type="number" min="0" step="1000" value="' + (Number(s.guestFee) || 0) + '" />' +
      '</div>' +
      '<p class="hint mt-16">' + SF.icon('info', 12) + ' Tarif khusus per kamar bisa diatur lewat tombol Edit pada kartu kamar.</p>' +
      '</div>' +
    '</div>';
  }

  function saveRoomRates() {
    var s = SF.getSettings();
    s.roomRates = s.roomRates || {};
    document.querySelectorAll('.rate-input').forEach(function (el) {
      s.roomRates[el.getAttribute('data-type')] = Math.max(0, parseFloat(el.value) || 0);
    });
    var gf = document.getElementById('guest-fee-input');
    if (gf) s.guestFee = Math.max(0, parseFloat(gf.value) || 0);
    SF.setSettings(s);
    SF.toast('Tarif kamar berhasil disimpan', 'success');
    SF.logActivity('Tarif kamar diperbarui oleh ' + ((SF.currentUser() || {}).name || 'Admin'), 'info');
  }

  function usersCard() {
    var users = SF.getUsers();
    var rows = users.length ? users.map(function (u) {
      return '<div class="settings-row">' +
        '<div><div class="settings-row-title">' + SF.esc(u.name) + ' <span class="mono small muted">' + SF.esc(u.id || '') + '</span></div>' +
        '<div class="settings-row-desc">' + SF.esc(u.username) + ' · ' + SF.esc(u.email) + '</div></div>' +
        '<div class="flex wrap">' +
        '<span class="badge badge-gray">' + SF.esc(u.jabatan || 'Staff') + '</span>' +
        (u.status === 'aktif' ? '<span class="badge badge-green"><span class="dot"></span>Aktif</span>' : '<span class="badge badge-red"><span class="dot"></span>Nonaktif</span>') +
        '<button class="btn btn-ghost btn-sm" onclick="openStaffModal(\'' + SF.esc(u.email) + '\')" title="Edit">' + SF.icon('edit', 14) + '</button>' +
        '<button class="btn btn-danger-soft btn-sm" onclick="deleteStaff(\'' + SF.esc(u.email) + '\')">' + SF.icon('trash', 14) + '</button>' +
        '</div>' +
      '</div>';
    }).join('') : '<div class="empty"><div class="empty-icon">' + SF.icon('users') + '</div><div class="empty-title">Belum ada staff</div></div>';
    return '<div class="card">' +
      '<div class="card-head"><div><div class="card-title">Manajemen Staff</div><div class="card-sub">Akun staff untuk operasional front desk</div></div>' +
      '<button class="btn btn-primary btn-sm" onclick="openStaffModal()">' + SF.icon('plus', 14) + ' Tambah Staff</button></div>' +
      '<div class="card-body" style="padding:8px 20px">' + rows +
      '<p class="hint mt-16">' + SF.icon('info', 12) + ' Staff hanya bisa operasional (check-in/out, pembayaran, housekeeping, kas shift) — tanpa akses tarif &amp; laporan keuangan.</p>' +
      '</div>' +
    '</div>';
  }

  function openStaffModal(email) {
    var u = email ? SF.getUsers().find(function (x) { return x.email === email; }) : null;
    SF.openModal({
      title: u ? 'Edit Staff — ' + u.name : 'Tambah Staff Baru',
      body:
        '<div class="form-row">' +
          '<div class="field"><label class="label">Nama Lengkap <span class="req">*</span></label>' +
          '<input class="input" id="staff-name" placeholder="Contoh: Rina Front Desk" value="' + SF.esc(u ? u.name : '') + '" /></div>' +
          '<div class="field"><label class="label">Jabatan</label>' +
          '<select class="select" id="staff-jabatan">' +
            ['Front Desk', 'Housekeeping', 'Resepsionis', 'Kasir', 'Umum'].map(function (j) {
              return '<option' + (u && u.jabatan === j ? ' selected' : '') + '>' + j + '</option>';
            }).join('') +
          '</select></div>' +
        '</div>' +
        '<div class="form-row">' +
          '<div class="field"><label class="label">Username <span class="req">*</span></label>' +
          '<input class="input" id="staff-username" placeholder="Contoh: rina" value="' + SF.esc(u ? u.username : '') + '" /></div>' +
          '<div class="field"><label class="label">Email Login <span class="req">*</span></label>' +
          '<input class="input" id="staff-email" placeholder="Contoh: rina@stayflow.id" value="' + SF.esc(u ? u.email : '') + '" /></div>' +
        '</div>' +
        '<div class="form-row">' +
          '<div class="field"><label class="label">Password <span class="req">*</span></label>' +
          '<input class="input" id="staff-pass" type="text" placeholder="Minimal 6 karakter" value="' + SF.esc(u ? u.pass : '') + '" /></div>' +
          '<div class="field"><label class="label">Status Akun</label>' +
          '<select class="select" id="staff-status">' +
            '<option value="aktif"' + (!u || u.status !== 'nonaktif' ? ' selected' : '') + '>Aktif</option>' +
            '<option value="nonaktif"' + (u && u.status === 'nonaktif' ? ' selected' : '') + '>Nonaktif</option>' +
          '</select></div>' +
        '</div>',
      footer:
        '<button class="btn btn-ghost" onclick="StayFlow.closeModal()">Batal</button>' +
        '<button class="btn btn-primary" onclick="submitStaff(\'' + SF.esc(u ? u.email : '') + '\')">' + SF.icon('check') + ' Simpan Staff</button>'
    });
  }

  function submitStaff(originalEmail) {
    var name = (document.getElementById('staff-name').value || '').trim();
    var username = (document.getElementById('staff-username').value || '').trim().toLowerCase();
    var email = (document.getElementById('staff-email').value || '').trim().toLowerCase();
    var pass = (document.getElementById('staff-pass').value || '').trim();
    var jabatan = document.getElementById('staff-jabatan').value;
    var status = document.getElementById('staff-status').value;
    if (!name) { SF.toast('Nama staff wajib diisi', 'error'); return; }
    if (!/^[a-z0-9_.-]{3,}$/.test(username)) { SF.toast('Username min. 3 karakter (huruf/angka/. _ -)', 'error'); return; }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { SF.toast('Format email tidak valid', 'error'); return; }
    if (pass.length < 6) { SF.toast('Password minimal 6 karakter', 'error'); return; }
    var users = SF.getUsers();
    if (users.some(function (x) { return x.email === email && x.email !== originalEmail; }) || email === 'admin@stayflow.id') {
      SF.toast('Email sudah terdaftar', 'error'); return;
    }
    if (users.some(function (x) { return x.username === username && x.email !== originalEmail; })) {
      SF.toast('Username sudah dipakai', 'error'); return;
    }
    if (originalEmail) {
      users = users.map(function (x) {
        return x.email === originalEmail ? Object.assign({}, x, { name: name, username: username, email: email, pass: pass, jabatan: jabatan, status: status }) : x;
      });
    } else {
      var maxN = users.reduce(function (m, x) {
        var n = parseInt((x.id || '').replace('STF-', ''), 10) || 0;
        return Math.max(m, n);
      }, 0);
      users.push({ id: 'STF-' + ('00' + (maxN + 1)).slice(-3), name: name, username: username, email: email, pass: pass, role: 'staff', jabatan: jabatan, status: status, createdAt: Date.now() });
    }
    SF.setUsers(users);
    SF.closeModal();
    SF.toast('Akun staff disimpan', 'success');
    SF.logActivity((originalEmail ? 'Data staff diperbarui' : 'Staff baru ditambahkan') + ': ' + name, 'info', (SF.currentUser() || {}).name);
    SF.refresh();
  }

  function deleteStaff(email) {
    SF.confirmDialog('Hapus akun staff ' + email + '?', function () {
      SF.setUsers(SF.getUsers().filter(function (u) { return u.email !== email; }));
      SF.toast('Akun staff dihapus', 'success');
      SF.refresh();
    });
  }

  function operationalCard(s) {
    var allow = s.allowExpenses !== false;
    return '<div class="card">' +
      '<div class="card-head"><div><div class="card-title">Operasional</div><div class="card-sub">Izin untuk staff</div></div></div>' +
      '<div class="settings-section">' +
        '<div class="settings-row"><div><div class="settings-row-title">Izinkan Staff Mencatat Pengeluaran Operasional</div>' +
        '<div class="settings-row-desc">Jika aktif, staff dapat menambah pengeluaran pada kas shift</div></div>' +
        '<label class="switch"><input type="checkbox" ' + (allow ? 'checked' : '') + ' onchange="setAllowExpenses(this.checked)" /><span class="switch-track"></span></label></div>' +
        '<div class="settings-row"><div><div class="settings-row-title">Notifikasi Operasional Otomatis</div>' +
        '<div class="settings-row-desc">Check-out mendekati/terlambat, antrean housekeeping, tagihan belum lunas</div></div>' +
        '<span class="badge badge-green"><span class="dot"></span>Selalu Aktif</span></div>' +
      '</div>' +
    '</div>';
  }

  function setAllowExpenses(v) {
    var s = SF.getSettings();
    s.allowExpenses = !!v;
    SF.setSettings(s);
    SF.toast(v ? 'Staff dapat mencatat pengeluaran operasional' : 'Pengeluaran operasional staff dinonaktifkan', 'success');
  }

  function dangerCard() {
    return '<div class="card">' +
      '<div class="card-head"><div><div class="card-title">Data &amp; Reset</div><div class="card-sub">Kelola data demo aplikasi</div></div></div>' +
      '<div class="settings-section">' +
        '<div class="settings-row"><div><div class="settings-row-title">Reset Data Demo</div><div class="settings-row-desc">Kembalikan semua data ke kondisi awal</div></div>' +
        '<button class="btn btn-danger" onclick="resetDemo()">' + SF.icon('refresh') + ' Reset Data</button></div>' +
        '<p class="hint mt-16">' + SF.icon('info', 12) + ' Seluruh data tersimpan di LocalStorage browser Anda dan tidak dikirim ke server mana pun.</p>' +
      '</div>' +
    '</div>';
  }

  function render() {
    var s = SF.getSettings();
    return '' +
    '<div class="flex between wrap mb-16">' +
      '<div><h2 style="font-size:17px;font-weight:800">Pengaturan Admin</h2><div class="muted small">Kelola profil, tarif, template, dan preferensi</div></div>' +
      '<button class="btn btn-primary" onclick="saveSettings()">' + SF.icon('check') + ' Simpan Pengaturan</button>' +
    '</div>' +
    '<div class="grid grid-2">' + profileCard(s) + aiRateCard(s) + '</div>' +
    '<div class="grid grid-2 section-gap">' + notificationsCard(s) + appearanceCard(s) + '</div>' +
    '<div class="grid grid-2 section-gap">' + ratesCard(s) + usersCard() + '</div>' +
    '<div class="section-gap">' + operationalCard(s) + '</div>' +
    '<div class="section-gap">' + branchesCard() + '</div>' +
    '<div class="section-gap">' + waTemplatesCard(s) + '</div>' +
    '<div class="section-gap">' + dangerCard() + '</div>';
  }

  SF.registerView('settings', {
    title: 'Pengaturan',
    subtitle: 'Konfigurasi bisnis dan preferensi aplikasi',
    eyebrow: 'Konfigurasi',
    adminOnly: true,
    render: render
  });

  window.saveSettings = saveSettings;
  window.setThemeLive = setThemeLive;
  window.setAccentLive = setAccentLive;
  window.openWaTemplateModal = openWaTemplateModal;
  window.submitWaTemplate = submitWaTemplate;
  window.deleteWaTemplate = deleteWaTemplate;
  window.resetDemo = resetDemo;
  window.saveRoomRates = saveRoomRates;
  window.openStaffModal = openStaffModal;
  window.submitStaff = submitStaff;
  window.deleteStaff = deleteStaff;
  window.setAllowExpenses = setAllowExpenses;
  window.openBranchModal = openBranchModal;
  window.submitBranch = submitBranch;
  window.removeBranch = removeBranch;
})();
