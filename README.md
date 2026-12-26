# StayFlow

Prototype sistem manajemen bisnis properti: kelola kamar, WhatsApp, spreadsheet, dan digital marketing otomatis berbantuan AI.

- Teknologi: HTML5, CSS3, JavaScript Vanilla, LocalStorage — tanpa backend & tanpa framework
- Fitur: manajemen kamar (check-in/out, maintenance, riwayat), WhatsApp management (auto-reply, AI, simulasi percakapan), integrasi spreadsheet (ekspor CSV, simulasi sinkronisasi), marketing AI (generator konten, campaign), login + role (Admin/Staff)

## Menjalankan

Buka `index.html` di browser.

## Akun Demo

| Role  | Email              | Password  |
|-------|--------------------|-----------|
| Admin | admin@stayflow.id  | admin123  |
| Staff | staff@stayflow.id  | staff123  |

## Transaksi & Keuangan

Check-in otomatis membuat catatan transaksi (ID otomatis `TRX-YYYYMMDD-XXX`) yang terhubung ke kamar & pelanggan. Check-out **memperbarui transaksi yang sama** (tidak membuat duplikat) dengan: durasi aktual, biaya overtime (kelebihan dari estimasi), total tagihan akhir, dan pelunasan.

- Total biaya = durasi sewa × harga per jam (tarif diatur Admin di **Pengaturan → Tarif Kamar**, bisa di-override per kamar via Edit kamar).
- Pembayaran "Lunas" di check-in tidak ditagih ulang saat check-out — hanya selisih tambahan (overtime) atau pengembalian dana yang dihitung.
- Halaman **Keuangan**: pendapatan hari ini/minggu/bulan, pendapatan per metode pembayaran, total transaksi, lunas/belum dibayar, biaya overtime, diskon, tabel transaksi dengan filter (tanggal, kamar, staff, metode, status), ekspor CSV, dan cetak laporan/struk.
- **Omzet (tagihan) dipisah dari kas diterima** — transaksi belum lunas tidak dihitung sebagai pendapatan yang sudah masuk.

### Hak Akses

| Aksi                                        | Admin/Owner | Staff |
|---------------------------------------------|:-----------:|:-----:|
| Melihat seluruh laporan keuangan            | ✅ | ❌ |
| Pendapatan per metode pembayaran            | ✅ | ❌ |
| Mengatur tarif kamar & mengelola staff      | ✅ | ❌ |
| Menghapus transaksi tercatat                | ✅ | ❌ |
| Check-in / Check-out                        | ✅ | ✅ |
| Input pembayaran & cetak struk              | ✅ | ✅ |
| Melihat transaksi operasional               | ✅ | ✅ |

## Otomasi Bot dengan n8n

[n8n](https://n8n.io) dapat dipakai sebagai lapisan otomasi untuk menghubungkan StayFlow dengan layanan sungguhan (WhatsApp, Google Sheets, AI) tanpa perlu menulis backend sendiri.

### Workflow yang disarankan

**1. Bot WhatsApp auto-reply + AI**
`WhatsApp Trigger (pesan masuk)` → `OpenAI / Groq (buat balasan AI)` → `WhatsApp (kirim balasan)`

**2. Sinkronisasi data kamar ke Google Sheets**
`Cron / Webhook` → `Google Sheets (update status kamar)` → notifikasi ke admin

**3. Notifikasi check-in / check-out**
`Webhook dari StayFlow` → `WhatsApp / Email (kirim notifikasi ke admin)`

### Koneksi layanan

| Fitur StayFlow        | Node n8n                          | Keterangan                                  |
|-----------------------|-----------------------------------|---------------------------------------------|
| Simulasi chat WhatsApp| WhatsApp Business Cloud / Twilio  | Menggantikan simulasi di `js/whatsapp.js`   |
| Ekspor CSV manual     | Google Sheets                     | Menggantikan ekspor CSV di halaman Integrasi|
| Template AI (JS)      | OpenAI / Groq / model lokal       | Menggantikan generator di `js/marketing.js` |

### Menjalankan n8n

```bash
docker run -it --rm -p 5678:5678 -v n8n_data:/home/node/.n8n docker.n8n.io/n8nio/n8n
```

Lalu buka `http://localhost:5678` dan buat workflow sesuai diagram di atas.

> Catatan: prototype ini berjalan sepenuhnya di browser (simulasi, LocalStorage). n8n adalah jalur yang disiapkan untuk mengganti simulasi tersebut dengan integrasi asli — tetap patuhi kebijakan WhatsApp (gunakan API resmi, tanpa auto-join grup).

