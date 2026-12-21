# NaruSales

Aplikasi web pencatatan dan laporan penjualan untuk Narumi Skincare. Kasir mencatat transaksi secepat mungkin, owner memantau omzet, laba kotor, piutang, dan stok, tanpa istilah akuntansi.

## Fitur

- **Penjualan:** produk dan treatment dalam satu faktur, input cepat dengan keyboard atau scanner barcode, diskon persen per item dan per faktur, pembayaran lunas, DP, atau tempo
- **Bukti pembayaran:** upload foto saat transaksi, saat mencatat cicilan, atau menyusul dari detail faktur
- **Piutang:** cicilan sampai lunas, penanda faktur lewat tempo
- **Stok:** berkurang otomatis saat terjual, kembali saat faktur dibatalkan, restock dan penyesuaian tercatat di mutasi stok
- **Laporan:** ringkasan, produk, treatment, per pelanggan, dan piutang, dengan ekspor Excel dan PDF
- **Cetak:** faktur A4 dan struk thermal 80 mm (PDF)
- **Dua peran:** Admin / Owner dan Staf / Kasir

| | Admin | Staf |
| --- | --- | --- |
| Transaksi, pembayaran, pelanggan | Semua | Milik sendiri dan 7 hari terakhir |
| Dashboard | Seluruh toko | Penjualan sendiri |
| Harga modal, laba, laporan | Ya | Tidak |
| Kelola produk, treatment, stok, pengguna | Ya | Tidak |
| Batalkan faktur | Ya | Tidak |

## Menjalankan

Butuh Node.js 22 atau lebih baru dan PostgreSQL.

```bash
npm install
cp .env.example .env    # lalu isi AUTH_SECRET
npm run db:local        # nyalakan database lokal dan buat tabel
npm run db:seed         # isi data contoh (opsional)
npm run dev             # buka http://localhost:3000
```

`npm run dev` otomatis menyalakan database lokal di port 5433 dengan data di folder `.pgdata`. PostgreSQL lain di komputer tidak terpengaruh.

Akun contoh dari seed:

| Peran | Email | Password |
| --- | --- | --- |
| Admin | `admin@narusales.test` | `admin123` |
| Kasir | `kasir@narusales.test` | `kasir123` |

Ganti kedua password ini di menu Pengguna sebelum dipakai sungguhan.

Nama, alamat, dan telepon toko di faktur diatur lewat `STORE_NAME`, `STORE_ADDRESS`, dan `STORE_PHONE` di `.env`.

## Online di Vercel

1. Import repo ini di [vercel.com/new](https://vercel.com/new).
2. Di tab Storage, buat database **Neon** dengan region Singapore dan hubungkan ke project. `DATABASE_URL` terisi otomatis.
3. Di Settings > Environment Variables, tambahkan `AUTH_SECRET` (acak, minimal 32 karakter) serta `STORE_NAME`, `STORE_ADDRESS`, dan `STORE_PHONE`.
4. Deploy ulang. Tabel dibuat otomatis saat build.
5. Buat admin pertama dari komputer, dengan `DATABASE_URL` di `.env` diarahkan ke Neon:

```bash
npm run db:admin -- email@toko.com password-kuat "Nama Owner"
```

Jangan jalankan `db:seed` di database online karena password akun contohnya tertulis di halaman ini.

## Pintasan di Penjualan Baru

| Tombol | Fungsi |
| --- | --- |
| `F2` | Cari produk atau treatment |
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

Next.js (App Router), TypeScript, Tailwind CSS, Prisma, PostgreSQL, Auth.js, Zod, React Hook Form, TanStack Table, Recharts.

- Nilai uang disimpan sebagai bilangan bulat Rupiah, maksimal Rp 2 miliar per faktur.
- Batas hari mengikuti WIB.
- Harga jual dan modal disalin ke setiap item saat transaksi, jadi laporan lama tidak berubah saat harga produk diperbarui.
