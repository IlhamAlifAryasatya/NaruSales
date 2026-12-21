import type { Prisma } from "@/generated/prisma/client";
import type { Role } from "@/generated/prisma/enums";
import { addDays, startOfDay, today } from "@/lib/dates";

export type Actor = { id: string; role: Role };

const STAFF_RECENT_DAYS = 7;

/**
 * Faktur yang boleh diakses pengguna. Admin: semua.
 * Staf: miliknya sendiri, ditambah semua transaksi 7 hari terakhir.
 */
export function saleScope(actor: Actor): Prisma.SaleWhereInput {
  if (actor.role === "ADMIN") return {};
  return {
    OR: [
      { userId: actor.id },
      { date: { gte: startOfDay(addDays(today(), 1 - STAFF_RECENT_DAYS)) } },
    ],
  };
}
