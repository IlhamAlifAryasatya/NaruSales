import type { ItemType } from "@/generated/prisma/enums";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/session";
import { ItemList } from "./item-list";

/** Halaman Produk dan Treatment memakai daftar yang sama; treatment tampil tanpa kolom stok. */
export async function ItemPage({ type }: { type: ItemType }) {
  const user = await requireUser();
  const isAdmin = user.role === "ADMIN";
  const items = await db.product.findMany({
    where: { type, isDeleted: false },
    orderBy: { name: "asc" },
    select: {
      id: true, sku: true, name: true, category: true, sellPrice: true, stock: true, minStock: true,
      costPrice: isAdmin, // harga modal tidak pernah dikirim ke staf
    },
  });
  return <ItemList type={type} items={items} isAdmin={isAdmin} />;
}
