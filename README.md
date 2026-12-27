# StayFlow

Prototype sistem manajemen bisnis properti: kelola kamar, WhatsApp, spreadsheet, dan digital marketing otomatis berbantuan AI.

- Teknologi: HTML5, CSS3, JavaScript Vanilla, LocalStorage — tanpa backend & tanpa framework
- Fitur: manajemen kamar (check-in/out, maintenance, riwayat), WhatsApp management (auto-reply, AI, simulasi percakapan, DP & closing), integrasi spreadsheet (ekspor CSV, simulasi sinkronisasi), marketing AI (generator konten, campaign), login + role (Admin/Staff), multi-cabang, gaji staff, pencatatan identitas (umur + foto KTP)

## Menjalankan

Buka `index.html` di browser.

## Akun Demo

| Role  | Email/Username    | Password  |
|-------|-------------------|-----------|
| Admin | admin@stayflow.id | admin123  |
| Staff | staff@stayflow.id / staffops | staff123 |

## Dashboard Staff & Operasional

Sistem memiliki **dua dashboard terpisah** dengan sumber data yang sama (LocalStorage):

- **Dashboard Owner** (`#dashboard`) — bisnis, harga, staff, transaksi, laporan keuangan, WhatsApp, AI, spreadsheet, marketing.
- **Dashboard Staff** (`#staff`) — kamar, check-in/out, pembayaran, housekeeping, data pelanggan, kas shift, laporan kerja.

Setelah login, Admin otomatis diarahkan ke Dashboard Owner dan Staff ke Dashboard Staff.

### Housekeeping
Setelah check-out, kamar otomatis berstatus **Perlu Dibersihkan** → staff menekan *Mulai Pembersihan* (status *Sedang Dibersihkan*) → menyelesaikan 6 checklist → kamar kembali **Tersedia**. Waktu & identitas staff tersimpan, dan Owner melihat laporan housekeeping di halaman Keuangan.

### Kas Shift
Staff memulai shift dengan saldo awal; pemasukan (Tunai/QRIS/Transfer/E-wallet) tercatat otomatis dari pembayaran, pengeluaran opsional (jika diizinkan Admin). Penutupan shift membandingkan *kas sistem − kas aktual = selisih* (wajib keterangan bila ada selisih) + laporan serah terima. Status: **Shift Aktif → Menunggu Pemeriksaan → Shift Selesai** (Owner yang memeriksa).

### Notifikasi & Aktivitas
Ikon lonceng menampilkan notifikasi operasional otomatis (check-out mendekati/terlambat, antrean housekeeping, tagihan belum lunas, maintenance, laporan shift). Semua aktivitas staff tercatat di log (staff, jenis, data, waktu, nomor kamar) dan tidak dapat dihapus oleh Staff.

### Identitas Tamu (Umur & Foto KTP)
Form check-in (tunggal & grup) mewajibkan **nama lengkap, umur, dan upload foto KTP**. Foto dikompresi otomatis di sisi klien (canvas → JPEG) agar muat di LocalStorage, lalu disimpan pada transaksi (atau booking untuk reservasi grup). Umur & foto KTP tampil di modal check-out, struk, dan detail reservasi grup.

### Multi-Cabang / Multi-Lokasi
Owner dapat membuka **cabang baru** (Pengaturan → Cabang / Lokasi) dan berpindah antar cabang lewat dropdown di pojok kanan atas. Setiap cabang punya **data terpisah**: kamar, transaksi, reservasi, kas shift, dan WhatsApp. Data lama otomatis dimigrasikan ke cabang utama saat fitur pertama kali aktif.

### Gaji Staff (Payroll)
Halaman **Gaji Staff** (khusus Owner) menghitung gaji dengan skema fleksibel: **harian**, **per-shift**, **fee per kamar dibersihkan**, atau **on-call**. Satuan kerja dihitung otomatis dari laporan kas shift yang sudah diperiksa Owner dan riwayat housekeeping, lalu dicatat sebagai pembayaran (atau catatan manual untuk bonus/potongan).

### Pengeluaran Air & Listrik
Pencatatan pengeluaran operasional di **Kas Shift** kini memakai kategori (Umum, Air, Listrik, Lainnya). Rincian per kategori tampil di laporan penutupan shift dan detail shift Owner, sehingga biaya air/listrik harian mudah dipantau.

### DP & Closing di WhatsApp
Simulasi chat WhatsApp kini punya alur **DP → Closing → Lost**: Owner mencatat DP (uang muka), menandai closing saat deal terkunci, atau lost. Status deal tampil sebagai badge di header chat, dan DP tercatat di percakapan + log aktivitas.

## Reservasi Grup (Multi-Room Booking)

Satu **Booking ID** (`RSV-YYYYMMDD-XXX`) dapat memuat beberapa kamar, tiap kamar punya **ID transaksi sendiri** (`TRX-...`), penghuni, durasi, harga, estimasi & check-out aktual masing-masing.

- **Pemilihan banyak kamar** di form *Reservasi Grup* (hanya kamar tersedia), dengan penghuni, jumlah tamu, durasi, harga, dan estimasi check-out per kamar — total dihitung otomatis. Biaya tamu tambahan dihitung per kamar sesuai jumlah tamunya.
- **Pembayaran gabungan**: satu pembayaran (ID unik `PAY-YYYYMMDD-XXX`) dapat dialokasikan ke beberapa transaksi kamar. Validasi anti ganda: total alokasi ≤ nominal, alokasi per kamar ≤ sisa tagihan, dan pembayaran yang sama tidak bisa diproses dua kali. Pendapatan Owner dihitung dari alokasi sehingga **tidak dobel**.
- **Check-out terpisah**: setiap kamar check-out sendiri-sendiri; overtime hanya menambah tagihan kamar yang terlambat.
- **Pembatalan per kamar** tidak membatalkan seluruh reservasi; refund tercatat dengan nominal, alasan, waktu & staff.
- Owner melihat ringkasan reservasi (jumlah, kamar dipesan, tagihan, diterima, refund, pembayaran gabungan, sisa) dan dapat membuka detail Booking ID untuk seluruh transaksi, pembayaran, dan refund di dalamnya.
- Buku besar: `stayflow_bookings`, `stayflow_payments` (alokasi ke banyak transaksi), `stayflow_refunds` — tagihan, pembayaran, dan refund selalu dipisah.

## Transaksi & Keuangan

Check-in otomatis membuat catatan transaksi (ID otomatis `TRX-YYYYMMDD-XXX`) yang terhubung ke kamar & pelanggan. Check-out **memperbarui transaksi yang sama** (tidak membuat duplikat) dengan: durasi aktual, biaya overtime (kelebihan dari estimasi), total tagihan akhir, dan pelunasan.

- Total biaya = durasi sewa × harga per jam (tarif diatur Admin di **Pengaturan → Tarif Kamar**, bisa di-override per kamar via Edit kamar).
- **Jumlah tamu & biaya tamu tambahan**: form check-in (tunggal & grup) mencatat jumlah tamu dan nama tamu kedua (opsional). Tamu ke-2 dan seterusnya dikenai biaya tambahan sesuai pengaturan **Pengaturan → Tarif Kamar → Biaya Tamu Tambahan** (isi 0 bila gratis). Biaya ini terpisah dari overtime dan tampil di struk, tabel keuangan, dan ekspor CSV.
- **QRIS (simulasi)**: memilih metode QRIS di form pembayaran (check-in, check-out, transaksi, reservasi grup) menampilkan kode QR statis simulasi — bukan QR asli. Untuk QRIS sungguhan, hubungkan ke payment gateway atau n8n.
- Pembayaran "Lunas" di check-in tidak ditagih ulang saat check-out — hanya selisih tambahan (overtime) atau pengembalian dana yang dihitung.
- Halaman **Keuangan**: pendapatan hari ini/minggu/bulan, pendapatan per metode pembayaran, total transaksi, lunas/belum dibayar, biaya overtime, diskon, tabel transaksi dengan filter (tanggal, kamar, staff, metode, status), ekspor CSV, dan cetak laporan/struk.
- Halaman **Transaksi** staff menampilkan transaksi miliknya secara default (bisa dimatikan lewat toggle *Transaksi Saya*); Admin melihat seluruh transaksi.
- **Omzet (tagihan) dipisah dari kas diterima** — transaksi belum lunas tidak dihitung sebagai pendapatan yang sudah masuk.

### Hak Akses

| Aksi                                        | Admin/Owner | Staff |
|---------------------------------------------|:-----------:|:-----:|
| Melihat seluruh laporan keuangan            | ✅ | ❌ |
| Pendapatan per metode pembayaran            | ✅ | ❌ |
| Mengatur tarif kamar & mengelola staff      | ✅ | ❌ |
| Menghapus transaksi tercatat                | ✅ | ❌ |
| Rekap per staff, laporan kas & housekeeping | ✅ | ❌ |
| Check-in / Check-out                        | ✅ | ✅ |
| Housekeeping (mulai, checklist, selesai)    | ✅ | ✅ |
| Tandai kamar maintenance                    | ✅ | ❌ |
| Kas shift & laporan shift                   | ✅ | ✅ (shift sendiri) |
| Proses pembayaran & cetak struk             | ✅ | ✅ |
| Lihat transaksi operasional & pelanggan     | ✅ | ✅ |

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

