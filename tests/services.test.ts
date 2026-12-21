import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { addDays, startOfDay, today } from "@/lib/dates";
import { adjustStock, deleteCustomer, deleteProduct, saveProduct, saveUser } from "@/lib/services/master";
import { buildReport, getDashboard } from "@/lib/services/reports";
import { getProof, saveProof } from "@/lib/services/proofs";
import { addPayment, cancelSale, createSale } from "@/lib/services/sales";
import { proofSchema } from "@/lib/schemas";
import { createTestDb, saleInput } from "./helpers";

let t: Awaited<ReturnType<typeof createTestDb>>;
beforeEach(async () => {
  t = await createTestDb();
});
afterAll(() => t.db.$disconnect());

const line = (productId: string, qty: number, discount = 0) => ({ productId, qty, discount });
const stockOf = async (id: string) => (await t.db.product.findUniqueOrThrow({ where: { id } })).stock;
const range = { from: today(), to: today() };
const pay = (saleId: string, amount: number) => ({
  saleId, amount, date: today(), method: "CASH" as const, notes: null,
});
const unpaid = { payment: { amount: 0, method: "CASH" as const } };

describe("penjualan", () => {
  it("menyimpan total, snapshot harga, stok, mutasi, dan pembayaran", async () => {
    const { id, invoiceNumber } = await createSale(
      t.db,
      t.staff,
      saleInput([line(t.a.id, 2, 1_000), line(t.b.id, 1)], 20_333, {
        discount: 2_000,
        payment: { amount: 5_000, method: "QRIS" },
      }),
    );
    const sale = await t.db.sale.findUniqueOrThrow({ where: { id }, include: { items: true, payments: true } });
    expect(invoiceNumber).toBe(`INV-${today().replaceAll("-", "")}-0001`);
    expect(sale).toMatchObject({ subtotal: 22_333, totalAmount: 20_333, paidAmount: 5_000, paymentStatus: "PARTIAL" });
    expect(sale.items.find((i) => i.productId === t.a.id)).toMatchObject({
      unitPrice: 10_000, unitCost: 6_000, subtotal: 19_000,
    });
    expect(sale.payments).toMatchObject([{ amount: 5_000, method: "QRIS" }]);
    expect(await stockOf(t.a.id)).toBe(8);
    expect(await t.db.stockMovement.findMany({ where: { productId: t.a.id } })).toMatchObject([
      { qtyChange: -2, reason: `SALE: ${invoiceNumber}` },
    ]);
  });

  it("membatalkan semuanya bila satu produk kekurangan stok", async () => {
    const input = saleInput([line(t.a.id, 1), line(t.b.id, 6)], 29_998);
    await expect(createSale(t.db, t.staff, input)).rejects.toThrow("Stok B tidak cukup");
    expect(await t.db.sale.count()).toBe(0);
    expect(await t.db.payment.count()).toBe(0);
    expect(await t.db.stockMovement.count()).toBe(0);
    expect(await stockOf(t.a.id)).toBe(10);
  });

  it("menjumlahkan baris produk yang sama saat cek stok", async () => {
    const input = saleInput([line(t.b.id, 3), line(t.b.id, 3)], 19_998);
    await expect(createSale(t.db, t.staff, input)).rejects.toThrow("tidak cukup");
  });

  it("aman saat banyak kasir menyimpan bersamaan", async () => {
    const results = await Promise.allSettled(
      Array.from({ length: 8 }, () => createSale(t.db, t.staff, saleInput([line(t.b.id, 1)], 3_333))),
    );
    expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(5);
    expect(await stockOf(t.b.id)).toBe(0);
    const numbers = (await t.db.sale.findMany()).map((s) => s.invoiceNumber.slice(-4)).sort();
    expect(numbers).toEqual(["0001", "0002", "0003", "0004", "0005"]);
  });

  it("menolak input yang tidak masuk akal", async () => {
    const items = [line(t.a.id, 1)];
    const attempt = (...args: Parameters<typeof saleInput>) => expect(createSale(t.db, t.staff, saleInput(...args)));
    await attempt(items, 9_000).rejects.toThrow("Harga produk");
    await attempt(items, 10_000, { payment: { amount: 10_001, method: "CASH" } }).rejects.toThrow("melebihi total");
    await attempt([line(t.a.id, 1, 10_001)], 0).rejects.toThrow("melebihi harganya");
    await attempt(items, 0, { discount: 10_001 }).rejects.toThrow("melebihi subtotal");
    await attempt(items, 10_000, { date: addDays(today(), 1) }).rejects.toThrow("masa depan");
  });
});

describe("treatment", () => {
  it("dijual tanpa stok dan laporannya terpisah dari produk", async () => {
    const facial = await saveProduct(t.db, {
      type: "TREATMENT", sku: "TR", name: "Facial", category: null, costPrice: 30_000, sellPrice: 100_000, minStock: 0, initialStock: 9,
    });
    const { id } = await createSale(
      t.db, t.staff, saleInput([line(t.a.id, 1), line(facial.id, 3)], 279_000, { discount: 31_000 }),
    );
    expect(await stockOf(facial.id)).toBe(0);
    expect(await t.db.stockMovement.count({ where: { productId: facial.id } })).toBe(0);
    const [summary, products, treatments] = await Promise.all(
      (["ringkasan", "produk", "treatment"] as const).map((kind) => buildReport(t.db, kind, range)),
    );
    expect(products.totals).toMatchObject({ qty: 1, revenue: 9_000, cost: 6_000 });
    expect(treatments.totals).toMatchObject({ qty: 3, revenue: 270_000, cost: 90_000 });
    expect(summary.totals).toMatchObject({ product: 9_000, treatment: 270_000, revenue: 279_000 });
    await expect(adjustStock(t.db, { productId: facial.id, type: "IN", qty: 1, reason: "RESTOCK", note: null })).rejects.toThrow();
    await cancelSale(t.db, t.admin, id);
    expect(await stockOf(facial.id)).toBe(0);
    expect(await stockOf(t.a.id)).toBe(10);
  });
});

describe("pembayaran", () => {
  it("mencicil sampai lunas dan menolak kelebihan bayar", async () => {
    const { id } = await createSale(t.db, t.staff, saleInput([line(t.a.id, 1)], 10_000, unpaid));
    const status = async () => (await t.db.sale.findUniqueOrThrow({ where: { id } })).paymentStatus;
    expect(await status()).toBe("UNPAID");
    await addPayment(t.db, t.staff, pay(id, 4_000));
    expect(await status()).toBe("PARTIAL");
    await expect(addPayment(t.db, t.staff, pay(id, 6_001))).rejects.toThrow("sisa tagihan Rp 6.000");
    await addPayment(t.db, t.staff, pay(id, 6_000));
    expect(await status()).toBe("PAID");
    await expect(addPayment(t.db, t.staff, pay(id, 1))).rejects.toThrow("sudah lunas");
  });

  it("staf tidak bisa menyentuh faktur lama milik kasir lain", async () => {
    const { id } = await createSale(t.db, t.other, saleInput([line(t.a.id, 1)], 10_000, unpaid));
    await t.db.sale.update({ where: { id }, data: { date: startOfDay(addDays(today(), -30)) } });
    await expect(addPayment(t.db, t.staff, pay(id, 1_000))).rejects.toThrow("tidak ditemukan");
    await expect(addPayment(t.db, t.other, pay(id, 1_000))).resolves.toEqual({ remaining: 9_000 });
  });
});

describe("bukti pembayaran", () => {
  const jpeg = (...rest: number[]) => new Uint8Array([0xff, 0xd8, 0xff, ...rest]);
  const paymentOf = async (saleId: string) => (await t.db.payment.findFirstOrThrow({ where: { saleId } })).id;

  it("tersimpan bersama transaksi, dan hanya admin yang boleh mengganti", async () => {
    const { id } = await createSale(
      t.db, t.staff, saleInput([line(t.a.id, 1)], 10_000, { payment: { amount: 10_000, method: "TRANSFER", proof: jpeg(1) } }),
    );
    const paymentId = await paymentOf(id);
    expect([...(await getProof(t.db, t.staff, paymentId))!]).toEqual([...jpeg(1)]);
    await expect(saveProof(t.db, t.staff, { paymentId, image: jpeg(2) })).rejects.toThrow("Minta admin");
    await saveProof(t.db, t.admin, { paymentId, image: jpeg(2) });
    expect([...(await getProof(t.db, t.staff, paymentId))!]).toEqual([...jpeg(2)]);
  });

  it("bisa menyusul, tapi bukti faktur lama kasir lain tidak terbaca", async () => {
    const { id } = await createSale(t.db, t.other, saleInput([line(t.a.id, 1)], 10_000));
    const paymentId = await paymentOf(id);
    await saveProof(t.db, t.other, { paymentId, image: jpeg(3) });
    await t.db.sale.update({ where: { id }, data: { date: startOfDay(addDays(today(), -30)) } });
    expect(await getProof(t.db, t.staff, paymentId)).toBeNull();
    expect(await getProof(t.db, t.other, paymentId)).not.toBeNull();
  });

  it("menolak file selain JPEG dan yang terlalu besar", () => {
    const valid = (image: unknown) => proofSchema.safeParse({ paymentId: "x", image }).success;
    expect(valid(jpeg(1))).toBe(true);
    expect(valid(new TextEncoder().encode("<svg onload=alert(1)>"))).toBe(false);
    expect(valid("data:image/jpeg;base64,xx")).toBe(false);
    const big = new Uint8Array(2_000_001);
    big.set(jpeg());
    expect(valid(big)).toBe(false);
  });
});

describe("pembatalan", () => {
  it("mengembalikan stok sekali saja dan keluar dari laporan", async () => {
    const { id } = await createSale(t.db, t.staff, saleInput([line(t.a.id, 3)], 30_000));
    await expect(cancelSale(t.db, t.staff, id)).rejects.toThrow("Hanya admin");
    await cancelSale(t.db, t.admin, id);
    await expect(cancelSale(t.db, t.admin, id)).rejects.toThrow("sudah dibatalkan");
    expect(await stockOf(t.a.id)).toBe(10);
    expect((await buildReport(t.db, "ringkasan", range)).totals.revenue).toBe(0);
    const next = await createSale(t.db, t.staff, saleInput([line(t.a.id, 1)], 10_000));
    expect(next.invoiceNumber).toMatch(/-0002$/);
  });
});

describe("laporan", () => {
  it("total konsisten antar laporan dan laba lama tidak berubah saat harga berubah", async () => {
    await createSale(
      t.db,
      t.staff,
      saleInput([line(t.a.id, 2), line(t.b.id, 3)], 29_000, {
        discount: 999,
        payment: { amount: 9_000, method: "CASH" },
      }),
    );
    await t.db.product.update({ where: { id: t.a.id }, data: { costPrice: 9_999, sellPrice: 99_999 } });
    const [summary, products, customers, receivables] = await Promise.all(
      (["ringkasan", "produk", "pelanggan", "piutang"] as const).map((kind) => buildReport(t.db, kind, range)),
    );
    expect(summary.totals).toMatchObject({ count: 1, revenue: 29_000, cost: 15_000, profit: 14_000 });
    expect(products.totals).toMatchObject({ qty: 5, revenue: 29_000, cost: 15_000, profit: 14_000 });
    expect(customers.totals).toMatchObject({ total: 29_000, remaining: 20_000 });
    expect(receivables.totals).toMatchObject({ remaining: 20_000 });
  });

  it("dashboard staf hanya berisi penjualannya sendiri", async () => {
    await createSale(t.db, t.staff, saleInput([line(t.a.id, 1)], 10_000));
    await createSale(t.db, t.other, saleInput([line(t.a.id, 2)], 20_000));
    expect((await getDashboard(t.db, t.staff)).today).toEqual({ revenue: 10_000, count: 1 });
    const all = await getDashboard(t.db, t.admin);
    expect(all.today).toEqual({ revenue: 30_000, count: 2 });
    expect(all.lowStock.map((p) => p.sku)).toEqual(["B"]);
  });
});

describe("data master", () => {
  it("stok tidak bisa minus dan setiap perubahan tercatat", async () => {
    const adjust = (type: "IN" | "OUT", qty: number) =>
      adjustStock(t.db, { productId: t.b.id, type, qty, reason: "OPNAME", note: "cek rak" });
    await expect(adjust("OUT", 6)).rejects.toThrow("hanya 5");
    await adjust("OUT", 5);
    await adjust("IN", 7);
    expect(await stockOf(t.b.id)).toBe(7);
    expect((await t.db.stockMovement.findMany()).map((m) => [m.qtyChange, m.reason])).toEqual([
      [-5, "OPNAME: cek rak"],
      [7, "OPNAME: cek rak"],
    ]);
  });

  it("menjaga riwayat saat menghapus produk dan pelanggan", async () => {
    const customer = await t.db.customer.create({ data: { name: "Budi" } });
    await createSale(t.db, t.staff, saleInput([line(t.a.id, 1)], 10_000, { customerId: customer.id, ...unpaid }));
    await expect(deleteCustomer(t.db, customer.id)).rejects.toThrow("belum lunas");
    await deleteProduct(t.db, t.a.id);
    await deleteProduct(t.db, t.b.id);
    expect(await t.db.product.findMany()).toMatchObject([{ sku: "A", isDeleted: true }]);
    const reuse = { type: "PRODUCT" as const, sku: "A", name: "x", category: null, costPrice: 1, sellPrice: 1, minStock: 1, initialStock: 0 };
    await expect(saveProduct(t.db, reuse)).rejects.toThrow("sudah dihapus");
  });

  it("admin tidak bisa mengunci dirinya sendiri", async () => {
    const demote = { id: t.admin.id, name: "a", email: "a@test.id", role: "STAFF" as const, isActive: true, password: "" };
    await expect(saveUser(t.db, t.admin, demote)).rejects.toThrow("akun sendiri");
  });
});
