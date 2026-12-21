import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/generated/prisma/client";
import { today } from "@/lib/dates";
import type { SaleInput } from "@/lib/schemas";

const db = new PrismaClient({
  adapter: new PrismaPg({ connectionString: "postgresql://narusales@localhost:5433/narusales_test" }),
});

/** Kosongkan database tes (terpisah dari data asli) lalu isi data minimum. */
export async function createTestDb() {
  await db.$executeRaw`TRUNCATE "User", "Customer", "Product", "Sale", "SaleItem", "Payment", "StockMovement" CASCADE`;
  const user = (role: "ADMIN" | "STAFF", name: string) =>
    db.user.create({ data: { name, email: `${name}@test.id`, password: "x", role } });
  const product = (sku: string, costPrice: number, sellPrice: number, stock: number) =>
    db.product.create({ data: { sku, name: sku, costPrice, sellPrice, stock } });
  return {
    db,
    admin: await user("ADMIN", "admin"),
    staff: await user("STAFF", "staff"),
    other: await user("STAFF", "other"),
    a: await product("A", 6_000, 10_000, 10),
    b: await product("B", 1_000, 3_333, 5),
  };
}

export function saleInput(
  items: SaleInput["items"],
  expectedTotal: number,
  extra: Partial<SaleInput> = {},
): SaleInput {
  return {
    customerId: null,
    date: today(),
    dueDate: null,
    discount: 0,
    notes: null,
    items,
    expectedTotal,
    payment: { amount: expectedTotal, method: "CASH" },
    ...extra,
  };
}
