/* =========================================================
   StayFlow — Digital Marketing Automation / AI
   Generator konten (simulasi AI template), template promosi,
   target pelanggan, campaign, dan penjadwalan simulasi.
   ========================================================= */
(function () {
  'use strict';

  var SF = window.StayFlow;
  var mktTab = 'caption';
  var mktStyle = 'profesional';
  var lastOutput = '';

  var GENERATOR_TABS = [
    { id: 'caption', label: 'Caption Promosi' },
    { id: 'ide', label: 'Ide Konten' },
    { id: 'whatsapp', label: 'Pesan WhatsApp' },
    { id: 'penawaran', label: 'Penawaran Khusus' }
  ];

  var STYLES = [
    { id: 'profesional', label: 'Profesional' },
    { id: 'santai', label: 'Santai' },
    { id: 'persuasif', label: 'Persuasif' },
    { id: 'singkat', label: 'Singkat' }
  ];

  var STATUS_META = {
    draft: { label: 'Draft', cls: 'badge-gray' },
    scheduled: { label: 'Terjadwal', cls: 'badge-blue' },
    done: { label: 'Selesai', cls: 'badge-green' }
  };

  /* ---------- Generator simulasi AI ----------
     Menggunakan template JS. Siap diganti dengan API AI sungguhan
     pada fungsi generateContent(). */
  function generateContent(type, style, topic) {
    var t = (topic || '').trim() || 'Apartemen Grand Cempaka';

    if (type === 'caption') {
      if (style === 'santai') {
        return 'Siapa nih yang butuh staycation? 😍 ' + t + ' siap bikin akhir pekanmu makin seru!\n\nKamar nyaman, lokasi strategis, dan harga bersahabat. Yuk gaskeun, ajak keluarga atau bestie-mu!\n\n#StayFlow #Staycation #PromoApartemen';
      }
      if (style === 'persuasif') {
        return 'Rasakan pengalaman menginap terbaik di ' + t + '! ✨\n\nJangan tunggu sampai kehabisan — pesan sekarang dan dapatkan penawaran terbaik hari ini. Kenyamanan premium menanti Anda.\n\n#StayFlow #HunianNyaman #PromoSpesial';
      }
      if (style === 'singkat') {
        return t + ' — nyaman, strategis, terjangkau. ✅\n\nPesan sekarang. Stok terbatas.\n\n#StayFlow #PromoApartemen';
      }
      return 'Kami persembahkan ' + t + ' untuk Anda.\n\nNikmati kenyamanan menginap dengan fasilitas lengkap, kebersihan terjaga, dan pelayanan profesional. Reservasi dapat dilakukan dengan mudah.\n\n#StayFlow #ApartemenProfesional #Promo';
    }

    if (type === 'ide') {
      if (style === 'singkat') {
        return '1. Video tur kamar 30 detik\n2. Testimoni tamu\n3. Promo flash sale';
      }
      var opener = style === 'santai' ? 'Nih beberapa ide konten seru buat ' + t + ' 🎯\n\n' : style === 'persuasif' ? 'Ide konten untuk mendongkrak pemesanan ' + t + ':\n\n' : 'Rekomendasi ide konten untuk ' + t + ':\n\n';
      return opener +
        '1. Tur virtual kamar dan fasilitas — tunjukkan keunggulan ' + t + '.\n' +
        '2. Testimoni tamu puas — bangun kepercayaan calon pelanggan.\n' +
        '3. Konten tips staycation hemat — edukasi sekaligus promosi.\n' +
        '4. Behind the scene persiapan kamar — humanis dan relatable.\n' +
        '5. Flash sale terbatas — dorong keputusan cepat.';
    }

    if (type === 'whatsapp') {
      if (style === 'santai') {
        return 'Halo! 👋 Ada kabar baik dari ' + t + '.\n\nKami lagi ada promo spesial buat kamu. Mau aku kirim detailnya? Dijamin worth it! 😉';
      }
      if (style === 'persuasif') {
        return 'Jangan lewatkan penawaran spesial dari ' + t + '! 🔥\n\nDiskon hingga 20% hanya untuk waktu terbatas. Pesan sekarang sebelum kehabisan. Balas "YA" untuk info lebih lanjut.';
      }
      if (style === 'singkat') {
        return t + ': promo spesial berlaku hari ini. Balas "YA" untuk info lengkap.';
      }
      return 'Selamat siang, kami dari ' + t + '.\n\nDengan hormat kami informasikan promo terbaru yang mungkin sesuai dengan kebutuhan Anda. Balas pesan ini untuk informasi lebih lanjut. Terima kasih.';
    }

    // penawaran
    if (style === 'santai') {
      return 'Halo! Karena kamu pelanggan spesial, ' + t + ' kasih penawaran khusus: diskon 15% + late check-out gratis! 🎁\n\nMau? Balas "KLaim" ya.';
    }
    if (style === 'persuasif') {
      return 'Penawaran eksklusif hanya untuk Anda! 🎯\n\nDapatkan diskon 15% untuk ' + t + ' jika memesan dalam 24 jam ke depan. Kesempatan terbatas — jangan sampai terlewat.';
    }
    if (style === 'singkat') {
      return 'Penawaran khusus Anda: diskon 15% untuk ' + t + '. Berlaku 24 jam.';
    }
    return 'Kepada pelanggan setia kami,\n\n' + t + ' memberikan penawaran khusus berupa potongan harga 15% untuk pemesanan berikutnya. Penawaran ini bersifat personal dan berlaku terbatas.';
  }

  /* ---------- Generator UI ---------- */
  function setMktTab(tab) { mktTab = tab; SF.refresh(); }
  function setMktStyle(style) { mktStyle = style; SF.refresh(); }

  function runGenerator() {
    var topic = (document.getElementById('gen-topic').value || '').trim();
    var out = generateContent(mktTab, mktStyle, topic);
    lastOutput = out;
    var el = document.getElementById('gen-output');
    if (el) el.textContent = out;
    var copyBtn = document.getElementById('gen-copy');
    if (copyBtn) copyBtn.disabled = false;
    SF.toast('Konten berhasil dibuat (simulasi AI)', 'success');
    SF.logActivity('Konten "' + GENERATOR_TABS.find(function (g) { return g.id === mktTab; }).label + '" dibuat (simulasi AI)', 'marketing');
  }

  function copyGenOutput() {
    if (!lastOutput) return;
    var done = function () { SF.toast('Teks disalin ke clipboard', 'success'); };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(lastOutput).then(done).catch(function () { fallbackCopy(lastOutput); done(); });
    } else { fallbackCopy(lastOutput); done(); }
  }
  function fallbackCopy(text) {
    var ta = document.createElement('textarea');
    ta.value = text;
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand('copy'); } catch (e) {}
    document.body.removeChild(ta);
  }

  /* ---------- Segmen target ---------- */
  function addSegment() {
    var name = (document.getElementById('segment-name').value || '').trim();
    if (!name) { SF.toast('Nama segmen wajib diisi', 'error'); return; }
    var segs = SF.getSegments();
    segs.push({ id: SF.uid('sg'), name: name, description: 'Segmen kustom' });
    SF.setSegments(segs);
    SF.toast('Segmen "' + name + '" ditambahkan', 'success');
    SF.refresh();
  }
  function deleteSegment(id) {
    SF.confirmDialog('Hapus segmen target ini?', function () {
      SF.setSegments(SF.getSegments().filter(function (s) { return s.id !== id; }));
      SF.toast('Segmen dihapus', 'success');
      SF.refresh();
    });
  }

  /* ---------- Template promosi ---------- */
  function openTemplateModal(id) {
    var tpl = id ? SF.getMarketingTemplates().find(function (t) { return t.id === id; }) : null;
    SF.openModal({
      title: tpl ? 'Edit Template Promosi' : 'Tambah Template Promosi',
      body:
        '<div class="field"><label class="label">Nama Template <span class="req">*</span></label>' +
        '<input class="input" id="tpl-name" value="' + SF.esc(tpl ? tpl.name : '') + '" placeholder="Contoh: Promo Lebaran" /></div>' +
        '<div class="field"><label class="label">Isi Template <span class="req">*</span></label>' +
        '<textarea class="textarea" id="tpl-content" placeholder="Tulis pesan promosi...">' + SF.esc(tpl ? tpl.content : '') + '</textarea></div>',
      footer:
        '<button class="btn btn-ghost" onclick="StayFlow.closeModal()">Batal</button>' +
        '<button class="btn btn-primary" onclick="submitTemplate(\'' + (tpl ? tpl.id : '') + '\')">' + SF.icon('check') + ' Simpan</button>'
    });
  }
  function submitTemplate(id) {
    var name = (document.getElementById('tpl-name').value || '').trim();
    var content = (document.getElementById('tpl-content').value || '').trim();
    if (!name || !content) { SF.toast('Nama dan isi template wajib diisi', 'error'); return; }
    var list = SF.getMarketingTemplates();
    if (id) list = list.map(function (t) { return t.id === id ? { id: t.id, name: name, content: content } : t; });
    else list.push({ id: SF.uid('mt'), name: name, content: content });
    SF.setMarketingTemplates(list);
    SF.closeModal();
    SF.toast('Template promosi disimpan', 'success');
    SF.refresh();
  }
  function deleteTemplate(id) {
    SF.confirmDialog('Hapus template promosi ini?', function () {
      SF.setMarketingTemplates(SF.getMarketingTemplates().filter(function (t) { return t.id !== id; }));
      SF.toast('Template dihapus', 'success');
      SF.refresh();
    });
  }
  function useTemplate(id) {
    var tpl = SF.getMarketingTemplates().find(function (t) { return t.id === id; });
    if (!tpl) return;
    openCampaignModal(null, tpl.content);
  }

  /* ---------- Campaign ---------- */
  function openCampaignModal(id, prefillMessage) {
    var cp = id ? SF.getCampaigns().find(function (c) { return c.id === id; }) : null;
    var segs = SF.getSegments();
    var segOptions = segs.map(function (s) {
      return '<option value="' + SF.esc(s.name) + '"' + (cp && cp.segment === s.name ? ' selected' : '') + '>' + SF.esc(s.name) + '</option>';
    }).join('');
    var schedVal = cp && cp.scheduledAt ? new Date(cp.scheduledAt).toISOString().slice(0, 16) : '';

    SF.openModal({
      title: cp ? 'Edit Campaign' : 'Buat Campaign Baru',
      large: true,
      body:
        '<div class="field"><label class="label">Nama Campaign <span class="req">*</span></label>' +
        '<input class="input" id="cp-name" value="' + SF.esc(cp ? cp.name : '') + '" placeholder="Contoh: Promo Akhir Pekan" /></div>' +
        '<div class="field"><label class="label">Pesan Promosi <span class="req">*</span></label>' +
        '<textarea class="textarea" id="cp-message" placeholder="Tulis pesan promosi...">' + SF.esc(cp ? cp.message : (prefillMessage || '')) + '</textarea></div>' +
        '<div class="form-row">' +
          '<div class="field"><label class="label">Target Pelanggan</label><select class="select" id="cp-segment">' + segOptions + '</select></div>' +
          '<div class="field"><label class="label">Jadwal Kirim (opsional)</label><input class="input" id="cp-schedule" type="datetime-local" value="' + schedVal + '" /></div>' +
        '</div>' +
        '<div class="field"><label class="switch"><input type="checkbox" id="cp-consent" ' + (cp ? 'checked' : '') + ' /><span class="switch-track"></span><span class="switch-text">Target telah menyetujui menerima pesan promosi</span></label></div>' +
        '<p class="hint">' + SF.icon('info', 12) + ' Pengiriman promosi wajib memperhatikan persetujuan pelanggan dan kebijakan platform (WhatsApp).</p>',
      footer:
        '<button class="btn btn-ghost" onclick="StayFlow.closeModal()">Batal</button>' +
        '<button class="btn btn-primary" onclick="submitCampaign(\'' + (cp ? cp.id : '') + '\')">' + SF.icon('check') + ' Simpan</button>'
    });
  }

  function submitCampaign(id) {
    var name = (document.getElementById('cp-name').value || '').trim();
    var message = (document.getElementById('cp-message').value || '').trim();
    var segment = document.getElementById('cp-segment').value;
    var schedule = document.getElementById('cp-schedule').value;
    var consent = document.getElementById('cp-consent').checked;
    if (!name || !message) { SF.toast('Nama dan pesan campaign wajib diisi', 'error'); return; }
    if (!consent) { SF.toast('Persetujuan pelanggan wajib dicentang', 'error'); return; }

    var scheduledAt = schedule ? new Date(schedule).getTime() : null;
    var status = scheduledAt ? 'scheduled' : 'draft';

    var list = SF.getCampaigns();
    if (id) {
      list = list.map(function (c) {
        if (c.id !== id) return c;
        return { id: c.id, name: name, message: message, segment: segment, scheduledAt: scheduledAt, status: c.status === 'done' ? 'done' : status, createdAt: c.createdAt, sentAt: c.sentAt };
      });
    } else {
      list.push({ id: SF.uid('cp'), name: name, message: message, segment: segment, scheduledAt: scheduledAt, status: status, createdAt: Date.now(), sentAt: null });
    }
    SF.setCampaigns(list);
    SF.closeModal();
    SF.toast('Campaign disimpan', 'success');
    SF.logActivity('Campaign "' + name + '" dibuat', 'marketing');
    SF.refresh();
  }

  function campaignDone(id) {
    var cp = SF.getCampaigns().find(function (c) { return c.id === id; });
    if (!cp) return;
    SF.confirmDialog('Tandai campaign "' + cp.name + '" sebagai Selesai (terkirim)?', function () {
      var list = SF.getCampaigns().map(function (c) {
        return c.id === id ? Object.assign({}, c, { status: 'done', sentAt: Date.now() }) : c;
      });
      SF.setCampaigns(list);
      SF.toast('Campaign ditandai selesai', 'success');
      SF.logActivity('Campaign "' + cp.name + '" selesai dikirim', 'marketing');
      SF.refresh();
    });
  }

  function campaignDelete(id) {
    var cp = SF.getCampaigns().find(function (c) { return c.id === id; });
    if (!cp) return;
    SF.confirmDialog('Hapus campaign "' + cp.name + '"?', function () {
      SF.setCampaigns(SF.getCampaigns().filter(function (c) { return c.id !== id; }));
      SF.toast('Campaign dihapus', 'success');
      SF.refresh();
    });
  }

  /* ---------- Render ---------- */
  function generatorCard() {
    var tabs = GENERATOR_TABS.map(function (g) {
      return '<button class="tab' + (mktTab === g.id ? ' active' : '') + '" onclick="setMktTab(\'' + g.id + '\')">' + g.label + '</button>';
    }).join('');
    var chips = STYLES.map(function (s) {
      return '<button class="style-chip' + (mktStyle === s.id ? ' active' : '') + '" onclick="setMktStyle(\'' + s.id + '\')">' + s.label + '</button>';
    }).join('');

    return '<div class="card">' +
      '<div class="card-head"><div><div class="card-title">Generator Konten (Simulasi AI)</div><div class="card-sub">Buat konten promosi otomatis dengan template JavaScript</div></div>' +
        '<span class="badge badge-purple">' + SF.icon('sparkles', 11) + ' AI Simulasi</span></div>' +
      '<div class="tabs">' + tabs + '</div>' +
      '<div class="card-body">' +
        '<div class="field"><label class="label">Topik / Nama Properti</label>' +
        '<input class="input" id="gen-topic" placeholder="Contoh: Apartemen Grand Cempaka" /></div>' +
        '<div class="field"><label class="label">Gaya Bahasa</label><div class="flex wrap" style="gap:8px">' + chips + '</div></div>' +
        '<div class="field"><label class="label">Hasil</label><div class="gen-output" id="gen-output">Klik "Buat Konten" untuk menghasilkan konten.</div></div>' +
        '<div class="form-actions">' +
          '<button class="btn btn-ghost" id="gen-copy" onclick="copyGenOutput()" disabled>' + SF.icon('copy') + ' Salin</button>' +
          '<button class="btn btn-primary" onclick="runGenerator()">' + SF.icon('sparkles') + ' Buat Konten</button>' +
        '</div>' +
      '</div>' +
    '</div>';
  }

  function templatesCard() {
    var list = SF.getMarketingTemplates();
    var items = list.length ? list.map(function (t) {
      var tplActions = SF.isAdmin()
        ? '<div class="flex"><button class="btn btn-soft btn-sm" onclick="useTemplate(\'' + t.id + '\')">' + SF.icon('send', 14) + ' Pakai</button>' +
          '<button class="btn btn-ghost btn-sm" onclick="openTemplateModal(\'' + t.id + '\')">' + SF.icon('edit', 14) + '</button>' +
          '<button class="btn btn-danger-soft btn-sm" onclick="deleteTemplate(\'' + t.id + '\')">' + SF.icon('trash', 14) + '</button></div>'
        : '';
      return '<div class="settings-row">' +
        '<div style="min-width:0;flex:1"><div class="settings-row-title">' + SF.esc(t.name) + '</div>' +
        '<div class="small muted" style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:420px">' + SF.esc(t.content) + '</div></div>' +
        tplActions +
      '</div>';
    }).join('') : '<div class="empty"><div class="empty-icon">' + SF.icon('file') + '</div><div class="empty-title">Belum ada template</div><div class="empty-sub">Simpan template promosi favorit Anda.</div></div>';

    return '<div class="card">' +
      '<div class="card-head"><div><div class="card-title">Template Promosi</div><div class="card-sub">Kumpulan template siap pakai</div></div>' +
      (SF.isAdmin() ? '<button class="btn btn-primary btn-sm" onclick="openTemplateModal()">' + SF.icon('plus', 14) + ' Tambah</button>' : '') + '</div>' +
      '<div class="card-body" style="padding:8px 20px">' + items + '</div>' +
    '</div>';
  }

  function segmentsCard() {
    var segs = SF.getSegments();
    var items = segs.length ? segs.map(function (s) {
      var segDel = SF.isAdmin() ? '<button class="btn btn-danger-soft btn-sm" onclick="deleteSegment(\'' + s.id + '\')">' + SF.icon('trash', 14) + '</button>' : '';
      return '<div class="settings-row">' +
        '<div><div class="settings-row-title">' + SF.esc(s.name) + '</div><div class="settings-row-desc">' + SF.esc(s.description) + '</div></div>' +
        segDel +
      '</div>';
    }).join('') : '<div class="empty"><div class="empty-icon">' + SF.icon('users') + '</div><div class="empty-title">Belum ada segmen</div></div>';

    return '<div class="card">' +
      '<div class="card-head"><div><div class="card-title">Target Pelanggan</div><div class="card-sub">Segmen audiens untuk campaign</div></div></div>' +
      '<div class="card-body" style="padding:8px 20px">' + items +
        (SF.isAdmin()
          ? '<div class="form-row mt-16" style="grid-template-columns:1fr auto;align-items:end">' +
            '<div class="field"><input class="input" id="segment-name" placeholder="Nama segmen baru..." /></div>' +
            '<div class="field"><button class="btn btn-primary" onclick="addSegment()">' + SF.icon('plus') + '</button></div>' +
            '</div>'
          : '') +
      '</div>' +
    '</div>';
  }

  function campaignList() {
    var camps = SF.getCampaigns().slice().sort(function (a, b) { return b.createdAt - a.createdAt; });
    var active = camps.filter(function (c) { return c.status !== 'done'; });
    var done = camps.filter(function (c) { return c.status === 'done'; });

    function card(cp) {
      var meta = STATUS_META[cp.status] || STATUS_META.draft;
      var actions = '';
      if (SF.isAdmin()) {
        if (cp.status === 'draft') actions += '<button class="btn btn-soft btn-sm" onclick="openCampaignModal(\'' + cp.id + '\')">' + SF.icon('calendar', 14) + ' Jadwalkan</button>';
        if (cp.status === 'scheduled') actions += '<button class="btn btn-soft btn-sm" onclick="openCampaignModal(\'' + cp.id + '\')">' + SF.icon('edit', 14) + ' Edit</button>';
        if (cp.status !== 'done') actions += '<button class="btn btn-success btn-sm" onclick="campaignDone(\'' + cp.id + '\')">' + SF.icon('check', 14) + ' Selesai</button>';
        actions += '<button class="btn btn-danger-soft btn-sm" onclick="campaignDelete(\'' + cp.id + '\')">' + SF.icon('trash', 14) + '</button>';
      }

      return '<div class="campaign-card card" style="margin-bottom:14px">' +
        '<div class="flex between wrap">' +
          '<div><div class="cell-main" style="font-size:14.5px">' + SF.esc(cp.name) + '</div>' +
          '<div class="small muted mt-8">Target: <strong>' + SF.esc(cp.segment) + '</strong> · ' +
            (cp.scheduledAt ? 'Jadwal: ' + SF.fmtDateTime(cp.scheduledAt) : 'Tanpa jadwal') +
            (cp.sentAt ? ' · Terkirim: ' + SF.fmtDateTime(cp.sentAt) : '') + '</div></div>' +
          '<span class="badge ' + meta.cls + '"><span class="dot"></span>' + meta.label + '</span>' +
        '</div>' +
        '<div class="small muted mt-8" style="white-space:pre-wrap">' + SF.esc(cp.message) + '</div>' +
        '<div class="flex wrap mt-16">' + actions + '</div>' +
      '</div>';
    }

    return '<div class="card">' +
      '<div class="card-head"><div><div class="card-title">Campaign &amp; Riwayat</div><div class="card-sub">Draft, terjadwal, dan selesai</div></div>' +
      (SF.isAdmin() ? '<button class="btn btn-primary" onclick="openCampaignModal()">' + SF.icon('plus') + ' Buat Campaign</button>' : '') + '</div>' +
      '<div class="card-body">' +
        (active.length ? active.map(card).join('') : '<div class="empty"><div class="empty-icon">' + SF.icon('megaphone') + '</div><div class="empty-title">Tidak ada campaign aktif</div><div class="empty-sub">Buat campaign promosi pertama Anda.</div></div>') +
        (done.length ? '<div class="divider"></div><div class="settings-row-title mb-16">Riwayat Campaign Selesai</div>' + done.map(card).join('') : '') +
      '</div>' +
    '</div>';
  }

  function render() {
    return '' +
    '<div class="flex between wrap mb-16">' +
      '<div><h2 style="font-size:17px;font-weight:800">Digital Marketing Automation</h2><div class="muted small">Generator konten, template, dan campaign promosi</div></div>' +
      '<div class="warning-box" style="max-width:420px">' + SF.icon('info') + '<div>Pengiriman promosi hanya ke pelanggan yang telah menyetujui, sesuai kebijakan platform.</div></div>' +
    '</div>' +
    '<div class="grid grid-2">' + generatorCard() + templatesCard() + '</div>' +
    '<div class="grid grid-sidebar section-gap">' + segmentsCard() + campaignList() + '</div>';
  }

  SF.registerView('marketing', {
    title: 'Digital Marketing',
    subtitle: 'Otomasi pemasaran dengan simulasi AI',
    staffBlocked: true,
    render: render
  });

  window.setMktTab = setMktTab;
  window.setMktStyle = setMktStyle;
  window.runGenerator = runGenerator;
  window.copyGenOutput = copyGenOutput;
  window.addSegment = addSegment;
  window.deleteSegment = deleteSegment;
  window.openTemplateModal = openTemplateModal;
  window.submitTemplate = submitTemplate;
  window.deleteTemplate = deleteTemplate;
  window.useTemplate = useTemplate;
  window.openCampaignModal = openCampaignModal;
  window.submitCampaign = submitCampaign;
  window.campaignDone = campaignDone;
  window.campaignDelete = campaignDelete;
})();
