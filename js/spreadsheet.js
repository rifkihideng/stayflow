/* =========================================================
   StayFlow — Integrasi (Website, WhatsApp, Spreadsheet)
   Hubungan antar sistem, tabel data kamar, ekspor CSV,
   simulasi sinkronisasi. Siap dihubungkan ke Google Sheets API.
   ========================================================= */
(function () {
  'use strict';

  var SF = window.StayFlow;
  var syncing = false;

  function statusLabel(status) {
    var s = window.ROOM_STATUS[status] || window.ROOM_STATUS.available;
    return s.label;
  }

  /* ---------- Koneksi layanan ---------- */
  function connectionCard(iconName, iconCls, name, status, desc, badgeCls) {
    return '<div class="integration-card">' +
      '<div class="integration-head">' +
        '<div class="integration-logo ' + iconCls + '">' + SF.icon(iconName, 22) + '</div>' +
        '<div style="flex:1"><div class="integration-name">' + name + '</div><div class="integration-desc">' + desc + '</div></div>' +
        '<span class="badge ' + badgeCls + '"><span class="dot"></span>' + status + '</span>' +
      '</div>' +
    '</div>';
  }

  function diagram() {
    return '<div class="diagram">' +
      '<div class="diagram-node"><div class="dn-icon">' + SF.icon('message', 21) + '</div><div class="dn-name">WhatsApp</div><div class="dn-status">Simulasi lokal</div></div>' +
      '<div class="diagram-arrow">⇄</div>' +
      '<div class="diagram-node"><div class="dn-icon" style="background:var(--green-bg);color:var(--green)">' + SF.icon('file', 21) + '</div><div class="dn-name">Spreadsheet</div><div class="dn-status">CSV &amp; simulasi</div></div>' +
      '<div class="diagram-arrow">⇄</div>' +
      '<div class="diagram-node"><div class="dn-icon" style="background:var(--amber-bg);color:var(--amber)">' + SF.icon('building', 21) + '</div><div class="dn-name">Website / Data Kamar</div><div class="dn-status">Tersimpan lokal</div></div>' +
    '</div>';
  }

  /* ---------- Tabel data kamar ---------- */
  function roomsTable() {
    var rooms = SF.getRooms();
    var rows = rooms.length ? rooms.map(function (r) {
      return '<tr>' +
        '<td class="cell-main">Kamar ' + SF.esc(r.number) + '</td>' +
        '<td>' + SF.esc(r.type) + '</td>' +
        '<td>' + statusLabel(r.status) + '</td>' +
        '<td>' + (r.customer ? SF.esc(r.customer) : '-') + '</td>' +
        '<td>' + (r.checkInAt ? SF.fmtDateTime(r.checkInAt) : '-') + '</td>' +
        '<td>' + (r.checkOutAt ? SF.fmtDateTime(r.checkOutAt) : '-') + '</td>' +
      '</tr>';
    }).join('') : '<tr><td colspan="6" class="muted" style="text-align:center;padding:20px">Belum ada data kamar</td></tr>';

    return '<div class="table-wrap"><table class="table"><thead><tr>' +
      '<th>Nomor Kamar</th><th>Tipe Kamar</th><th>Status Kamar</th><th>Nama Pelanggan</th><th>Waktu Check-in</th><th>Waktu Check-out</th>' +
      '</tr></thead><tbody>' + rows + '</tbody></table></div>';
  }

  /* ---------- Ekspor CSV ---------- */
  function csvCell(v) {
    v = (v === null || v === undefined) ? '' : String(v);
    return '"' + v.replace(/"/g, '""') + '"';
  }

  function exportCSV() {
    var rooms = SF.getRooms();
    if (!rooms.length) { SF.toast('Tidak ada data kamar untuk diekspor', 'warning'); return; }
    var header = ['Nomor Kamar', 'Tipe Kamar', 'Status Kamar', 'Nama Pelanggan', 'Waktu Check-in', 'Waktu Check-out'];
    var lines = [header.map(csvCell).join(',')];
    rooms.forEach(function (r) {
      lines.push([
        csvCell(r.number), csvCell(r.type), csvCell(statusLabel(r.status)), csvCell(r.customer || ''),
        csvCell(r.checkInAt ? SF.fmtDateTime(r.checkInAt) : ''), csvCell(r.checkOutAt ? SF.fmtDateTime(r.checkOutAt) : '')
      ].join(','));
    });
    var csv = '\uFEFF' + lines.join('\r\n'); // BOM agar Excel membaca UTF-8
    var blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = 'stayflow-data-kamar-' + new Date().toISOString().slice(0, 10) + '.csv';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    SF.logActivity('Data kamar diekspor ke CSV', 'sync');
    SF.toast('File CSV berhasil diunduh', 'success');
  }

  /* ---------- Simulasi sinkronisasi ---------- */
  function lastSyncStatus() {
    var list = SF.getSyncHistory();
    for (var i = 0; i < list.length; i++) {
      if (list[i].status === 'success') {
        return '<span class="badge badge-green"><span class="dot"></span>Terakhir sinkron ' + SF.timeAgo(list[i].time) + '</span>';
      }
    }
    return '<span class="badge badge-gray"><span class="dot"></span>Belum pernah sinkron</span>';
  }

  function setSyncStatus(html) {
    var el = document.getElementById('sync-status');
    if (el) el.innerHTML = html;
  }

  function simulateSync() {
    if (syncing) return;
    syncing = true;
    var btn = document.getElementById('sync-btn');
    if (btn) { btn.disabled = true; btn.innerHTML = SF.icon('refresh') + ' Menyinkronkan...'; }
    setSyncStatus('<span class="badge badge-blue"><span class="dot"></span>Menyinkronkan data kamar...</span>');
    setTimeout(function () {
      var h = SF.getSyncHistory();
      h.unshift({ id: SF.uid('sh'), time: Date.now(), status: 'success', message: 'Sinkronisasi data kamar ke Spreadsheet (simulasi) — ' + SF.getRooms().length + ' kamar' });
      if (h.length > 50) h = h.slice(0, 50);
      SF.setSyncHistory(h);
      SF.logActivity('Sinkronisasi spreadsheet (simulasi) berhasil', 'sync');
      syncing = false;
      SF.toast('Data kamar berhasil tersinkron (simulasi)', 'success');
      SF.refresh();
    }, 1300);
  }

  function syncHistoryTable() {
    var list = SF.getSyncHistory();
    var rows = list.length ? list.map(function (h) {
      return '<tr>' +
        '<td>' + SF.fmtDateTime(h.time) + '</td>' +
        '<td>' + (h.status === 'success' ? '<span class="badge badge-green"><span class="dot"></span>Berhasil</span>' : '<span class="badge badge-red"><span class="dot"></span>Gagal</span>') + '</td>' +
        '<td>' + SF.esc(h.message) + '</td>' +
      '</tr>';
    }).join('') : '<tr><td colspan="3" class="muted" style="text-align:center;padding:20px">Belum ada riwayat sinkronisasi</td></tr>';

    return '<div class="table-wrap"><table class="table"><thead><tr><th>Waktu</th><th>Status</th><th>Keterangan</th></tr></thead><tbody>' + rows + '</tbody></table></div>';
  }

  function render() {
    return '' +
    '<div class="flex between wrap mb-16">' +
      '<div><h2 style="font-size:17px;font-weight:800">Integrasi Sistem</h2><div class="muted small">Hubungan antara WhatsApp, Website, dan Spreadsheet</div></div>' +
      '<div class="text-right">' +
        '<div class="flex wrap" style="justify-content:flex-end">' +
          '<button class="btn btn-ghost" onclick="exportCSV()">' + SF.icon('download') + ' Ekspor CSV</button>' +
          '<button class="btn btn-primary" id="sync-btn" onclick="simulateSync()">' + SF.icon('refresh') + ' Sinkronkan (Simulasi)</button>' +
        '</div>' +
        '<div id="sync-status" class="small" style="margin-top:8px">' + lastSyncStatus() + '</div>' +
      '</div>' +
    '</div>' +

    '<div class="grid grid-3">' +
      connectionCard('message', 'green', 'WhatsApp', 'Simulasi', 'Percakapan tersimpan di LocalStorage', 'badge-green') +
      connectionCard('building', 'blue', 'Website / Data Kamar', 'Aktif', 'Data kamar & status real-time lokal', 'badge-blue') +
      connectionCard('file', 'gray', 'Google Sheets API', 'Belum Terhubung', 'Belum dikonfigurasi (siap diintegrasikan)', 'badge-gray') +
    '</div>' +

    '<div class="card section-gap"><div class="card-body">' + diagram() + '</div></div>' +

    '<div class="card section-gap">' +
      '<div class="card-head"><div><div class="card-title">Riwayat Sinkronisasi</div><div class="card-sub">Catatan aktivitas sinkronisasi (simulasi) — entri terbaru di atas</div></div></div>' +
      '<div class="card-body no-pad">' + syncHistoryTable() + '</div>' +
    '</div>' +

    '<div class="card section-gap">' +
      '<div class="card-head"><div><div class="card-title">Data Kamar (Spreadsheet View)</div><div class="card-sub">Perubahan status kamar otomatis memperbarui tabel ini</div></div></div>' +
      '<div class="card-body no-pad">' + roomsTable() + '</div>' +
    '</div>' +

    '<div class="card section-gap">' +
      '<div class="card-head"><div><div class="card-title">Struktur Integrasi Google Sheets API</div><div class="card-sub">Disiapkan untuk integrasi API sungguhan di tahap berikutnya</div></div></div>' +
      '<div class="card-body">' +
        '<div class="warning-box">' + SF.icon('info') + '<div>StayFlow saat ini <strong>belum terhubung</strong> ke Google Sheets sungguhan. Tabel di atas menggunakan data lokal dan ekspor CSV sebagai pengganti sementara.</div></div>' +
        '<div class="grid grid-2 mt-16">' +
          '<div><div class="settings-row-title">Kolom yang akan disinkronkan</div><ul class="small muted" style="padding-left:18px;margin-top:6px;display:grid;gap:4px"><li>Nomor kamar</li><li>Tipe kamar</li><li>Status kamar</li></ul></div>' +
          '<div><div class="settings-row-title">&nbsp;</div><ul class="small muted" style="padding-left:18px;margin-top:6px;display:grid;gap:4px"><li>Nama pelanggan</li><li>Waktu check-in</li><li>Waktu check-out</li></ul></div>' +
        '</div>' +
        '<p class="hint mt-16">Fungsi <span class="kbd">syncWithGoogleSheets()</span> dapat ditambahkan di <code>js/spreadsheet.js</code> menggunakan Google Sheets API v4 dengan autentikasi OAuth 2.0.</p>' +
      '</div>' +
    '</div>';
  }

  SF.registerView('integrations', {
    title: 'Integrasi',
    subtitle: 'Hubungan WhatsApp, Website, dan Spreadsheet',
    eyebrow: 'Integrasi',
    staffBlocked: true,
    render: render
  });

  window.exportCSV = exportCSV;
  window.simulateSync = simulateSync;
})();
