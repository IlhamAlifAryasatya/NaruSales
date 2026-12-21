import type { Metadata } from "next";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/session";
import { ProductList } from "./product-list";

export const metadata: Metadata = { title: "Produk" };

export default async function ProductPage() {
  const user = await requireUser();
  const isAdmin = user.role === "ADMIN";
  const products = await db.product.findMany({
    where: { isDeleted: false },
    orderBy: { name: "asc" },
    select: {
      id: true, sku: true, name: true, category: true, sellPrice: true, stock: true, minStock: true,
      costPrice: isAdmin, // harga modal tidak pernah dikirim ke staf
    },
  });
  return <ProductList products={products} isAdmin={isAdmin} />;
}
