import type { PrismaClient } from "@/generated/prisma/client";
import { dateFilter, startOfDay, toDay, today, type DayRange } from "@/lib/dates";
import { GENERAL_CUSTOMER, STATUS_LABEL } from "@/lib/labels";
import { allocate } from "@/lib/money";
import type { Report, ReportKind } from "@/lib/report-types";
import type { Actor } from "./access";

const sumOf = <T>(list: T[], pick: (item: T) => number) => list.reduce((sum, item) => sum + pick(item), 0);

function upsert<T>(map: Map<string, T>, key: string, initial: () => T) {
  let value = map.get(key);
  if (!value) map.set(key, (value = initial()));
  return value;
}

async function summaryReport(db: PrismaClient, range: DayRange): Promise<Report> {
  const sales = await db.sale.findMany({
    where: { isDeleted: false, date: dateFilter(range) },
    orderBy: { date: "asc" },
    select: { date: true, totalAmount: true, items: { select: { qty: true, unitCost: true } } },
  });
  const days = new Map<string, { count: number; revenue: number; cost: number }>();
  for (const sale of sales) {
    const row = upsert(days, toDay(sale.date), () => ({ count: 0, revenue: 0, cost: 0 }));
    row.count += 1;
    row.revenue += sale.totalAmount;
    row.cost += sumOf(sale.items, (i) => i.unitCost * i.qty);
  }
  const rows = [...days].map(([day, r]) => ({ date: startOfDay(day), ...r, profit: r.revenue - r.cost }));
  const totals = {
    count: sumOf(rows, (r) => r.count),
    revenue: sumOf(rows, (r) => r.revenue),
    cost: sumOf(rows, (r) => r.cost),
    profit: sumOf(rows, (r) => r.profit),
  };
  return {
    kind: "ringkasan",
    title: "Laporan Ringkasan Penjualan",
    range,
    summary: [
      { label: "Total Omzet", value: totals.revenue, type: "money" },
      { label: "Total Modal", value: totals.cost, type: "money" },
      { label: "Laba Kotor", value: totals.profit, type: "money" },
      { label: "Jumlah Transaksi", value: totals.count, type: "number" },
    ],
    columns: [
      { key: "date", label: "Tanggal", type: "date" },
      { key: "count", label: "Transaksi", type: "number" },
      { key: "revenue", label: "Omzet", type: "money" },
      { key: "cost", label: "Modal", type: "money" },
      { key: "profit", label: "Laba Kotor", type: "money" },
    ],
    rows,
    totals,
  };
}

async function productReport(db: PrismaClient, range: DayRange): Promise<Report> {
  const sales = await db.sale.findMany({
    where: { isDeleted: false, date: dateFilter(range) },
    select: {
      totalAmount: true,
      items: {
        select: {
          productId: true,
          qty: true,
          unitCost: true,
          subtotal: true,
          product: { select: { sku: true, name: true } },
        },
      },
    },
  });
  const products = new Map<string, { sku: string; name: string; qty: number; revenue: number; cost: number }>();
  for (const sale of sales) {
    // Diskon faktur dibagi proporsional ke item agar total laporan ini sama dengan Ringkasan.
    const net = allocate(sale.totalAmount, sale.items.map((i) => i.subtotal));
    sale.items.forEach((item, index) => {
      const row = upsert(products, item.productId, () => ({ ...item.product, qty: 0, revenue: 0, cost: 0 }));
      row.qty += item.qty;
      row.revenue += net[index];
      row.cost += item.unitCost * item.qty;
    });
  }
  const rows = [...products.values()]
    .map((r) => ({ ...r, profit: r.revenue - r.cost }))
    .sort((a, b) => b.revenue - a.revenue);
  return {
    kind: "produk",
    title: "Laporan Penjualan per Produk",
    range,
    summary: [],
    columns: [
      { key: "sku", label: "SKU", type: "text" },
      { key: "name", label: "Produk", type: "text", width: 2.2 },
      { key: "qty", label: "Qty Terjual", type: "number" },
      { key: "revenue", label: "Omzet", type: "money" },
      { key: "cost", label: "Modal", type: "money" },
      { key: "profit", label: "Laba Kotor", type: "money" },
    ],
    rows,
    totals: {
      qty: sumOf(rows, (r) => r.qty),
      revenue: sumOf(rows, (r) => r.revenue),
      cost: sumOf(rows, (r) => r.cost),
      profit: sumOf(rows, (r) => r.profit),
    },
  };
}

async function customerReport(db: PrismaClient, range: DayRange): Promise<Report> {
  const sales = await db.sale.findMany({
    where: { isDeleted: false, date: dateFilter(range) },
    select: {
      customerId: true,
      totalAmount: true,
      paidAmount: true,
      customer: { select: { name: true, phone: true } },
    },
  });
  const customers = new Map<string, { name: string; phone: string | null; count: number; total: number; paid: number }>();
  for (const sale of sales) {
    const row = upsert(customers, sale.customerId ?? "", () => ({
      name: sale.customer?.name ?? GENERAL_CUSTOMER,
      phone: sale.customer?.phone ?? null,
      count: 0,
      total: 0,
      paid: 0,
    }));
    row.count += 1;
    row.total += sale.totalAmount;
    row.paid += sale.paidAmount;
  }
  const rows = [...customers.values()]
    .map((r) => ({ ...r, remaining: r.total - r.paid }))
    .sort((a, b) => b.total - a.total);
  return {
    kind: "pelanggan",
    title: "Laporan Penjualan per Pelanggan",
    range,
    summary: [],
    columns: [
      { key: "name", label: "Pelanggan", type: "text", width: 2 },
      { key: "phone", label: "No. HP", type: "text" },
      { key: "count", label: "Transaksi", type: "number" },
      { key: "total", label: "Total Belanja", type: "money" },
      { key: "paid", label: "Dibayar", type: "money" },
      { key: "remaining", label: "Sisa Tagihan", type: "money" },
    ],
    rows,
    totals: {
      count: sumOf(rows, (r) => r.count),
      total: sumOf(rows, (r) => r.total),
      paid: sumOf(rows, (r) => r.paid),
      remaining: sumOf(rows, (r) => r.remaining),
    },
  };
}

async function receivableReport(db: PrismaClient): Promise<Report> {
  const sales = await db.sale.findMany({
    where: { isDeleted: false, paymentStatus: { not: "PAID" } },
    // Jatuh tempo terdekat dulu, faktur tanpa jatuh tempo di akhir.
    orderBy: [{ dueDate: { sort: "asc", nulls: "last" } }, { date: "asc" }],
    include: { customer: { select: { name: true } } },
  });
  const now = startOfDay(today());
  const rows = sales.map((s) => ({
    invoice: s.invoiceNumber,
    date: s.date,
    customer: s.customer?.name ?? GENERAL_CUSTOMER,
    dueDate: s.dueDate,
    status: s.dueDate && s.dueDate < now ? "Lewat Tempo" : STATUS_LABEL[s.paymentStatus],
    total: s.totalAmount,
    paid: s.paidAmount,
    remaining: s.totalAmount - s.paidAmount,
  }));
  return {
    kind: "piutang",
    title: "Daftar Piutang Belum Lunas",
    range: null,
    summary: [],
    columns: [
      { key: "invoice", label: "No. Faktur", type: "text", width: 1.6 },
      { key: "date", label: "Tanggal", type: "date" },
      { key: "customer", label: "Pelanggan", type: "text", width: 1.4 },
      { key: "dueDate", label: "Jatuh Tempo", type: "date" },
      { key: "status", label: "Status", type: "text" },
      { key: "total", label: "Total", type: "money" },
      { key: "paid", label: "Dibayar", type: "money" },
      { key: "remaining", label: "Sisa Tagihan", type: "money" },
    ],
    rows,
    totals: {
      total: sumOf(rows, (r) => r.total),
      paid: sumOf(rows, (r) => r.paid),
      remaining: sumOf(rows, (r) => r.remaining),
    },
  };
}

/** Khusus admin: pemanggil wajib memeriksa peran lebih dulu. */
export function buildReport(db: PrismaClient, kind: ReportKind, range: DayRange) {
  switch (kind) {
    case "ringkasan":
      return summaryReport(db, range);
    case "produk":
      return productReport(db, range);
    case "pelanggan":
      return customerReport(db, range);
    case "piutang":
      return receivableReport(db);
  }
}

/** Admin melihat angka seluruh toko, staf hanya penjualannya sendiri. Tidak memuat data modal. */
export async function getDashboard(db: PrismaClient, actor: Actor) {
  const now = today();
  const month = { from: `${now.slice(0, 7)}-01`, to: now };
  const own = actor.role === "ADMIN" ? {} : { userId: actor.id };
  const [sales, receivables, lowStock] = await Promise.all([
    db.sale.findMany({
      where: { ...own, isDeleted: false, date: dateFilter(month) },
      select: {
        date: true,
        totalAmount: true,
        items: { select: { productId: true, qty: true, product: { select: { name: true } } } },
      },
    }),
    db.sale.findMany({
      where: { ...own, isDeleted: false, paymentStatus: { not: "PAID" } },
      select: { totalAmount: true, paidAmount: true, dueDate: true },
    }),
    db.product.findMany({
      where: { isDeleted: false, stock: { lte: db.product.fields.minStock } },
      orderBy: { stock: "asc" },
      select: { id: true, name: true, sku: true, stock: true, minStock: true },
    }),
  ]);
  const todaySales = sales.filter((s) => toDay(s.date) === now);
  const products = new Map<string, { name: string; qty: number }>();
  for (const item of sales.flatMap((s) => s.items)) {
    upsert(products, item.productId, () => ({ name: item.product.name, qty: 0 })).qty += item.qty;
  }
  const startToday = startOfDay(now);
  return {
    today: { revenue: sumOf(todaySales, (s) => s.totalAmount), count: todaySales.length },
    month: { revenue: sumOf(sales, (s) => s.totalAmount), count: sales.length },
    receivable: {
      total: sumOf(receivables, (s) => s.totalAmount - s.paidAmount),
      count: receivables.length,
      overdue: receivables.filter((s) => s.dueDate && s.dueDate < startToday).length,
    },
    topProducts: [...products.values()].sort((a, b) => b.qty - a.qty).slice(0, 5),
    lowStock,
  };
}
