import type { Metadata } from "next";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/session";
import { SaleForm } from "./sale-form";

export const metadata: Metadata = { title: "Penjualan Baru" };

export default async function NewSalePage() {
  await requireUser();
  const [products, customers] = await Promise.all([
    db.product.findMany({
      where: { isDeleted: false },
      orderBy: { name: "asc" },
      select: { id: true, type: true, sku: true, name: true, sellPrice: true, stock: true },
    }),
    db.customer.findMany({
      where: { isDeleted: false },
      orderBy: { name: "asc" },
      select: { id: true, name: true, phone: true },
    }),
  ]);
  return <SaleForm products={products} customers={customers} />;
}
