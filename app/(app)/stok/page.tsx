import type { Metadata } from "next";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/session";
import { MovementList } from "./movement-list";

export const metadata: Metadata = { title: "Mutasi Stok" };

const LIMIT = 500;

export default async function StockPage() {
  await requireAdmin();
  const [movements, products] = await Promise.all([
    db.stockMovement.findMany({
      orderBy: { createdAt: "desc" },
      take: LIMIT,
      select: { id: true, createdAt: true, qtyChange: true, reason: true, product: { select: { sku: true, name: true } } },
    }),
    db.product.findMany({
      where: { type: "PRODUCT", isDeleted: false },
      orderBy: { name: "asc" },
      select: { id: true, sku: true, name: true, stock: true },
    }),
  ]);
  return <MovementList movements={movements} products={products} limit={LIMIT} />;
}
