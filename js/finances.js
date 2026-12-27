/* =========================================================
   StayFlow — Keuangan (Dashboard Owner)
   Rekap pendapatan, transaksi, filter, ekspor CSV, cetak laporan.
   Satu sumber data: stayflow_transactions (LocalStorage).
   ========================================================= */
(function () {
  'use strict';

  var SF = window.StayFlow;

  var f = { q: '', from: '', to: '', room: '', staff: '', method: '', status: '' };

  /* ---------- Pengeluaran Utilitas ---------- */
  var EXPENSE_CATEGORIES = [
    { id: 'listrik', label: 'Listrik' },
    { id: 'air', label: 'Air' },
    { id: 'internet', label: 'Internet / WiFi' },
    { id: 'gas', label: 'Gas' },
    { id: 'kebersihan', label: 'Kebersihan' },
    { id: 'perawatan', label: 'Perawatan fasilitas' },
    { id: 'lainnya', label: 'Operasional lainnya' }
  ];
  var UTILITY_IDS = { listrik: true, air: true, internet: true, gas: true };
  var ex = { q: '', category: '', from: '', to: '', editingId: null };

  function pad2(n) { return n < 10 ? '0' + n : '' + n; }

  function allTxns() {
    return SF.getTransactions().slice().sort(function (a, b) { return b.createdAt - a.createdAt; });
  }

  function sameDay(ts, d) {
    if (!ts) return false;
    var x = new Date(ts);
    return x.getDate() === d.getDate() && x.getMonth() === d.getMonth() && x.getFullYear() === d.getFullYear();
  }
  function isToday(ts) { return sameDay(ts, new Date()); }
  function isThisWeek(ts) {
    var d = new Date();
    var start = new Date(d.getFullYear(), d.getMonth(), d.getDate() - ((d.getDay() + 6) % 7));
    return ts >= start.getTime();
  }
  function isThisMonth(ts) {
    var d = new Date();
    return sameDay(ts, d) || (new Date(ts).getMonth() === d.getMonth() && new Date(ts).getFullYear() === d.getFullYear());
  }

  /* ---------- Perhitungan (uang diterima vs omzet) ---------- */
  function receivedIn(periodFn) {
    var sum = 0;
    allTxns().forEach(function (t) {
      (t.paidLog || []).forEach(function (p) { if (periodFn(p.at)) sum += (Number(p.amount) || 0); });
    });
    return sum;
  }
  function billedIn(periodFn) {
    var sum = 0;
    allTxns().forEach(function (t) { if (periodFn(t.createdAt)) sum += (Number(t.totalBilled) || 0); });
    return sum;
  }
  function extraIn(periodFn) {
    var sum = 0;
    allTxns().forEach(function (t) { if (t.checkOutAt && periodFn(t.checkOutAt)) sum += (Number(t.extraFees) || 0); });
    return sum;
  }
  function discountIn(periodFn) {
    var sum = 0;
    allTxns().forEach(function (t) { if (periodFn(t.createdAt)) sum += (Number(t.discount) || 0); });
    return sum;
  }

  /* ---------- Filter ---------- */
  function filteredTxns() {
    var q = f.q.toLowerCase();
    var from = f.from ? new Date(f.from + 'T00:00:00').getTime() : null;
    var to = f.to ? new Date(f.to + 'T23:59:59').getTime() : null;
    return allTxns().filter(function (t) {
      if (q) {
        var hay = ((t.id || '') + ' ' + (t.customerName || '') + ' ' + (t.staffName || '') + ' ' + (t.roomNumber || '')).toLowerCase();
        if (hay.indexOf(q) === -1) return false;
      }
      if (from !== null && t.createdAt < from) return false;
      if (to !== null && t.createdAt > to) return false;
      if (f.room && t.roomNumber !== f.room) return false;
      if (f.staff && t.staffName !== f.staff) return false;
      if (f.method && SF.methodLabel(t.paymentMethod) !== f.method) return false;
      if (f.status && t.paymentStatus !== f.status) return false;
      return true;
    });
  }

  function distinct(field) {
    var seen = {};
    var out = [];
    allTxns().forEach(function (t) {
      var v = t[field];
      if (v && !seen[v]) { seen[v] = true; out.push(v); }
    });
    return out.sort();
  }

  /* ---------- Statistik ---------- */
  function statCard(iconName, iconCls, value, label, sub) {
    return '<div class="stat-card">' +
      '<div class="stat-icon ' + iconCls + '">' + SF.icon(iconName, 22) + '</div>' +
      '<div class="stat-info"><div class="stat-value" style="font-size:18px">' + value + '</div>' +
      '<div class="stat-label">' + label + '</div>' +
      (sub ? '<div class="stat-trend">' + sub + '</div>' : '') + '</div></div>';
  }

  function adminStats() {
    var txns = allTxns();
    var lunas = txns.filter(function (t) { return t.paymentStatus === 'lunas'; }).length;
    var belum = txns.filter(function (t) { return t.status !== 'cancelled' && t.paymentStatus !== 'lunas'; }).length;
    var saldoBelum = txns.filter(function (t) { return t.status !== 'cancelled'; }).reduce(function (s, t) { return s + SF.txnSisa(t); }, 0);
    var totalRefund = SF.getRefunds().reduce(function (s, r) { return s + (Number(r.amount) || 0); }, 0);
    var netBulan = receivedIn(isThisMonth) - SF.getRefunds().reduce(function (s, r) { return isThisMonth(r.at) ? s + (Number(r.amount) || 0) : s; }, 0);
    var aktif = txns.filter(function (t) { return t.status === 'active'; }).length;
    return '<div class="grid grid-4">' +
      statCard('banknote', 'green', SF.fmtIDR(receivedIn(isToday)), 'Pendapatan Hari Ini', 'Omzet tagihan: ' + SF.fmtIDR(billedIn(isToday))) +
      statCard('banknote', 'green', SF.fmtIDR(receivedIn(isThisWeek)), 'Pendapatan Minggu Ini', 'Kas diterima 7 hari terakhir') +
      statCard('banknote', 'green', SF.fmtIDR(receivedIn(isThisMonth)), 'Pendapatan Bulan Ini', 'Kas diterima bulan berjalan') +
      statCard('banknote', 'purple', SF.fmtIDR(netBulan), 'Pendapatan Bersih', 'Diterima − refund (bulan ini)') +
      statCard('file', 'blue', txns.length, 'Total Transaksi', 'Aktif: ' + aktif) +
      statCard('checkCircle', 'green', lunas, 'Transaksi Lunas', 'Sudah dibayar penuh') +
      statCard('alert', 'red', belum, 'Belum Dibayar', 'Tunggakan berjalan') +
      statCard('alert', 'red', SF.fmtIDR(saldoBelum), 'Saldo Belum Dibayar', 'Total sisa tagihan') +
      statCard('banknote', 'amber', SF.fmtIDR(totalRefund), 'Total Refund', 'Seluruh pengembalian dana') +
      statCard('clock', 'amber', SF.fmtIDR(extraIn(isThisMonth)), 'Biaya Overtime', 'Bulan ini') +
      statCard('tag', 'purple', SF.fmtIDR(discountIn(isThisMonth)), 'Diskon Diberikan', 'Bulan ini') +
      statCard('bed', 'cyan', aktif, 'Transaksi Aktif', 'Sedang menginap') +
    '</div>';
  }

  /* ---------- Pengeluaran Utilitas: data & perhitungan ---------- */
  function expenses() {
    return SF.getExpenses().slice().sort(function (a, b) { return (b.createdAt || 0) - (a.createdAt || 0); });
  }
  function expenseLabel(id) {
    var c = EXPENSE_CATEGORIES.find(function (x) { return x.id === id; });
    return c ? c.label : (id || '-');
  }
  var EXPENSE_CATEGORY_ICONS = {
    listrik: 'bolt', air: 'droplet', internet: 'wifi', gas: 'fire',
    kebersihan: 'broom', perawatan: 'wrench', lainnya: 'file'
  };
  function expenseCategoryIcon(id) {
    return EXPENSE_CATEGORY_ICONS[id] || 'file';
  }
  function filteredExpenses() {
    var q = ex.q.toLowerCase();
    return expenses().filter(function (e) {
      if (q) {
        var hay = ((e.name || '') + ' ' + (e.note || '') + ' ' + expenseLabel(e.category)).toLowerCase();
        if (hay.indexOf(q) === -1) return false;
      }
      if (ex.category && e.category !== ex.category) return false;
      if (ex.from && e.date < ex.from) return false;
      if (ex.to && e.date > ex.to) return false;
      return true;
    });
  }
  function totalIncome() {
    var sum = 0;
    SF.getTransactions().forEach(function (t) {
      (t.paidLog || []).forEach(function (p) { sum += (Number(p.amount) || 0); });
    });
    return sum;
  }
  function totalExpense() {
    return expenses().reduce(function (s, e) { return s + (Number(e.amount) || 0); }, 0);
  }
  function totalUtilityExpense() {
    return expenses().filter(function (e) { return UTILITY_IDS[e.category]; })
      .reduce(function (s, e) { return s + (Number(e.amount) || 0); }, 0);
  }

  function summaryCards() {
    var income = totalIncome();
    var expense = totalExpense();
    var utility = totalUtilityExpense();
    var saldo = income - expense;
    function sc(iconName, iconCls, value, label, sub) {
      return '<div class="stat-card">' +
        '<div class="stat-icon ' + iconCls + '">' + SF.icon(iconName, 22) + '</div>' +
        '<div class="stat-info"><div class="stat-value" style="font-size:18px">' + value + '</div>' +
        '<div class="stat-label">' + label + '</div>' +
        (sub ? '<div class="stat-trend">' + sub + '</div>' : '') + '</div></div>';
    }
    return '<div class="section-eyebrow section-gap">Ringkasan Keuangan</div>' +
      '<div class="grid grid-4">' +
        sc('banknote', 'green', SF.fmtIDR(income), 'Total Pemasukan', 'Kas diterima dari pembayaran kamar') +
        sc('moneyTransfer', 'red', SF.fmtIDR(expense), 'Total Pengeluaran', expense ? expenseLabelSummary() : 'Belum ada pengeluaran') +
        sc('bolt', 'amber', SF.fmtIDR(utility), 'Pengeluaran Utilitas', 'Listrik, air, internet & gas') +
        sc('wallet', saldo >= 0 ? 'blue' : 'red', SF.fmtIDR(saldo), 'Saldo Bersih', saldo >= 0 ? 'Pemasukan − pengeluaran' : 'Pengeluaran melebihi pemasukan') +
      '</div>';
  }

  function expenseLabelSummary() {
    var list = EXPENSE_CATEGORIES.filter(function (c) {
      return expenses().some(function (e) { return e.category === c.id; });
    });
    return list.slice(0, 2).map(function (c) { return c.label; }).join(', ') + (list.length > 2 ? ', dll' : '');
  }

  function expenseFilterBar() {
    return '<div class="filter-bar">' +
      '<div class="search-box"><input class="input" id="exp-q" placeholder="Cari nama pengeluaran atau keterangan..." value="' + SF.esc(ex.q) + '" /></div>' +
      '<div><select class="select" id="exp-category"></select></div>' +
      '<div><input class="input" id="exp-from" type="date" value="' + SF.esc(ex.from) + '" /></div>' +
      '<div><input class="input" id="exp-to" type="date" value="' + SF.esc(ex.to) + '" /></div>' +
    '</div>';
  }

  function expenseTableRows() {
    var tbody = document.getElementById('exp-tbody');
    var count = document.getElementById('exp-count');
    var list = filteredExpenses();
    if (!tbody) return;
    if (!list.length) {
      tbody.innerHTML = '<tr><td colspan="6" class="muted" style="text-align:center;padding:22px">Tidak ada pengeluaran yang cocok dengan filter</td></tr>';
      if (count) count.textContent = '0 pengeluaran';
      return;
    }
    tbody.innerHTML = list.map(function (e) {
      return '<tr>' +
        '<td class="cell-main">' + SF.esc(e.name) + '<div class="cell-sub">' + SF.esc(e.note || '-') + '</div></td>' +
        '<td><span class="cat-badge"><span class="cat-icon">' + SF.icon(expenseCategoryIcon(e.category), 14) + '</span>' + SF.esc(expenseLabel(e.category)) + '</span></td>' +
        '<td>' + SF.esc(e.date) + '</td>' +
        '<td class="mono text-right" style="color:var(--red);font-weight:700">' + SF.fmtIDR(e.amount) + '</td>' +
        '<td>' + SF.esc(SF.methodLabel(e.method)) + '</td>' +
        '<td><div class="cell-actions">' +
          '<button class="btn btn-ghost btn-sm" onclick="openExpenseDetail(\'' + e.id + '\')" title="Lihat detail">' + SF.icon('eye', 14) + '</button>' +
          '<button class="btn btn-ghost btn-sm" onclick="openExpenseEdit(\'' + e.id + '\')" title="Edit">' + SF.icon('edit', 14) + '</button>' +
          '<button class="btn btn-danger-soft btn-sm" onclick="deleteExpense(\'' + e.id + '\')" title="Hapus">' + SF.icon('trash', 14) + '</button>' +
        '</div></td>' +
      '</tr>';
    }).join('');
    var sum = list.reduce(function (s, e) { return s + (Number(e.amount) || 0); }, 0);
    if (count) count.textContent = list.length + ' pengeluaran · Total ' + SF.fmtIDR(sum);
  }

  function expenseSection() {
    return '<div class="section-eyebrow section-gap">Pengeluaran Utilitas</div>' +
      '<div class="flex between wrap mb-16">' +
        '<div><h2 style="font-size:17px;font-weight:800">Pencatatan Pengeluaran</h2><div class="muted small">Catat tagihan listrik, air, internet, gas, dan operasional lainnya</div></div>' +
        '<button class="btn btn-primary" onclick="openExpenseAdd()">' + SF.icon('plus') + ' Tambah Pengeluaran</button>' +
      '</div>' +
      '<div class="card">' +
        '<div class="card-head"><div><div class="card-title">Riwayat Pengeluaran</div><div class="card-sub">Data tersimpan otomatis di LocalStorage</div></div></div>' +
        '<div class="card-body no-pad">' +
          '<div style="padding:14px 20px 0">' + expenseFilterBar() + '</div>' +
          '<div class="table-wrap"><table class="table"><thead><tr>' +
            '<th>Nama Pengeluaran</th><th>Kategori</th><th>Tanggal</th><th>Nominal</th><th>Metode</th><th>Aksi</th>' +
          '</tr></thead><tbody id="exp-tbody"></tbody></table></div>' +
          '<div class="small muted" id="exp-count" style="padding:10px 20px"></div>' +
        '</div>' +
      '</div>';
  }

  /* ---------- Pengeluaran Utilitas: CRUD ---------- */
  function expenseFormBody(e) {
    var catOptions = EXPENSE_CATEGORIES.map(function (c) {
      return '<option value="' + c.id + '"' + (e && e.category === c.id ? ' selected' : '') + '>' + c.label + '</option>';
    }).join('');
    var methodOptions = SF.PAYMENT_METHODS.map(function (m) {
      return '<option value="' + m.id + '"' + (e && e.method === m.id ? ' selected' : '') + '>' + m.label + '</option>';
    }).join('');
    var today = new Date();
    var todayISO = today.getFullYear() + '-' + pad2(today.getMonth() + 1) + '-' + pad2(today.getDate());
    return '' +
      '<div class="field"><label class="label">Nama Pengeluaran <span class="req">*</span></label>' +
      '<input class="input" id="xp-name" placeholder="Contoh: Tagihan Listrik PLN" value="' + SF.esc(e ? e.name : '') + '" /></div>' +
      '<div class="form-row">' +
        '<div class="field"><label class="label">Kategori <span class="req">*</span></label><select class="select" id="xp-category">' + catOptions + '</select></div>' +
        '<div class="field"><label class="label">Nominal (Rupiah) <span class="req">*</span></label>' +
        '<input class="input" id="xp-amount" type="number" min="0" step="1000" placeholder="Contoh: 500000" value="' + (e ? (Number(e.amount) || '') : '') + '" /></div>' +
      '</div>' +
      '<div class="form-row">' +
        '<div class="field"><label class="label">Tanggal <span class="req">*</span></label><input class="input" id="xp-date" type="date" value="' + SF.esc(e ? e.date : todayISO) + '" /></div>' +
        '<div class="field"><label class="label">Metode Pembayaran</label><select class="select" id="xp-method">' + methodOptions + '</select></div>' +
      '</div>' +
      '<div class="field"><label class="label">Keterangan</label>' +
      '<textarea class="textarea" id="xp-note" rows="2" placeholder="Keterangan tambahan (opsional)">' + SF.esc(e ? (e.note || '') : '') + '</textarea></div>';
  }

  function openExpenseAdd() {
    ex.editingId = null;
    SF.openModal({
      title: 'Tambah Pengeluaran',
      body: expenseFormBody(null),
      footer:
        '<button class="btn btn-ghost" onclick="StayFlow.closeModal()">Batal</button>' +
        '<button class="btn btn-primary" onclick="submitExpense()">' + SF.icon('check') + ' Simpan Pengeluaran</button>'
    });
  }

  function openExpenseEdit(id) {
    var e = expenses().find(function (x) { return x.id === id; });
    if (!e) return;
    ex.editingId = id;
    SF.openModal({
      title: 'Edit Pengeluaran',
      body: expenseFormBody(e),
      footer:
        '<button class="btn btn-ghost" onclick="StayFlow.closeModal()">Batal</button>' +
        '<button class="btn btn-primary" onclick="submitExpense()">' + SF.icon('check') + ' Simpan Perubahan</button>'
    });
  }

  function submitExpense() {
    var name = (document.getElementById('xp-name').value || '').trim();
    var category = document.getElementById('xp-category').value;
    var amount = Math.round(parseFloat(document.getElementById('xp-amount').value) || 0);
    var date = document.getElementById('xp-date').value;
    var method = document.getElementById('xp-method').value;
    var note = (document.getElementById('xp-note').value || '').trim();
    if (!name) { SF.toast('Nama pengeluaran wajib diisi', 'error'); return; }
    if (!amount || amount <= 0) { SF.toast('Nominal pengeluaran tidak valid', 'error'); return; }
    if (!date) { SF.toast('Tanggal pengeluaran wajib diisi', 'error'); return; }

    if (ex.editingId) {
      SF.setExpenses(SF.getExpenses().map(function (x) {
        return x.id === ex.editingId ? Object.assign({}, x, { name: name, category: category, amount: amount, date: date, method: method, note: note }) : x;
      }));
      SF.toast('Pengeluaran diperbarui', 'success');
    } else {
      var now = Date.now();
      SF.setExpenses(SF.getExpenses().concat([{
        id: SF.uid('exp'), name: name, category: category, amount: amount,
        date: date, method: method, note: note, createdAt: now
      }]));
      SF.toast('Pengeluaran "' + name + '" dicatat', 'success');
    }
    ex.editingId = null;
    SF.closeModal();
    SF.refresh();
  }

  function openExpenseDetail(id) {
    var e = expenses().find(function (x) { return x.id === id; });
    if (!e) return;
    SF.openModal({
      title: 'Detail Pengeluaran',
      body:
        '<div class="field-static"><span class="fs-label">Nama</span><span class="fs-value">' + SF.esc(e.name) + '</span></div>' +
        '<div class="field-static"><span class="fs-label">Kategori</span><span class="fs-value">' + SF.esc(expenseLabel(e.category)) + '</span></div>' +
        '<div class="field-static"><span class="fs-label">Nominal</span><span class="fs-value" style="color:var(--red)">' + SF.fmtIDR(e.amount) + '</span></div>' +
        '<div class="field-static"><span class="fs-label">Tanggal</span><span class="fs-value">' + SF.esc(e.date) + '</span></div>' +
        '<div class="field-static"><span class="fs-label">Metode Pembayaran</span><span class="fs-value">' + SF.esc(SF.methodLabel(e.method)) + '</span></div>' +
        '<div class="field-static"><span class="fs-label">Keterangan</span><span class="fs-value small">' + SF.esc(e.note || '-') + '</span></div>',
      footer:
        '<button class="btn btn-ghost" onclick="StayFlow.closeModal()">Tutup</button>' +
        '<button class="btn btn-primary" onclick="StayFlow.closeModal();openExpenseEdit(\'' + e.id + '\')">' + SF.icon('edit', 14) + ' Edit</button>'
    });
  }

  function deleteExpense(id) {
    var e = expenses().find(function (x) { return x.id === id; });
    if (!e) return;
    SF.confirmDialog('Hapus pengeluaran "' + e.name + '" (' + SF.fmtIDR(e.amount) + ')? Ringkasan keuangan akan diperbarui otomatis.', function () {
      SF.setExpenses(SF.getExpenses().filter(function (x) { return x.id !== id; }));
      SF.toast('Pengeluaran dihapus', 'success');
      SF.refresh();
    });
  }

  function methodBreakdown() {
    var data = SF.PAYMENT_METHODS.map(function (m) {
      var amount = 0, count = 0;
      allTxns().forEach(function (t) {
        (t.paidLog || []).forEach(function (p) {
          if (p.method === m.id) { amount += (Number(p.amount) || 0); count++; }
        });
      });
      return { id: m.id, label: m.label, amount: amount, count: count };
    });
    var max = Math.max.apply(null, data.map(function (d) { return d.amount; }).concat([1]));

    return '<div class="card">' +
      '<div class="card-head"><div><div class="card-title">Pendapatan per Metode Pembayaran</div><div class="card-sub">Uang yang benar-benar diterima (bukan omzet/tagihan)</div></div></div>' +
      '<div class="card-body">' +
        data.map(function (d) {
          return '<div class="pay-row">' +
            '<span class="pay-name">' + SF.esc(d.label) + '</span>' +
            '<div class="bar-track"><div class="bar-fill" style="width:' + Math.round((d.amount / max) * 100) + '%"></div></div>' +
            '<span class="pay-count">' + d.count + 'x</span>' +
            '<span class="pay-amount">' + SF.fmtIDR(d.amount) + '</span>' +
          '</div>';
        }).join('') +
      '</div>' +
    '</div>';
  }

  function staffActivity() {
    var list = SF.getActivity().filter(function (a) {
      return a.staff && ['checkin', 'checkout', 'room', 'cleaning', 'payment', 'shift', 'booking'].indexOf(a.type) !== -1;
    }).slice(0, 8);
    var items = list.length ? list.map(function (a) {
      return '<div class="activity-item"><span class="activity-dot" style="background:' + (a.type === 'checkin' ? 'var(--green)' : a.type === 'checkout' ? 'var(--primary)' : 'var(--muted)') + '"></span>' +
        '<div><div class="activity-text">' + SF.esc(a.text) + '</div>' +
        '<div class="activity-time">' + SF.timeAgo(a.time) + ' · ' + SF.esc(a.staff) + '</div></div></div>';
    }).join('') : '<div class="empty"><div class="empty-icon">' + SF.icon('users') + '</div><div class="empty-title">Belum ada aktivitas staff</div></div>';
    return '<div class="card">' +
      '<div class="card-head"><div><div class="card-title">Aktivitas Operasional Staff</div><div class="card-sub">Jejak aksi staff terbaru</div></div></div>' +
      '<div class="card-body" style="padding-top:8px;padding-bottom:8px">' + items + '</div>' +
    '</div>';
  }

  /* ---------- Tabel transaksi ---------- */
  function tableRows() {
    var list = filteredTxns();
    var tbody = document.getElementById('fin-tbody');
    var count = document.getElementById('fin-count');
    if (!tbody) return;
    if (!list.length) {
      tbody.innerHTML = '<tr><td colspan="10" class="muted" style="text-align:center;padding:22px">Tidak ada transaksi yang cocok dengan filter</td></tr>';
      if (count) count.textContent = '0 transaksi';
      return;
    }
    tbody.innerHTML = list.map(function (t) {
      var status = SF.PAYMENT_STATUS[t.paymentStatus] || SF.PAYMENT_STATUS.belum_dibayar;
      var ot = (Number(t.extraFees) || 0) > 0 ? ' <span class="ot-note">+OT ' + SF.fmtIDR(t.extraFees) + '</span>' : '';
      var gf = (Number(t.guestFee) || 0) > 0 ? ' <span class="ot-note">+Tamu ' + SF.fmtIDR(t.guestFee) + '</span>' : '';
      var actions = '<button class="btn btn-ghost btn-sm" onclick="printReceipt(\'' + t.id + '\')" title="Cetak struk">' + SF.icon('printer', 14) + '</button>';
      if (SF.isAdmin()) {
        actions += '<button class="btn btn-danger-soft btn-sm" onclick="deleteTransaction(\'' + t.id + '\')" title="Hapus transaksi">' + SF.icon('trash', 14) + '</button>';
      }
      return '<tr>' +
        '<td class="mono small">' + SF.esc(t.id) + '</td>' +
        '<td>' + SF.fmtDate(t.createdAt) + '<div class="cell-sub">' + SF.fmtTime(t.createdAt) + '</div></td>' +
        '<td class="cell-main">Kamar ' + SF.esc(t.roomNumber) + '</td>' +
        '<td>' + SF.esc(t.customerName) + '</td>' +
        '<td>' + SF.esc(t.staffName) + '</td>' +
        '<td class="mono text-right">' + SF.fmtIDR(t.totalBilled) + ot + gf + '</td>' +
        '<td class="mono text-right">' + SF.fmtIDR(t.amountPaid || 0) + '</td>' +
        '<td><span class="badge badge-gray">' + SF.esc(SF.methodLabel(t.paymentMethod)) + '</span></td>' +
        '<td><span class="badge ' + status.cls + '"><span class="dot"></span>' + status.label + '</span>' +
        (t.status === 'active' ? '<div class="cell-sub">sedang menginap</div>' : '') + '</td>' +
        '<td><div class="cell-actions">' + actions + '</div></td>' +
      '</tr>';
    }).join('');
    var sumBilled = list.reduce(function (s, t) { return s + (Number(t.totalBilled) || 0); }, 0);
    var sumPaid = list.reduce(function (s, t) { return s + (Number(t.amountPaid) || 0); }, 0);
    if (count) count.textContent = list.length + ' transaksi · Tagihan ' + SF.fmtIDR(sumBilled) + ' · Diterima ' + SF.fmtIDR(sumPaid);
  }

  function applyFilters() {
    tableRows();
  }

  function populateSelect(id, values, allLabel) {
    var el = document.getElementById(id);
    if (!el) return;
    var cur = f[id.replace('fin-', '')];
    el.innerHTML = '<option value="">' + allLabel + '</option>' + values.map(function (v) {
      return '<option value="' + SF.esc(v) + '"' + (cur === v ? ' selected' : '') + '>' + SF.esc(v) + '</option>';
    }).join('');
  }

  /* ---------- Ekspor & cetak ---------- */
  function exportFinancesCSV() {
    var list = filteredTxns();
    if (!list.length) { SF.toast('Tidak ada transaksi untuk diekspor', 'warning'); return; }
    var head = ['ID Transaksi', 'Tanggal', 'Nomor Kamar', 'Pelanggan', 'Staff', 'Check-in', 'Estimasi Check-out', 'Check-out Aktual', 'Durasi (jam)', 'Harga/Jam', 'Jumlah Tamu', 'Tamu Kedua', 'Biaya Tamu Tambahan', 'Biaya Tambahan', 'Diskon', 'Total Tagihan', 'Sudah Dibayar', 'Metode', 'Status Pembayaran', 'Status Transaksi'];
    var c = function (v) { v = (v === null || v === undefined) ? '' : String(v); return '"' + v.replace(/"/g, '""') + '"'; };
    var lines = [head.map(c).join(',')];
    list.forEach(function (t) {
      lines.push([
        c(t.id), c(SF.fmtDate(t.createdAt)), c(t.roomNumber), c(t.customerName), c(t.staffName),
        c(SF.fmtDateTime(t.checkInAt)), c(SF.fmtDateTime(t.estimatedCheckOutAt)), c(t.checkOutAt ? SF.fmtDateTime(t.checkOutAt) : ''),
        c(t.actualHours !== null && t.actualHours !== undefined ? t.actualHours : t.durationHours), c(t.pricePerHour),
        c(t.guestCount || 1), c(t.guest2Name || ''), c(t.guestFee || 0), c(t.extraFees), c(t.discount), c(t.totalBilled), c(t.amountPaid),
        c(SF.methodLabel(t.paymentMethod)), c((SF.PAYMENT_STATUS[t.paymentStatus] || {}).label || t.paymentStatus), c(t.status)
      ].join(','));
    });
    var blob = new Blob(['\uFEFF' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = 'stayflow-transaksi-' + new Date().toISOString().slice(0, 10) + '.csv';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    SF.toast('Laporan CSV berhasil diunduh', 'success');
  }

  function printFinanceReport() {
    var list = filteredTxns();
    if (!list.length) { SF.toast('Tidak ada transaksi untuk dicetak', 'warning'); return; }
    var sumBilled = list.reduce(function (s, t) { return s + (Number(t.totalBilled) || 0); }, 0);
    var sumPaid = list.reduce(function (s, t) { return s + (Number(t.amountPaid) || 0); }, 0);
    var rows = list.map(function (t) {
      var status = (SF.PAYMENT_STATUS[t.paymentStatus] || {}).label || t.paymentStatus;
      return '<tr><td>' + SF.esc(t.id) + '</td><td>' + SF.esc(SF.fmtDate(t.createdAt)) + '</td><td>Kamar ' + SF.esc(t.roomNumber) + '</td>' +
        '<td>' + SF.esc(t.customerName) + '</td><td>' + SF.esc(t.staffName) + '</td>' +
        '<td align="right">' + SF.esc(SF.fmtIDR(t.totalBilled)) + '</td><td align="right">' + SF.esc(SF.fmtIDR(t.amountPaid)) + '</td>' +
        '<td>' + SF.esc(SF.methodLabel(t.paymentMethod)) + '</td><td>' + SF.esc(status) + '</td></tr>';
    }).join('');
    var html = '<!DOCTYPE html><html lang="id"><head><meta charset="UTF-8"><title>Laporan Transaksi StayFlow</title><style>' +
      'body{font-family:"Segoe UI",Arial,sans-serif;color:#1b2530;padding:26px}' +
      'h1{font-size:18px;margin:0 0 2px}h2{font-size:13px;color:#666;font-weight:500;margin:0 0 14px}' +
      'table{width:100%;border-collapse:collapse;font-size:12px}' +
      'th,td{border:1px solid #d5dae3;padding:6px 8px;text-align:left}' +
      'th{background:#eef2f5;font-size:11px;text-transform:uppercase}' +
      '.sum{margin-top:12px;font-size:13px}' +
      '</style></head><body>' +
      '<h1>Laporan Transaksi — StayFlow</h1>' +
      '<h2>Dicetak ' + SF.fmtDateTime(Date.now()) + ' · ' + list.length + ' transaksi</h2>' +
      '<table><thead><tr><th>ID</th><th>Tanggal</th><th>Kamar</th><th>Pelanggan</th><th>Staff</th><th>Tagihan</th><th>Diterima</th><th>Metode</th><th>Status</th></tr></thead><tbody>' + rows + '</tbody></table>' +
      '<div class="sum"><strong>Total Tagihan:</strong> ' + SF.esc(SF.fmtIDR(sumBilled)) + ' &nbsp;·&nbsp; <strong>Total Diterima:</strong> ' + SF.esc(SF.fmtIDR(sumPaid)) + '</div>' +
      '<script>window.onload=function(){window.print();}<\/script></body></html>';
    var win = window.open('', '_blank', 'width=900,height=700');
    if (!win) { SF.toast('Pop-up diblokir browser. Izinkan pop-up lalu coba lagi.', 'warning'); return; }
    win.document.write(html);
    win.document.close();
  }

  function deleteTransaction(id) {
    if (!SF.isAdmin()) { SF.toast('Hanya Admin yang dapat menghapus transaksi', 'error'); return; }
    var t = SF.getTransactions().find(function (x) { return x.id === id; });
    if (!t) return;
    if (t.status === 'active') { SF.toast('Transaksi aktif tidak dapat dihapus. Selesaikan check-out dulu.', 'warning'); return; }
    SF.confirmDialog('Hapus transaksi ' + t.id + ' (' + t.customerName + ')? Data keuangan akan berubah.', function () {
      SF.setTransactions(SF.getTransactions().filter(function (x) { return x.id !== id; }));
      SF.toast('Transaksi ' + id + ' dihapus', 'success');
      SF.refresh();
    });
  }

  /* ---------- Rekap Staff (Owner) ---------- */
  function staffRecapCard() {
    var map = {};
    SF.getTransactions().forEach(function (t) {
      var name = t.staffName || '-';
      if (!map[name]) map[name] = { name: name, count: 0, billed: 0, received: 0 };
      map[name].count += 1;
      map[name].billed += (Number(t.totalBilled) || 0);
      map[name].received += (Number(t.amountPaid) || 0);
    });
    var rows = Object.keys(map).map(function (k) {
      var r = map[k];
      return '<tr><td class="cell-main">' + SF.esc(r.name) + '</td>' +
        '<td>' + r.count + '</td>' +
        '<td class="mono text-right">' + SF.fmtIDR(r.billed) + '</td>' +
        '<td class="mono text-right" style="color:var(--green);font-weight:700">' + SF.fmtIDR(r.received) + '</td></tr>';
    }).join('');
    return '<div class="card">' +
      '<div class="card-head"><div><div class="card-title">Rekap per Staff</div><div class="card-sub">Transaksi & pembayaran setiap staff</div></div></div>' +
      '<div class="table-wrap"><table class="table"><thead><tr><th>Staff</th><th>Transaksi</th><th>Total Tagihan</th><th>Pembayaran Diterima</th></tr></thead><tbody>' + rows + '</tbody></table></div>' +
    '</div>';
  }

  function shiftRecapCard() {
    var list = SF.getShifts().slice().sort(function (a, b) { return b.openedAt - a.openedAt; }).slice(0, 6);
    var meta = { aktif: ['badge-green', 'Shift Aktif'], menunggu: ['badge-amber', 'Menunggu Pemeriksaan'], selesai: ['badge-blue', 'Shift Selesai'] };
    var rows = list.length ? list.map(function (s) {
      var m = meta[s.status] || meta.menunggu;
      return '<tr><td class="cell-main">' + SF.esc(s.staffName) + '</td>' +
        '<td>' + SF.fmtDateTime(s.openedAt) + '</td>' +
        '<td class="mono text-right">' + (s.actualCash !== null ? SF.fmtIDR(s.actualCash) : '-') + '</td>' +
        '<td class="mono text-right" style="color:' + ((s.diff || 0) !== 0 ? 'var(--amber)' : 'var(--green)') + ';font-weight:700">' + (s.diff !== null ? SF.fmtIDR(s.diff) : '-') + '</td>' +
        '<td><span class="badge ' + m[0] + '"><span class="dot"></span>' + m[1] + '</span></td>' +
        '<td><button class="btn btn-ghost btn-sm" onclick="StayFlow.navigate(\'cash\')">' + SF.icon('eye', 14) + ' Detail</button></td>' +
      '</tr>';
    }).join('') : '<tr><td colspan="6" class="muted" style="text-align:center;padding:20px">Belum ada laporan shift</td></tr>';
    return '<div class="card">' +
      '<div class="card-head"><div><div class="card-title">Laporan Kas Shift</div><div class="card-sub">Saldo, kas aktual & selisih per staff</div></div>' +
      '<button class="btn btn-soft btn-sm" onclick="StayFlow.navigate(\'cash\')">' + SF.icon('banknote', 14) + ' Semua Laporan</button></div>' +
      '<div class="table-wrap"><table class="table"><thead><tr><th>Staff</th><th>Dibuka</th><th>Kas Aktual</th><th>Selisih</th><th>Status</th><th></th></tr></thead><tbody>' + rows + '</tbody></table></div>' +
    '</div>';
  }

  function bookingRecapCard() {
    var list = SF.getBookings();
    var totals = list.reduce(function (a, b) {
      SF.bookingTxns(b.id).filter(function (t) { return t.status !== 'cancelled'; }).forEach(function (t) {
        a.billed += (Number(t.totalBilled) || 0);
        a.paid += (Number(t.amountPaid) || 0);
        a.rooms += 1;
      });
      return a;
    }, { billed: 0, paid: 0, rooms: 0 });
    var groupPay = SF.getPayments().filter(function (p) { return p.allocations && p.allocations.length > 1; }).length;
    var refunds = SF.getRefunds().reduce(function (s, r) { return s + (Number(r.amount) || 0); }, 0);
    return '<div class="card">' +
      '<div class="card-head"><div><div class="card-title">Reservasi Grup</div><div class="card-sub">Ringkasan pemesanan multi kamar</div></div>' +
      '<button class="btn btn-soft btn-sm" onclick="StayFlow.navigate(\'rooms\');setRoomTab(\'reservasi\')">' + SF.icon('calendarCheck', 14) + ' Buka Reservasi</button></div>' +
      '<div class="card-body" style="padding-top:6px;padding-bottom:6px">' +
        '<div class="settings-row"><div class="settings-row-title">Jumlah reservasi</div><strong>' + list.length + '</strong></div>' +
        '<div class="settings-row"><div class="settings-row-title">Kamar dipesan</div><strong>' + totals.rooms + '</strong></div>' +
        '<div class="settings-row"><div class="settings-row-title">Total tagihan</div><strong>' + SF.fmtIDR(totals.billed) + '</strong></div>' +
        '<div class="settings-row"><div class="settings-row-title">Total diterima</div><strong style="color:var(--green)">' + SF.fmtIDR(totals.paid) + '</strong></div>' +
        '<div class="settings-row"><div class="settings-row-title">Total refund</div><strong style="color:var(--red)">' + SF.fmtIDR(refunds) + '</strong></div>' +
        '<div class="settings-row"><div class="settings-row-title">Pembayaran gabungan</div><strong>' + groupPay + 'x</strong></div>' +
        '<div class="settings-row"><div class="settings-row-title">Sisa pembayaran</div><strong style="color:var(--amber)">' + SF.fmtIDR(totals.billed - totals.paid) + '</strong></div>' +
      '</div>' +
    '</div>';
  }

  function housekeepingRecapCard() {
    var entries = [];
    SF.getRooms().forEach(function (r) {
      (r.cleaningHistory || []).forEach(function (h) {
        entries.push({ room: r.number, by: h.cleanedBy, startedAt: h.startedAt, finishedAt: h.finishedAt, minutes: h.minutes });
      });
    });
    entries.sort(function (a, b) { return b.finishedAt - a.finishedAt; });
    var rows = entries.slice(0, 6).map(function (h) {
      return '<tr><td class="cell-main">Kamar ' + SF.esc(h.room) + '</td>' +
        '<td>' + SF.esc(h.by) + '</td>' +
        '<td>' + SF.fmtDateTime(h.startedAt) + '</td>' +
        '<td>' + SF.fmtDateTime(h.finishedAt) + '</td>' +
        '<td>' + h.minutes + ' mnt</td></tr>';
    }).join('') || '<tr><td colspan="5" class="muted" style="text-align:center;padding:20px">Belum ada riwayat housekeeping</td></tr>';
    return '<div class="card">' +
      '<div class="card-head"><div><div class="card-title">Laporan Housekeeping</div><div class="card-sub">Kamar yang selesai dibersihkan</div></div></div>' +
      '<div class="table-wrap"><table class="table"><thead><tr><th>Kamar</th><th>Oleh</th><th>Mulai</th><th>Selesai</th><th>Durasi</th></tr></thead><tbody>' + rows + '</tbody></table></div>' +
    '</div>';
  }

  /* ---------- Render ---------- */
  function filterBar() {
    var rooms = distinct('roomNumber');
    var staff = distinct('staffName');
    var methods = SF.PAYMENT_METHODS.map(function (m) { return m.label; });
    return '<div class="filter-bar">' +
      '<div class="search-box"><input class="input" id="fin-q" placeholder="Cari ID, pelanggan, staff, atau kamar..." value="' + SF.esc(f.q) + '" /></div>' +
      '<div><input class="input" id="fin-from" type="date" value="' + SF.esc(f.from) + '" /></div>' +
      '<div><input class="input" id="fin-to" type="date" value="' + SF.esc(f.to) + '" /></div>' +
      '<div><select class="select" id="fin-room"></select></div>' +
      '<div><select class="select" id="fin-staff"></select></div>' +
      '<div><select class="select" id="fin-method"></select></div>' +
      '<div><select class="select" id="fin-status"></select></div>' +
    '</div>';
  }

  function tableCard() {
    return '<div class="card">' +
      '<div class="card-head">' +
        '<div><div class="card-title">Riwayat Transaksi</div><div class="card-sub">' + (SF.isAdmin() ? 'Seluruh transaksi (otomatis dari check-in/out)' : 'Transaksi operasional') + '</div></div>' +
        (SF.isAdmin()
          ? '<div class="flex wrap">' +
            '<button class="btn btn-ghost btn-sm" onclick="exportFinancesCSV()">' + SF.icon('download', 14) + ' Ekspor CSV</button>' +
            '<button class="btn btn-ghost btn-sm" onclick="printFinanceReport()">' + SF.icon('printer', 14) + ' Cetak Laporan</button>' +
          '</div>' : '') +
      '</div>' +
      '<div class="card-body no-pad">' +
        '<div style="padding:14px 20px 0">' + filterBar() + '</div>' +
        '<div class="table-wrap"><table class="table"><thead><tr>' +
          '<th>ID</th><th>Tanggal</th><th>Kamar</th><th>Pelanggan</th><th>Staff</th><th>Tagihan</th><th>Diterima</th><th>Metode</th><th>Status</th><th>Aksi</th>' +
        '</tr></thead><tbody id="fin-tbody"></tbody></table></div>' +
        '<div class="small muted" id="fin-count" style="padding:10px 20px"></div>' +
      '</div>' +
    '</div>';
  }

  function render() {
    var staffNotice = SF.isAdmin() ? '' :
      '<div class="warning-box mb-16">' + SF.icon('info') + '<div>Mode Staff: Anda melihat transaksi operasional dan dapat mencetak struk. Ringkasan pendapatan &amp; laporan keuangan hanya untuk Admin/Owner.</div></div>';
    return '' +
    '<div class="flex between wrap mb-16">' +
      '<div><h2 style="font-size:17px;font-weight:800">' + (SF.isAdmin() ? 'Rekap Keuangan (Owner)' : 'Transaksi Operasional') + '</h2>' +
      '<div class="muted small">' + (SF.isAdmin() ? 'Pendapatan, transaksi, dan laporan otomatis' : 'Riwayat transaksi yang Anda layani') + '</div></div>' +
    '</div>' +
    staffNotice +
    (SF.isAdmin() ? '<div class="warning-box mb-16" style="max-width:760px">' + SF.icon('info') + '<div>Data keuangan ini berasal dari <strong>simulasi pembayaran (LocalStorage)</strong> — bukan laporan terverifikasi bank/payment gateway. Struktur siap dihubungkan ke gateway sungguhan.</div></div>' : '') +
    (SF.isAdmin() ? summaryCards() : '') +
    (SF.isAdmin() ? expenseSection() : '') +
    (SF.isAdmin() ? adminStats() : '') +
    (SF.isAdmin() ? '<div class="grid grid-sidebar section-gap">' + methodBreakdown() + staffActivity() + '</div>' : '') +
    (SF.isAdmin() ? '<div class="grid grid-2 section-gap">' + staffRecapCard() + shiftRecapCard() + '</div>' : '') +
    (SF.isAdmin() ? '<div class="grid grid-2 section-gap">' + bookingRecapCard() + housekeepingRecapCard() + '</div>' : '') +
    '<div class="section-gap">' + tableCard() + '</div>';
  }

  function afterRender() {
    populateSelect('fin-room', distinct('roomNumber'), 'Semua Kamar');
    populateSelect('fin-staff', distinct('staffName'), 'Semua Staff');
    populateSelect('fin-method', SF.PAYMENT_METHODS.map(function (m) { return m.label; }), 'Semua Metode');
    var stEl = document.getElementById('fin-status');
    if (stEl) {
      stEl.innerHTML = '<option value="">Semua Status</option>' +
        '<option value="lunas"' + (f.status === 'lunas' ? ' selected' : '') + '>Lunas</option>' +
        '<option value="belum_dibayar"' + (f.status === 'belum_dibayar' ? ' selected' : '') + '>Belum Dibayar</option>';
    }
    var bind = function (id, key) {
      var el = document.getElementById(id);
      if (!el) return;
      el.addEventListener('input', function () {
        f[key] = el.value;
        if (id === 'fin-q') f.q = el.value;
        applyFilters();
      });
    };
    bind('fin-q', 'q');
    bind('fin-from', 'from');
    bind('fin-to', 'to');
    var bindSel = function (id, key) {
      var el = document.getElementById(id);
      if (el) el.addEventListener('change', function () { f[key] = el.value; applyFilters(); });
    };
    bindSel('fin-room', 'room');
    bindSel('fin-staff', 'staff');
    bindSel('fin-method', 'method');
    bindSel('fin-status', 'status');
    tableRows();

    // Pengeluaran utilitas: kategori, filter, dan tabel
    var expCatEl = document.getElementById('exp-category');
    if (expCatEl) {
      expCatEl.innerHTML = '<option value="">Semua Kategori</option>' + EXPENSE_CATEGORIES.map(function (c) {
        return '<option value="' + c.id + '"' + (ex.category === c.id ? ' selected' : '') + '>' + c.label + '</option>';
      }).join('');
      expCatEl.addEventListener('change', function () { ex.category = expCatEl.value; expenseTableRows(); });
    }
    var bindExp = function (id, key) {
      var el = document.getElementById(id);
      if (!el) return;
      el.addEventListener('input', function () { ex[key] = el.value; expenseTableRows(); });
    };
    bindExp('exp-q', 'q');
    bindExp('exp-from', 'from');
    bindExp('exp-to', 'to');
    expenseTableRows();
  }

  SF.registerView('finances', {
    title: 'Keuangan',
    subtitle: 'Rekap transaksi & pendapatan',
    eyebrow: 'Laporan Keuangan',
    staffBlocked: true,
    render: render,
    afterRender: afterRender
  });

  window.applyFilters = applyFilters;
  window.exportFinancesCSV = exportFinancesCSV;
  window.printFinanceReport = printFinanceReport;
  window.deleteTransaction = deleteTransaction;
  window.openExpenseAdd = openExpenseAdd;
  window.openExpenseEdit = openExpenseEdit;
  window.submitExpense = submitExpense;
  window.openExpenseDetail = openExpenseDetail;
  window.deleteExpense = deleteExpense;
})();
