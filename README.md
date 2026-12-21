# NaruSales

Aplikasi web pencatatan dan laporan penjualan untuk Narumi Skincare. Kasir mencatat transaksi secepat mungkin, owner memantau omzet, laba kotor, piutang, dan stok, tanpa istilah akuntansi.

## Fitur

- **Penjualan:** input cepat dengan keyboard atau scanner barcode, diskon per item dan per faktur (Rp atau %), pembayaran lunas, DP, atau tempo
- **Piutang:** cicilan sampai lunas, penanda faktur lewat tempo
- **Stok:** berkurang otomatis saat terjual, kembali saat faktur dibatalkan, restock dan penyesuaian tercatat di mutasi stok
- **Laporan:** ringkasan, per produk, per pelanggan, dan piutang, dengan ekspor Excel dan PDF
- **Cetak:** faktur A4 dan struk thermal 80 mm (PDF)
- **Dua peran:** Admin / Owner dan Staf / Kasir

| | Admin | Staf |
| --- | --- | --- |
| Transaksi, pembayaran, pelanggan | Semua | Milik sendiri dan 7 hari terakhir |
| Dashboard | Seluruh toko | Penjualan sendiri |
| Harga modal, laba, laporan | Ya | Tidak |
| Kelola produk, stok, pengguna | Ya | Tidak |
| Batalkan faktur | Ya | Tidak |

## Menjalankan

Butuh Node.js 22 atau lebih baru.

```bash
npm install
cp .env.example .env    # lalu isi AUTH_SECRET
npm run db:deploy       # buat tabel
npm run db:seed         # isi data contoh
npm run dev             # buka http://localhost:3000
```

Akun contoh dari seed:

| Peran | Email | Password |
| --- | --- | --- |
| Admin | `admin@narusales.test` | `admin123` |
| Kasir | `kasir@narusales.test` | `kasir123` |

Ganti kedua password ini di menu Pengguna sebelum dipakai sungguhan.

Nama, alamat, dan telepon toko di faktur diatur lewat `STORE_NAME`, `STORE_ADDRESS`, dan `STORE_PHONE` di `.env`.

## Pintasan di Penjualan Baru

| Tombol | Fungsi |
| --- | --- |
| `F2` | Cari produk |
| `F4` | Cari pelanggan |
| `F8` | Uang diterima / nominal DP |
| `F9` | Simpan transaksi |
| `Enter` | Pilih produk, lalu kembali ke pencarian dari kolom Qty |

## Perintah lain

```bash
npm test             # tes logika penjualan, pembayaran, stok, dan laporan
npm run lint
npm run typecheck
npm run build && npm start
```

## Teknis

Next.js (App Router), TypeScript, Tailwind CSS, Prisma, SQLite, Auth.js, Zod, React Hook Form, TanStack Table, Recharts.

- Nilai uang disimpan sebagai bilangan bulat Rupiah, maksimal Rp 2 miliar per faktur.
- Batas hari mengikuti WIB.
- Harga jual dan modal disalin ke setiap item saat transaksi, jadi laporan lama tidak berubah saat harga produk diperbarui.
- Semua data ada di satu file `dev.db`. Cadangkan file ini secara berkala.
