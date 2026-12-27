/* =========================================================
   StayFlow — WhatsApp Management
   Integrasi resmi vs tidak resmi, balasan otomatis, AI,
   dan simulasi percakapan (tanpa API sungguhan)
   ========================================================= */
(function () {
  'use strict';

  var SF = window.StayFlow;
  var waActiveChatId = null;
  var waSearchText = '';

  var DEAL_STATUS = {
    lead: { label: 'Lead', cls: 'badge-gray' },
    dp: { label: 'DP Diterima', cls: 'badge-amber' },
    closed: { label: 'Closing', cls: 'badge-green' },
    lost: { label: 'Lost', cls: 'badge-red' }
  };

  function dealOf(chat) {
    if (!chat.deal) chat.deal = { status: 'lead', dpTotal: 0, dpAt: null, dpMethod: null, closedAt: null };
    return chat.deal;
  }

  var SAMPLE_INCOMING = [
    'Apakah masih ada kamar kosong malam ini?',
    'Berapa harga kamar Suite per malam?',
    'Ada promo apa bulan ini?',
    'Saya ingin check in besok pagi, apakah bisa?',
    'Apakah ada sarapan gratis?',
    'Lokasinya dekat dari stasiun tidak ya?',
    'Bisa minta info fasilitas kolam renang?',
    'Apakah menerima pembayaran via QRIS?'
  ];

  /* ---------- Simulasi AI (template JS — siap diganti API AI) ----------
     Struktur: fungsi ini mengembalikan teks balasan. Saat integrasi AI
     sungguhan tersedia, ganti isi fungsi dengan pemanggilan API. */
  function generateAIReply(text) {
    var t = (text || '').toLowerCase();
    if (t.indexOf('harga') !== -1 || t.indexOf('berapa') !== -1) {
      return 'Untuk informasi harga: Standard mulai Rp 250.000/malam, Deluxe Rp 450.000/malam, dan Suite Rp 750.000/malam. Ada promo khusus bulan ini — mau saya kirimkan detailnya? 😊';
    }
    if (t.indexOf('promo') !== -1 || t.indexOf('diskon') !== -1) {
      return 'Kabar baik! Saat ini kami punya promo diskon hingga 20% untuk pemesanan hari kerja. Boleh saya bantu cek ketersediaan kamar yang Anda inginkan?';
    }
    if (t.indexOf('check in') !== -1 || t.indexOf('check-in') !== -1 || t.indexOf('checkin') !== -1) {
      return 'Untuk check-in, Anda bisa datang mulai pukul 14.00 WIB dengan membawa KTP/identitas. Early check-in kami layani jika kamar sudah siap. 😊';
    }
    if (t.indexOf('check out') !== -1 || t.indexOf('check-out') !== -1 || t.indexOf('checkout') !== -1) {
      return 'Check-out kami sampai pukul 12.00 WIB. Perlu late check-out? Kabari resepsionis, kami akan bantu jika memungkinkan.';
    }
    if (t.indexOf('sarapan') !== -1) {
      return 'Sarapan sudah termasuk untuk semua tipe kamar, disajikan pukul 06.30–10.00 WIB di area restoran lantai 1. 🍳';
    }
    if (t.indexOf('lokasi') !== -1 || t.indexOf('dekat') !== -1 || t.indexOf('stasiun') !== -1) {
      return 'Lokasi kami strategis, hanya 5 menit jalan kaki dari stasiun dan dekat pusat kuliner. Saya bisa kirimkan pin lokasinya ya!';
    }
    if (t.indexOf('kolam') !== -1 || t.indexOf('fasilitas') !== -1) {
      return 'Fasilitas kami meliputi kolam renang rooftop, gym 24 jam, dan Wi-Fi cepat gratis untuk semua tamu. 🏊';
    }
    if (t.indexOf('pembayaran') !== -1 || t.indexOf('qris') !== -1 || t.indexOf('bayar') !== -1) {
      return 'Kami menerima pembayaran via transfer bank, kartu kredit/debit, dan QRIS. 😊';
    }
    if (t.indexOf('dp') !== -1 || t.indexOf('booking') !== -1 || t.indexOf('pesan kamar') !== -1 || t.indexOf('sewa') !== -1) {
      return 'Siap! Untuk mengunci kamar, cukup transfer DP sebesar 20% dari total sewa. Setelah DP masuk, saya catat dan konfirmasi booking Anda. Mau lanjut? 😊';
    }
    if (t.indexOf('tersedia') !== -1 || t.indexOf('kosong') !== -1 || t.indexOf('kamar') !== -1) {
      return 'Terima kasih sudah menghubungi StayFlow! Saya bantu cek ketersediaan kamar ya. Boleh tahu tanggal menginap yang Anda inginkan?';
    }
    if (t.indexOf('terima kasih') !== -1 || t.indexOf('makasih') !== -1) {
      return 'Sama-sama! Senang bisa membantu. Jika ada pertanyaan lain, jangan ragu menghubungi kami lagi. 💙';
    }
    return 'Terima kasih atas pesannya! Tim kami sedang meninjau pertanyaan Anda dan akan segera memberikan jawaban terbaik. Sementara itu, ada hal lain yang bisa kami bantu? 😊';
  }

  function applyAutoReply(chatId, incomingText) {
    var rules = SF.getRules();
    var matched = null;
    for (var i = 0; i < rules.length; i++) {
      if ((incomingText || '').toLowerCase().indexOf((rules[i].keyword || '').toLowerCase()) !== -1) {
        matched = rules[i];
        break;
      }
    }
    if (!matched) return null;

    var reply = { id: SF.uid('m'), from: 'me', text: '', source: matched.useAI ? 'ai' : 'auto', time: Date.now() };
    if (matched.useAI) {
      reply.text = generateAIReply(incomingText);
      reply.cost = Number(SF.getSettings().aiRate) || 0;
    } else {
      reply.text = matched.response || '(balasan kosong)';
    }
    updateChat(chatId, function (c) { c.messages.push(reply); });
    return reply;
  }

  function updateChat(chatId, mutator) {
    var chats = SF.getChats();
    chats = chats.map(function (c) {
      if (c.id !== chatId) return c;
      var copy = Object.assign({}, c);
      copy.messages = (c.messages || []).slice();
      mutator(copy);
      return copy;
    });
    SF.setChats(chats);
  }

  function activeChat() {
    return SF.getChats().find(function (c) { return c.id === waActiveChatId; }) || null;
  }

  function sourceTag(source, cost) {
    var label = source === 'ai' ? 'AI' : source === 'auto' ? 'Auto' : source === 'dp' ? 'DP' : source === 'close' ? 'Closing' : 'Manual';
    return '<span class="source-tag ' + source + '">' + label + '</span>';
  }

  /* ---------- Render sub-bagian chat ---------- */
  function renderWaList() {
    var list = document.getElementById('wa-list');
    if (!list) return;
    var chats = SF.getChats().slice().sort(function (a, b) {
      var la = (a.messages && a.messages.length) ? a.messages[a.messages.length - 1].time : 0;
      var lb = (b.messages && b.messages.length) ? b.messages[b.messages.length - 1].time : 0;
      return lb - la;
    });
    var q = waSearchText.toLowerCase();
    if (q) chats = chats.filter(function (c) { return (c.name + ' ' + c.phone).toLowerCase().indexOf(q) !== -1; });

    if (!chats.length) {
      list.innerHTML = '<div class="empty" style="padding:28px 12px"><div class="empty-icon">' + SF.icon('message') + '</div><div class="empty-title">Tidak ada percakapan</div><div class="empty-sub">Buat percakapan baru untuk memulai.</div></div>';
      return;
    }
    list.innerHTML = chats.map(function (c) {
      var last = (c.messages && c.messages.length) ? c.messages[c.messages.length - 1] : null;
      var preview = last ? (last.from === 'me' ? 'Anda: ' : '') + last.text : 'Belum ada pesan';
      return '<div class="wa-contact' + (c.id === waActiveChatId ? ' active' : '') + '" onclick="selectChat(\'' + c.id + '\')">' +
        '<div class="wa-contact-avatar">' + SF.esc(initials(c.name)) + '</div>' +
        '<div class="wa-contact-info"><div class="wa-contact-name">' + SF.esc(c.name) + '</div>' +
        '<div class="wa-contact-preview">' + SF.esc(preview) + '</div></div>' +
        '<div class="wa-contact-meta"><div class="wa-contact-time">' + (last ? SF.timeAgo(last.time) : '') + '</div>' +
        ((c.unread || 0) > 0 ? '<span class="wa-unread">' + c.unread + '</span>' : '') + '</div>' +
      '</div>';
    }).join('');
  }

  function renderWaMessages() {
    var box = document.getElementById('wa-messages');
    var head = document.getElementById('wa-chat-head');
    if (!box) return;
    var chat = activeChat();
    if (!chat) {
      box.innerHTML = '<div class="empty"><div class="empty-icon">' + SF.icon('message') + '</div><div class="empty-title">Pilih atau buat percakapan</div><div class="empty-sub">Simulasi percakapan WhatsApp akan tampil di sini.</div></div>';
      if (head) head.innerHTML = '<div class="muted" style="padding:6px 0">Belum ada kontak dipilih</div>';
      return;
    }
    if (head) {
      var deal = dealOf(chat);
      var dMeta = DEAL_STATUS[deal.status] || DEAL_STATUS.lead;
      var dealBtns = '';
      if (deal.status !== 'closed' && deal.status !== 'lost') {
        dealBtns = '<button class="btn btn-soft btn-sm" onclick="openDpModal()" title="Catat DP (uang muka)">' + SF.icon('banknote', 14) + ' DP</button>' +
          '<button class="btn btn-success btn-sm" onclick="waMarkClosing()">' + SF.icon('check', 14) + ' Closing</button>' +
          '<button class="btn btn-danger-soft btn-sm" onclick="waMarkLost()" title="Tandai lost">' + SF.icon('x', 14) + '</button>';
      }
      var dealInfo = deal.dpTotal > 0
        ? '<div class="small muted">DP ' + SF.fmtIDR(deal.dpTotal) + (deal.dpAt ? ' · ' + SF.fmtDateTime(deal.dpAt) : '') + '</div>'
        : '';
      head.innerHTML =
        '<div class="wa-contact-avatar">' + SF.esc(initials(chat.name)) + '</div>' +
        '<div style="flex:1;min-width:0"><div style="font-weight:700">' + SF.esc(chat.name) +
        ' <span class="badge ' + dMeta.cls + '">' + dMeta.label + '</span></div>' +
        '<div class="small muted">' + SF.esc(chat.phone) + '</div>' + dealInfo + '</div>' +
        '<div class="flex wrap" style="gap:6px">' + dealBtns +
        '<button class="btn btn-soft btn-sm" onclick="waSimulateIncoming()" title="Simulasikan pesan masuk">' + SF.icon('zap', 14) + ' Simulasi</button></div>';
    }
    if (!chat.messages || !chat.messages.length) {
      box.innerHTML = '<div class="empty"><div class="empty-icon">' + SF.icon('message') + '</div><div class="empty-title">Belum ada pesan</div><div class="empty-sub">Kirim pesan pertama atau klik "Simulasi Pesan".</div></div>';
      return;
    }
    box.innerHTML = chat.messages.map(function (m) {
      var meta = '<div class="bubble-meta">' + (m.from === 'me' ? sourceTag(m.source || 'manual') : '') +
        '<span>' + SF.fmtTime(m.time) + '</span>' +
        (m.cost ? '<span>· ' + SF.fmtIDR(m.cost) + '</span>' : '') + '</div>';
      return '<div class="bubble ' + (m.from === 'me' ? 'me' : 'them') + '">' + SF.esc(m.text) + meta + '</div>';
    }).join('');
    box.scrollTop = box.scrollHeight;
  }

  function initials(name) {
    var parts = (name || '?').trim().split(/\s+/);
    return parts.length > 1 ? (parts[0][0] + parts[parts.length - 1][0]).toUpperCase() : (parts[0][0] || '?').toUpperCase();
  }

  /* ---------- Aksi chat ---------- */
  function selectChat(id) {
    waActiveChatId = id;
    updateChat(id, function (c) { c.unread = 0; });
    renderWaList();
    renderWaMessages();
    SF.updateBadges();
  }

  function openNewChat() {
    SF.openModal({
      title: 'Percakapan Baru',
      body:
        '<div class="field"><label class="label">Nama Kontak <span class="req">*</span></label>' +
        '<input class="input" id="wa-new-name" placeholder="Contoh: Andi Pratama" /></div>' +
        '<div class="field"><label class="label">Nomor WhatsApp</label>' +
        '<input class="input" id="wa-new-phone" placeholder="Contoh: 0812-0000-0000" /></div>',
      footer:
        '<button class="btn btn-ghost" onclick="StayFlow.closeModal()">Batal</button>' +
        '<button class="btn btn-primary" onclick="submitNewChat()">' + SF.icon('plus') + ' Buat</button>'
    });
  }

  function submitNewChat() {
    var name = (document.getElementById('wa-new-name').value || '').trim();
    var phone = (document.getElementById('wa-new-phone').value || '').trim();
    if (!name) { SF.toast('Nama kontak wajib diisi', 'error'); return; }
    var chat = { id: SF.uid('c'), name: name, phone: phone || '-', unread: 0, messages: [] };
    var chats = SF.getChats();
    chats.push(chat);
    SF.setChats(chats);
    SF.closeModal();
    waActiveChatId = chat.id;
    SF.toast('Percakapan dengan ' + name + ' dibuat', 'success');
    SF.refresh();
  }

  function waSendManual() {
    var chat = activeChat();
    var input = document.getElementById('wa-composer');
    if (!chat) { SF.toast('Pilih percakapan terlebih dahulu', 'warning'); return; }
    var text = input.value.trim();
    if (!text) return;
    updateChat(chat.id, function (c) {
      c.messages.push({ id: SF.uid('m'), from: 'me', text: text, source: 'manual', time: Date.now() });
    });
    input.value = '';
    renderWaMessages();
    renderWaList();
    SF.logActivity('Balasan manual terkirim ke ' + chat.name, 'info');
  }

  function waSendAI() {
    var chat = activeChat();
    if (!chat) { SF.toast('Pilih percakapan terlebih dahulu', 'warning'); return; }
    var lastThem = null;
    for (var i = chat.messages.length - 1; i >= 0; i--) {
      if (chat.messages[i].from === 'them') { lastThem = chat.messages[i]; break; }
    }
    var replyText = generateAIReply(lastThem ? lastThem.text : '');
    var rate = Number(SF.getSettings().aiRate) || 0;
    updateChat(chat.id, function (c) {
      c.messages.push({ id: SF.uid('m'), from: 'me', text: replyText, source: 'ai', cost: rate, time: Date.now() });
    });
    renderWaMessages();
    renderWaList();
    SF.logActivity('Balasan AI terkirim ke ' + chat.name, 'ai');
  }

  function waSimulateIncoming() {
    var chat = activeChat();
    if (!chat) { SF.toast('Pilih atau buat percakapan terlebih dahulu', 'warning'); return; }
    var text = SAMPLE_INCOMING[Math.floor(Math.random() * SAMPLE_INCOMING.length)];
    updateChat(chat.id, function (c) {
      c.messages.push({ id: SF.uid('m'), from: 'them', text: text, time: Date.now() });
    });
    var reply = applyAutoReply(chat.id, text);
    renderWaMessages();
    renderWaList();
    if (reply) {
      SF.toast(reply.source === 'ai' ? 'Auto-reply dengan AI terkirim' : 'Auto-reply berdasarkan keyword terkirim', 'success');
      if (reply.source === 'ai') SF.logActivity('Auto-reply AI ke ' + chat.name, 'ai');
    }
  }

  /* ---------- DP & closing dari chat ---------- */
  function openDpModal() {
    var chat = activeChat();
    if (!chat) { SF.toast('Pilih percakapan terlebih dahulu', 'warning'); return; }
    var methods = SF.PAYMENT_METHODS.map(function (m) { return '<option value="' + m.id + '">' + m.label + '</option>'; }).join('');
    SF.openModal({
      title: 'Catat DP — ' + chat.name,
      body:
        '<div class="field"><label class="label">Nominal DP (Rp) <span class="req">*</span></label>' +
        '<input class="input" id="dp-amount" type="number" min="0" step="1000" placeholder="Contoh: 100000" /></div>' +
        '<div class="field"><label class="label">Metode Pembayaran</label>' +
        '<select class="select" id="dp-method">' + methods + '</select></div>',
      footer:
        '<button class="btn btn-ghost" onclick="StayFlow.closeModal()">Batal</button>' +
        '<button class="btn btn-primary" onclick="submitDp()">' + SF.icon('check') + ' Catat DP</button>'
    });
    setTimeout(function () { var el = document.getElementById('dp-amount'); if (el) el.focus(); }, 50);
  }

  function submitDp() {
    var chat = activeChat();
    if (!chat) { SF.toast('Pilih percakapan terlebih dahulu', 'warning'); return; }
    var amt = Math.max(0, Math.round(parseFloat(document.getElementById('dp-amount').value) || 0));
    var method = document.getElementById('dp-method').value;
    if (!amt) { SF.toast('Isi nominal DP yang valid', 'error'); return; }
    updateChat(chat.id, function (c) {
      var d = dealOf(c);
      d.status = 'dp';
      d.dpTotal = (d.dpTotal || 0) + amt;
      d.dpAt = Date.now();
      d.dpMethod = method;
      c.deal = d;
      c.messages.push({ id: SF.uid('m'), from: 'me', text: 'DP ' + SF.fmtIDR(amt) + ' diterima via ' + SF.methodLabel(method) + '. Terima kasih, booking Anda kami proses. 🙏', source: 'dp', time: Date.now() });
    });
    SF.closeModal();
    SF.logActivity('DP ' + SF.fmtIDR(amt) + ' diterima dari ' + chat.name + ' (' + chat.phone + ')', 'whatsapp');
    SF.toast('DP ' + SF.fmtIDR(amt) + ' dicatat', 'success');
    SF.refresh();
  }

  function waMarkClosing() {
    var chat = activeChat();
    if (!chat) return;
    updateChat(chat.id, function (c) {
      var d = dealOf(c);
      d.status = 'closed';
      d.closedAt = Date.now();
      c.deal = d;
      c.messages.push({ id: SF.uid('m'), from: 'me', text: 'Closing! Booking ' + c.name + ' dikunci. Terima kasih sudah memilih StayFlow. 🎉', source: 'close', time: Date.now() });
    });
    SF.logActivity('Closing deal — ' + chat.name + ' (' + chat.phone + ')', 'whatsapp');
    SF.toast('Deal ditandai closing', 'success');
    SF.refresh();
  }

  function waMarkLost() {
    var chat = activeChat();
    if (!chat) return;
    updateChat(chat.id, function (c) {
      var d = dealOf(c);
      d.status = 'lost';
      d.closedAt = Date.now();
      c.deal = d;
      c.messages.push({ id: SF.uid('m'), from: 'me', text: 'Follow-up ditutup — lead ditandai lost.', source: 'close', time: Date.now() });
    });
    SF.logActivity('Lead ditandai lost — ' + chat.name, 'whatsapp');
    SF.toast('Lead ditandai lost', 'primary');
    SF.refresh();
  }

  function waKeyHandler(e) {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); waSendManual(); }
  }

  function waSearch(input) {
    waSearchText = input.value;
    renderWaList();
  }

  /* ---------- Aturan auto-reply ---------- */
  function openRuleModal(id) {
    var rule = id ? SF.getRules().find(function (r) { return r.id === id; }) : null;
    SF.openModal({
      title: rule ? 'Edit Aturan Balasan Otomatis' : 'Tambah Aturan Balasan Otomatis',
      body:
        '<div class="field"><label class="label">Keyword <span class="req">*</span></label>' +
        '<input class="input" id="rule-keyword" placeholder="Contoh: harga" value="' + SF.esc(rule ? rule.keyword : '') + '" />' +
        '<p class="hint">Jika pesan masuk mengandung keyword ini, balasan otomatis akan terkirim.</p></div>' +
        '<div class="field"><label class="label">Teks Balasan</label>' +
        '<textarea class="textarea" id="rule-response" placeholder="Balasan otomatis (tidak dipakai jika menggunakan AI)">' + SF.esc(rule ? rule.response : '') + '</textarea></div>' +
        '<div class="field"><label class="switch"><input type="checkbox" id="rule-useai" ' + (rule && rule.useAI ? 'checked' : '') + ' /><span class="switch-track"></span><span class="switch-text">Gunakan balasan AI (dikenakan biaya per chat)</span></label></div>',
      footer:
        '<button class="btn btn-ghost" onclick="StayFlow.closeModal()">Batal</button>' +
        '<button class="btn btn-primary" onclick="submitRule(\'' + (rule ? rule.id : '') + '\')">' + SF.icon('check') + ' Simpan</button>'
    });
  }

  function submitRule(id) {
    var keyword = (document.getElementById('rule-keyword').value || '').trim();
    var response = (document.getElementById('rule-response').value || '').trim();
    var useAI = document.getElementById('rule-useai').checked;
    if (!keyword) { SF.toast('Keyword wajib diisi', 'error'); return; }
    if (!useAI && !response) { SF.toast('Isi teks balasan atau aktifkan AI', 'error'); return; }

    var rules = SF.getRules();
    if (id) {
      rules = rules.map(function (r) { return r.id === id ? { id: r.id, keyword: keyword, response: response, useAI: useAI } : r; });
    } else {
      rules.push({ id: SF.uid('ar'), keyword: keyword, response: response, useAI: useAI });
    }
    SF.setRules(rules);
    SF.closeModal();
    SF.toast('Aturan balasan otomatis disimpan', 'success');
    SF.refresh();
  }

  function deleteRule(id) {
    SF.confirmDialog('Hapus aturan balasan otomatis ini?', function () {
      SF.setRules(SF.getRules().filter(function (r) { return r.id !== id; }));
      SF.toast('Aturan dihapus', 'success');
      SF.refresh();
    });
  }

  function saveAIRate() {
    var val = Number(document.getElementById('ai-rate-input').value);
    if (!val || val < 0) { SF.toast('Masukkan tarif yang valid', 'error'); return; }
    var s = SF.getSettings();
    s.aiRate = val;
    SF.setSettings(s);
    SF.toast('Tarif AI per chat diperbarui menjadi ' + SF.fmtIDR(val), 'success');
    SF.refresh();
  }

  /* ---------- Render halaman ---------- */
  function integrationCards() {
    return '' +
    '<div class="grid grid-2">' +
      '<div class="integration-card">' +
        '<div class="integration-head">' +
          '<div class="integration-logo green">' + SF.icon('message', 22) + '</div>' +
          '<div style="flex:1"><div class="integration-name">WhatsApp Business API (Resmi)</div>' +
          '<div class="integration-desc">WhatsApp Business Platform resmi</div></div>' +
          '<span class="badge badge-green"><span class="dot"></span>Didukung</span>' +
        '</div>' +
        '<ul class="small muted" style="padding-left:18px;display:grid;gap:5px;margin-top:4px">' +
          '<li>Kirim &amp; terima pesan melalui API resmi</li>' +
          '<li>Mendukung pesan template sesuai kebijakan WhatsApp</li>' +
          '<li>Tanpa fitur otomatis bergabung ke grup</li>' +
        '</ul>' +
        '<div><button class="btn btn-soft btn-sm" onclick="openApiGuide()">' + SF.icon('eye', 14) + ' Lihat Panduan Integrasi</button></div>' +
      '</div>' +

      '<div class="integration-card">' +
        '<div class="integration-head">' +
          '<div class="integration-logo gray">' + SF.icon('alert', 22) + '</div>' +
          '<div style="flex:1"><div class="integration-name">WhatsApp Web Automation</div>' +
          '<div class="integration-desc">Otomasi tidak resmi (tidak direkomendasikan)</div></div>' +
          '<span class="badge badge-red"><span class="dot"></span>Tidak Didukung</span>' +
        '</div>' +
        '<div class="warning-box">' + SF.icon('alert') + '<div>Metode ini berisiko melanggar ketentuan layanan WhatsApp dan dapat menyebabkan pembatasan atau pemblokiran akun. StayFlow tidak menyediakan mekanisme untuk menghindari pembatasan atau pemblokiran WhatsApp.</div></div>' +
        '<div class="small muted">Integrasi jenis ini sengaja tidak diimplementasikan pada StayFlow. Gunakan WhatsApp Business API resmi.</div>' +
      '</div>' +
    '</div>';
  }

  function openApiGuide() {
    SF.openModal({
      title: 'Panduan Integrasi WhatsApp Business API',
      large: true,
      body:
        '<p class="small" style="margin-bottom:12px">Berikut alur konseptual integrasi resmi. <strong>Jangan memasukkan API key atau kredensial asli pada tahap prototype ini.</strong></p>' +
        '<ol class="small muted" style="padding-left:18px;display:grid;gap:8px">' +
          '<li>Daftar akun WhatsApp Business Platform (Meta).</li>' +
          '<li>Buat aplikasi bisnis dan dapatkan Phone Number ID &amp; token akses.</li>' +
          '<li>Konfigurasi webhook untuk menerima pesan masuk.</li>' +
          '<li>Buat dan kirim template pesan untuk disetujui WhatsApp.</li>' +
          '<li>Hubungkan endpoint StayFlow ke API WhatsApp Cloud.</li>' +
        '</ol>' +
        '<div class="warning-box" style="margin-top:14px">' + SF.icon('info') + '<div>Prototype ini berjalan sepenuhnya di browser dengan LocalStorage dan simulasi percakapan — belum terhubung ke API WhatsApp sungguhan.</div></div>'
    });
  }

  function rulesCard() {
    var rules = SF.getRules();
    var items = rules.length ? rules.map(function (r) {
      var ruleActions = SF.isAdmin()
        ? '<div class="flex"><button class="btn btn-ghost btn-sm" onclick="openRuleModal(\'' + r.id + '\')">' + SF.icon('edit', 14) + '</button>' +
          '<button class="btn btn-danger-soft btn-sm" onclick="deleteRule(\'' + r.id + '\')">' + SF.icon('trash', 14) + '</button></div>'
        : '';
      return '<div class="settings-row">' +
        '<div><span class="badge badge-cyan" style="margin-right:8px">' + SF.esc(r.keyword) + '</span>' +
        (r.useAI ? '<span class="badge badge-purple">' + SF.icon('sparkles', 11) + ' AI</span>' : '') +
        '<div class="small muted" style="margin-top:5px">' + (r.useAI ? 'Balasan dihasilkan AI otomatis' : SF.esc(r.response)) + '</div></div>' +
        ruleActions +
      '</div>';
    }).join('') : '<div class="empty"><div class="empty-icon">' + SF.icon('zap') + '</div><div class="empty-title">Belum ada aturan</div><div class="empty-sub">Tambahkan keyword untuk balasan otomatis.</div></div>';

    var aiChats = SF.getAIChatCount();
    var aiCost = SF.getAICost();
    var rate = Number(SF.getSettings().aiRate) || 0;

    return '' +
    '<div class="grid grid-2">' +
      '<div class="card">' +
        '<div class="card-head"><div><div class="card-title">Balasan Otomatis (Keyword)</div><div class="card-sub">Balas otomatis saat pesan masuk mengandung keyword</div></div>' +
        (SF.isAdmin() ? '<button class="btn btn-primary btn-sm" onclick="openRuleModal()">' + SF.icon('plus', 14) + ' Tambah Aturan</button>' : '') + '</div>' +
        '<div class="card-body" style="padding:8px 20px">' + items + '</div>' +
      '</div>' +

      '<div class="card">' +
        '<div class="card-head"><div><div class="card-title">Penggunaan AI</div><div class="card-sub">Tarif &amp; estimasi biaya balasan AI</div></div>' +
        '<span class="badge badge-purple">' + SF.icon('sparkles', 11) + ' AI Simulasi</span></div>' +
        '<div class="card-body">' +
          (SF.isAdmin()
            ? '<div class="form-row form-row-end">' +
              '<div class="field"><label class="label">Tarif AI per Chat (Rp)</label><input class="input" id="ai-rate-input" type="number" min="0" value="' + rate + '" /></div>' +
              '<div class="field"><button class="btn btn-primary" onclick="saveAIRate()">' + SF.icon('check') + ' Simpan</button></div>' +
              '</div>'
            : '<div class="settings-row"><div><div class="settings-row-title">Tarif AI per Chat</div><div class="settings-row-desc">Diatur oleh Admin</div></div><strong>' + SF.fmtIDR(rate) + '</strong></div>') +
          '<div class="divider"></div>' +
          '<div class="settings-row"><div><div class="settings-row-title">Total chat yang memakai AI</div></div><strong class="mono">' + aiChats + ' chat</strong></div>' +
          '<div class="settings-row"><div><div class="settings-row-title">Estimasi biaya AI saat ini</div></div><strong class="mono">' + SF.fmtIDR(aiCost) + '</strong></div>' +
          '<p class="hint mt-8">Biaya dihitung otomatis setiap kali balasan AI terkirim (simulasi).</p>' +
        '</div>' +
      '</div>' +
    '</div>';
  }

  function chatPanel() {
    var chat = activeChat();
    return '' +
    '<div class="card section-gap">' +
      '<div class="card-head"><div><div class="card-title">Simulasi Percakapan WhatsApp</div><div class="card-sub">Uji balasan manual, otomatis, dan AI tanpa API sungguhan</div></div>' +
        '<button class="btn btn-soft" onclick="openNewChat()">' + SF.icon('plus') + ' Percakapan Baru</button></div>' +
      '<div class="card-body no-pad">' +
        '<div class="wa-layout wa-layout-flush">' +
          '<div class="wa-sidebar-card wa-sidebar-bordered">' +
            '<div class="wa-search"><input class="input" placeholder="Cari kontak..." oninput="waSearch(this)" value="' + SF.esc(waSearchText) + '" /></div>' +
            '<div class="wa-list" id="wa-list"></div>' +
          '</div>' +
          '<div class="wa-chat">' +
            '<div class="wa-chat-head" id="wa-chat-head"></div>' +
            '<div class="wa-messages" id="wa-messages"></div>' +
            '<div class="wa-composer">' +
              '<textarea class="input" id="wa-composer" rows="1" placeholder="Tulis balasan manual..." onkeydown="waKeyHandler(event)"></textarea>' +
              '<button class="btn btn-ghost" onclick="waSendAI()" title="Balas dengan AI">' + SF.icon('sparkles') + '</button>' +
              '<button class="btn btn-primary" onclick="waSendManual()" title="Kirim manual">' + SF.icon('send') + '</button>' +
            '</div>' +
          '</div>' +
        '</div>' +
      '</div>' +
    '</div>' + (chat ? '' : '');
  }

  function render() {
    return '' +
    '<div class="flex between wrap mb-16">' +
      '<div><h2 style="font-size:17px;font-weight:800">WhatsApp Management</h2><div class="muted small">Integrasi, balasan otomatis, dan simulasi percakapan</div></div>' +
    '</div>' +
    integrationCards() +
    '<div class="section-gap">' + rulesCard() + '</div>' +
    chatPanel();
  }

  function afterRender() {
    if (!waActiveChatId) {
      var chats = SF.getChats();
      if (chats.length) waActiveChatId = chats[0].id;
    }
    renderWaList();
    renderWaMessages();
    var comp = document.getElementById('wa-composer');
    if (comp) comp.style.height = 'auto';
  }

  SF.registerView('whatsapp', {
    title: 'WhatsApp Management',
    subtitle: 'Integrasi, balasan otomatis, AI, dan simulasi percakapan',
    eyebrow: 'Komunikasi',
    staffBlocked: true,
    render: render,
    afterRender: afterRender
  });

  /* Expose global */
  window.selectChat = selectChat;
  window.openNewChat = openNewChat;
  window.submitNewChat = submitNewChat;
  window.waSendManual = waSendManual;
  window.waSendAI = waSendAI;
  window.waSimulateIncoming = waSimulateIncoming;
  window.openDpModal = openDpModal;
  window.submitDp = submitDp;
  window.waMarkClosing = waMarkClosing;
  window.waMarkLost = waMarkLost;
  window.waKeyHandler = waKeyHandler;
  window.waSearch = waSearch;
  window.openRuleModal = openRuleModal;
  window.submitRule = submitRule;
  window.deleteRule = deleteRule;
  window.saveAIRate = saveAIRate;
  window.openApiGuide = openApiGuide;
})();
