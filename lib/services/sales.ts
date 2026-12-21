import type { Prisma, PrismaClient } from "@/generated/prisma/client";
import type { PaymentStatus } from "@/generated/prisma/enums";
import { dayWithCurrentTime, startOfDay, toDay, today } from "@/lib/dates";
import { UserError } from "@/lib/errors";
import { MAX_RUPIAH, formatRupiah } from "@/lib/money";
import type { PaymentInput, SaleInput } from "@/lib/schemas";
import { saleScope, type Actor } from "./access";

type Tx = Prisma.TransactionClient;

export function paymentStatus(total: number, paid: number): PaymentStatus {
  if (paid >= total) return "PAID";
  return paid > 0 ? "PARTIAL" : "UNPAID";
}

const proofData = (image: PaymentInput["proof"]) => (image ? { create: { image } } : undefined);

/** INV-YYYYMMDD-0001, berurutan per hari. Faktur batal tetap ikut dihitung. */
async function nextInvoiceNumber(tx: Tx, day: string) {
  const prefix = `INV-${day.replaceAll("-", "")}-`;
  // Kasir lain yang menyimpan di hari yang sama menunggu giliran, jadi nomor tidak pernah bentrok.
  await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${prefix}))`;
  const existing = await tx.sale.findMany({
    where: { invoiceNumber: { startsWith: prefix } },
    select: { invoiceNumber: true },
  });
  const last = existing.reduce((max, s) => Math.max(max, Number(s.invoiceNumber.slice(prefix.length))), 0);
  return prefix + String(last + 1).padStart(4, "0");
}

async function insertSale(tx: Tx, actor: Actor, input: SaleInput) {
  const products = await tx.product.findMany({
    where: { id: { in: input.items.map((i) => i.productId) }, isDeleted: false },
  });
  const byId = new Map(products.map((p) => [p.id, p]));

  // Harga selalu diambil dari database, bukan dari browser.
  const items = input.items.map((item) => {
    const product = byId.get(item.productId);
    if (!product) throw new UserError("Ada item yang sudah dihapus. Muat ulang halaman.");
    const gross = product.sellPrice * item.qty;
    if (item.discount > gross) throw new UserError(`Diskon ${product.name} melebihi harganya`);
    return {
      productId: product.id,
      qty: item.qty,
      unitPrice: product.sellPrice,
      unitCost: product.costPrice,
      discount: item.discount,
      subtotal: gross - item.discount,
    };
  });

  const subtotal = items.reduce((sum, i) => sum + i.subtotal, 0);
  const totalAmount = subtotal - input.discount;
  const paidAmount = input.payment.amount;
  if (subtotal > MAX_RUPIAH) throw new UserError(`Total faktur maksimal ${formatRupiah(MAX_RUPIAH)}`);
  if (totalAmount < 0) throw new UserError("Diskon faktur melebihi subtotal");
  if (totalAmount !== input.expectedTotal) {
    throw new UserError("Harga produk baru saja berubah. Muat ulang halaman lalu periksa totalnya.");
  }
  if (paidAmount > totalAmount) throw new UserError("Pembayaran melebihi total faktur");

  if (input.customerId) {
    const customer = await tx.customer.findFirst({ where: { id: input.customerId, isDeleted: false } });
    if (!customer) throw new UserError("Pelanggan tidak ditemukan");
  }

  const date = dayWithCurrentTime(input.date);
  const status = paymentStatus(totalAmount, paidAmount);
  const invoiceNumber = await nextInvoiceNumber(tx, input.date);

  const sale = await tx.sale.create({
    data: {
      invoiceNumber,
      customerId: input.customerId,
      userId: actor.id,
      date,
      dueDate: input.dueDate && status !== "PAID" ? startOfDay(input.dueDate) : null,
      subtotal,
      discount: input.discount,
      totalAmount,
      paidAmount,
      paymentStatus: status,
      notes: input.notes,
      items: { create: items },
      payments:
        paidAmount > 0
          ? { create: { amount: paidAmount, method: input.payment.method, date, proof: proofData(input.payment.proof) } }
          : undefined,
    },
    select: { id: true, invoiceNumber: true, totalAmount: true, paidAmount: true },
  });

  // Hanya produk yang punya stok; treatment dilewati.
  const qtyByProduct = new Map<string, number>();
  for (const item of items) {
    if (byId.get(item.productId)?.type !== "PRODUCT") continue;
    qtyByProduct.set(item.productId, (qtyByProduct.get(item.productId) ?? 0) + item.qty);
  }
  // Urutan tetap mencegah dua transaksi saling mengunci (deadlock).
  for (const [productId, qty] of [...qtyByProduct].sort(([a], [b]) => (a < b ? -1 : 1))) {
    // Syarat stok ada di query, jadi dua kasir tidak bisa menjual barang terakhir yang sama.
    const { count } = await tx.product.updateMany({
      where: { id: productId, stock: { gte: qty } },
      data: { stock: { decrement: qty } },
    });
    if (count === 0) {
      const product = byId.get(productId)!;
      throw new UserError(`Stok ${product.name} tidak cukup (sisa ${product.stock})`);
    }
  }
  await tx.stockMovement.createMany({
    data: [...qtyByProduct].map(([productId, qty]) => ({
      productId,
      qtyChange: -qty,
      reason: `SALE: ${invoiceNumber}`,
      createdAt: date,
    })),
  });
  return sale;
}

export async function createSale(db: PrismaClient, actor: Actor, input: SaleInput) {
  if (input.date > today()) throw new UserError("Tanggal faktur tidak boleh di masa depan");
  if (input.dueDate && input.dueDate < input.date) {
    throw new UserError("Jatuh tempo tidak boleh sebelum tanggal faktur");
  }
  return db.$transaction((tx) => insertSale(tx, actor, input));
}

export async function addPayment(db: PrismaClient, actor: Actor, input: PaymentInput) {
  if (input.date > today()) throw new UserError("Tanggal pembayaran tidak boleh di masa depan");
  return db.$transaction(async (tx) => {
    const sale = await tx.sale.findFirst({
      where: { AND: [{ id: input.saleId, isDeleted: false }, saleScope(actor)] },
    });
    if (!sale) throw new UserError("Faktur tidak ditemukan");
    if (input.date < toDay(sale.date)) {
      throw new UserError("Tanggal pembayaran tidak boleh sebelum tanggal faktur");
    }
    const remaining = sale.totalAmount - sale.paidAmount;
    if (remaining <= 0) throw new UserError("Faktur ini sudah lunas");
    if (input.amount > remaining) {
      throw new UserError(`Pembayaran melebihi sisa tagihan ${formatRupiah(remaining)}`);
    }
    const paidAmount = sale.paidAmount + input.amount;
    const { count } = await tx.sale.updateMany({
      where: { id: sale.id, paidAmount: sale.paidAmount, isDeleted: false },
      data: { paidAmount, paymentStatus: paymentStatus(sale.totalAmount, paidAmount) },
    });
    if (count === 0) throw new UserError("Faktur baru saja diubah pengguna lain. Coba lagi.");
    await tx.payment.create({
      data: {
        saleId: sale.id,
        amount: input.amount,
        method: input.method,
        notes: input.notes,
        date: dayWithCurrentTime(input.date),
        proof: proofData(input.proof),
      },
    });
    return { remaining: sale.totalAmount - paidAmount };
  });
}

/** Soft delete: faktur keluar dari semua laporan dan stoknya dikembalikan. */
export async function cancelSale(db: PrismaClient, actor: Actor, id: string) {
  if (actor.role !== "ADMIN") throw new UserError("Hanya admin yang boleh membatalkan faktur");
  return db.$transaction(async (tx) => {
    const { count } = await tx.sale.updateMany({ where: { id, isDeleted: false }, data: { isDeleted: true } });
    if (count === 0) throw new UserError("Faktur tidak ditemukan atau sudah dibatalkan");
    const sale = await tx.sale.findUniqueOrThrow({ where: { id }, include: { items: { where: { product: { type: "PRODUCT" } }, orderBy: { productId: "asc" } } } });
    for (const item of sale.items) {
      await tx.product.update({ where: { id: item.productId }, data: { stock: { increment: item.qty } } });
      await tx.stockMovement.create({
        data: { productId: item.productId, qtyChange: item.qty, reason: `BATAL: ${sale.invoiceNumber}` },
      });
    }
    return { invoiceNumber: sale.invoiceNumber };
  });
}
