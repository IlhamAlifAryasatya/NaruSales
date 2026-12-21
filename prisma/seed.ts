import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import bcrypt from "bcryptjs";
import { PrismaClient } from "../generated/prisma/client";
import { addDays, startOfDay, today } from "../lib/dates";
import { saveProduct } from "../lib/services/master";
import { createSale } from "../lib/services/sales";

const db = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }) });

const PRODUCTS: [sku: string, name: string, category: string, cost: number, sell: number, stock: number][] = [
  ["FW-001", "Gentle Facial Wash 100ml", "Cleanser", 28_000, 49_000, 80],
  ["TN-001", "Hydrating Toner 100ml", "Toner", 35_000, 65_000, 100],
  ["SR-001", "Niacinamide Serum 20ml", "Serum", 45_000, 89_000, 40],
  ["SM-001", "Sheet Mask Aloe Vera", "Masker", 7_000, 15_000, 120],
  ["SR-002", "Vitamin C Serum 20ml", "Serum", 52_000, 99_000, 30],
  ["SS-001", "Sunscreen SPF 50 50ml", "Sunscreen", 38_000, 72_000, 60],
  ["MS-001", "Ceramide Moisturizer 30g", "Moisturizer", 40_000, 78_000, 90],
  ["PK-001", "Paket Glowing 4 in 1", "Paket", 150_000, 259_000, 15],
  ["MW-001", "Micellar Water 200ml", "Cleanser", 32_000, 58_000, 12],
  ["LB-001", "Lip Balm SPF 15", "Bibir", 18_000, 35_000, 8],
];
const TREATMENTS: [code: string, name: string, category: string, cost: number, price: number][] = [
  ["TR-001", "Facial Basic", "Facial", 35_000, 100_000],
  ["TR-002", "Facial Acne", "Facial", 55_000, 150_000],
  ["TR-003", "Chemical Peeling", "Peeling", 90_000, 250_000],
];
const CUSTOMERS = [
  { name: "Reseller Ayu", phone: "0812-0000-0001", address: "Jl. Contoh No. 1, Bandung" },
  { name: "Toko Cantik Bandung", phone: "0812-0000-0002", address: "Jl. Contoh No. 2, Bandung" },
  { name: "Klinik Melati", phone: "0812-0000-0003", notes: "Tagihan akhir bulan" },
];

async function main() {
  if (await db.user.count()) {
    console.log("Database sudah berisi data, seed dilewati.");
    return;
  }
  const admin = await db.user.create({
    data: { name: "Owner Narumi", email: "admin@narusales.test", password: await bcrypt.hash("admin123", 10), role: "ADMIN" },
  });
  const staff = await db.user.create({
    data: { name: "Kasir Narumi", email: "kasir@narusales.test", password: await bcrypt.hash("kasir123", 10), role: "STAFF" },
  });
  const products: { id: string; sellPrice: number }[] = [];
  for (const [sku, name, category, costPrice, sellPrice, initialStock] of PRODUCTS) {
    const { id } = await saveProduct(db, { type: "PRODUCT", sku, name, category, costPrice, sellPrice, initialStock, minStock: 5 });
    products.push({ id, sellPrice });
  }
  const treatments: typeof products = [];
  for (const [sku, name, category, costPrice, sellPrice] of TREATMENTS) {
    const { id } = await saveProduct(db, { type: "TREATMENT", sku, name, category, costPrice, sellPrice, initialStock: 0, minStock: 0 });
    treatments.push({ id, sellPrice });
  }
  // Penjualan contoh bertanggal mundur, jadi stok awalnya harus tercatat lebih dulu.
  await db.stockMovement.updateMany({ data: { createdAt: startOfDay(addDays(today(), -14)) } });
  const customers = [];
  for (const data of CUSTOMERS) customers.push(await db.customer.create({ data }));

  // Contoh penjualan 14 hari terakhir. Rasio bayar: 1 = lunas, 0.4 = DP, 0 = tempo.
  for (let i = 0; i < 20; i++) {
    const date = addDays(today(), -Math.floor((19 - i) * 0.7));
    const first = products[(i * 3) % 10];
    const second = products[(i * 3 + 1) % 7];
    const lines = [{ product: first, qty: 1 + (i % 3) }];
    if (second !== first) lines.push({ product: second, qty: 1 + (i % 2) });
    if (i % 3 === 1) lines.push({ product: treatments[i % 2], qty: 1 });
    const total = lines.reduce((sum, l) => sum + l.product.sellPrice * l.qty, 0);
    const ratio = i % 7 === 3 ? 0.4 : i % 7 === 5 ? 0 : 1;
    await createSale(db, i % 2 ? staff : admin, {
      customerId: ratio < 1 || i % 3 === 0 ? customers[i % 3].id : null,
      date,
      dueDate: ratio < 1 ? addDays(date, 7) : null,
      discount: 0,
      notes: null,
      items: lines.map((l) => ({ productId: l.product.id, qty: l.qty, discount: 0 })),
      payment: { amount: Math.round(total * ratio), method: (["CASH", "QRIS", "TRANSFER"] as const)[i % 3] },
      expectedTotal: total,
    });
  }
  console.log("Seed selesai.\n  Admin: admin@narusales.test / admin123\n  Kasir: kasir@narusales.test / kasir123");
}

main().finally(() => db.$disconnect());
