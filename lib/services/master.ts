import bcrypt from "bcryptjs";
import type { PrismaClient } from "@/generated/prisma/client";
import { UserError, isUniqueViolation } from "@/lib/errors";
import { formatNumber } from "@/lib/money";
import type { CustomerInput, ProductInput, StockInput, UserInput } from "@/lib/schemas";
import type { Actor } from "./access";

export async function saveProduct(db: PrismaClient, { id, type, initialStock, ...data }: ProductInput) {
  const sameSku = await db.product.findUnique({ where: { sku: data.sku } });
  if (sameSku && sameSku.id !== id) {
    throw new UserError(
      sameSku.isDeleted
        ? `Kode ${data.sku} pernah dipakai item yang sudah dihapus (${sameSku.name})`
        : `Kode ${data.sku} sudah dipakai ${sameSku.name}`,
    );
  }
  if (id) return db.product.update({ where: { id, type }, data, select: { id: true } });
  const stock = type === "PRODUCT" ? initialStock : 0;
  return db.product.create({
    data: {
      ...data,
      type,
      stock,
      movements: stock > 0 ? { create: { qtyChange: stock, reason: "STOK AWAL" } } : undefined,
    },
    select: { id: true },
  });
}

/** Produk yang pernah terjual hanya disembunyikan agar laporan lama tetap utuh. */
export async function deleteProduct(db: PrismaClient, id: string) {
  await db.$transaction(async (tx) => {
    if (await tx.saleItem.count({ where: { productId: id } })) {
      await tx.product.update({ where: { id }, data: { isDeleted: true } });
    } else {
      await tx.stockMovement.deleteMany({ where: { productId: id } });
      await tx.product.delete({ where: { id } });
    }
  });
}

export async function adjustStock(db: PrismaClient, input: StockInput) {
  const qtyChange = input.type === "IN" ? input.qty : -input.qty;
  return db.$transaction(async (tx) => {
    const product = await tx.product.findFirst({ where: { id: input.productId, type: "PRODUCT", isDeleted: false } });
    if (!product) throw new UserError("Produk tidak ditemukan");
    const { count } = await tx.product.updateMany({
      where: { id: product.id, stock: { gte: -qtyChange } },
      data: { stock: { increment: qtyChange } },
    });
    if (count === 0) {
      throw new UserError(
        `Stok ${product.name} hanya ${formatNumber(product.stock)}, tidak bisa dikurangi ${formatNumber(input.qty)}`,
      );
    }
    await tx.stockMovement.create({
      data: { productId: product.id, qtyChange, reason: input.note ? `${input.reason}: ${input.note}` : input.reason },
    });
    return { stock: product.stock + qtyChange };
  });
}

export async function saveCustomer(db: PrismaClient, { id, ...data }: CustomerInput) {
  const select = { id: true, name: true, phone: true };
  return id
    ? db.customer.update({ where: { id }, data, select })
    : db.customer.create({ data, select });
}

export async function deleteCustomer(db: PrismaClient, id: string) {
  const unpaid = await db.sale.count({
    where: { customerId: id, isDeleted: false, paymentStatus: { not: "PAID" } },
  });
  if (unpaid) throw new UserError(`Pelanggan masih punya ${unpaid} faktur belum lunas`);
  if (await db.sale.count({ where: { customerId: id } })) {
    await db.customer.update({ where: { id }, data: { isDeleted: true } });
  } else {
    await db.customer.delete({ where: { id } });
  }
}

export async function saveUser(db: PrismaClient, actor: Actor, { id, password, ...data }: UserInput) {
  if (id === actor.id && (data.role !== "ADMIN" || !data.isActive)) {
    throw new UserError("Anda tidak bisa menurunkan peran atau menonaktifkan akun sendiri");
  }
  const secret = password ? { password: await bcrypt.hash(password, 10) } : {};
  try {
    const select = { id: true };
    if (id) return await db.user.update({ where: { id }, data: { ...data, ...secret }, select });
    if (!secret.password) throw new UserError("Password wajib diisi");
    return await db.user.create({ data: { ...data, password: secret.password }, select });
  } catch (error) {
    if (isUniqueViolation(error)) throw new UserError(`Email ${data.email} sudah terdaftar`);
    throw error;
  }
}
