import { mkdtempSync, readFileSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";
import Database from "better-sqlite3";
import { PrismaClient } from "@/generated/prisma/client";
import { today } from "@/lib/dates";
import type { SaleInput } from "@/lib/schemas";

/** Database SQLite sementara yang terisolasi, dibuat dari file migrasi asli. */
export async function createTestDb() {
  const dir = mkdtempSync(path.join(tmpdir(), "narusales-"));
  const file = path.join(dir, "test.db");
  const raw = new Database(file);
  for (const entry of readdirSync("prisma/migrations", { withFileTypes: true })) {
    if (entry.isDirectory()) raw.exec(readFileSync(`prisma/migrations/${entry.name}/migration.sql`, "utf8"));
  }
  raw.close();
  const db = new PrismaClient({ adapter: new PrismaBetterSqlite3({ url: `file:${file}` }) });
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
    async close() {
      await db.$disconnect();
      rmSync(dir, { recursive: true, force: true });
    },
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
