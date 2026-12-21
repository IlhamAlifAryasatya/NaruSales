import type { Prisma, PrismaClient } from "@/generated/prisma/client";
import type { PaymentStatus } from "@/generated/prisma/enums";
import { dateFilter, type DayRange } from "@/lib/dates";
import { saleScope, type Actor } from "./access";

export const PAGE_SIZE = 25;

export type SaleFilters = {
  query?: string;
  status?: PaymentStatus | "BATAL" | "TERBUKA";
  range?: DayRange;
  page: number;
};

export async function listSales(db: PrismaClient, actor: Actor, { query, status, range, page }: SaleFilters) {
  const where: Prisma.SaleWhereInput = {
    AND: [
      saleScope(actor),
      { isDeleted: status === "BATAL" },
      status === "TERBUKA" ? { paymentStatus: { not: "PAID" } } : {},
      status && status !== "BATAL" && status !== "TERBUKA" ? { paymentStatus: status } : {},
      range ? { date: dateFilter(range) } : {},
      query ? { OR: [{ invoiceNumber: { contains: query, mode: "insensitive" } }, { customer: { name: { contains: query, mode: "insensitive" } } }] } : {},
    ],
  };
  const [sales, count] = await Promise.all([
    db.sale.findMany({
      where,
      orderBy: status === "TERBUKA" ? [{ dueDate: { sort: "asc", nulls: "last" } }, { date: "asc" }] : { date: "desc" },
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
      select: {
        id: true, invoiceNumber: true, date: true, dueDate: true, totalAmount: true, paidAmount: true,
        paymentStatus: true, isDeleted: true,
        customer: { select: { name: true } },
        user: { select: { name: true } },
      },
    }),
    db.sale.count({ where }),
  ]);
  return { sales, count, pages: Math.max(1, Math.ceil(count / PAGE_SIZE)) };
}
export type SaleListItem = Awaited<ReturnType<typeof listSales>>["sales"][number];

/** Detail faktur untuk layar dan PDF. Sengaja tanpa `unitCost` agar aman untuk semua peran. */
export function getSale(db: PrismaClient, actor: Actor, id: string) {
  return db.sale.findFirst({
    where: { AND: [{ id }, saleScope(actor)] },
    select: {
      id: true, invoiceNumber: true, date: true, dueDate: true, subtotal: true, discount: true,
      totalAmount: true, paidAmount: true, paymentStatus: true, notes: true, isDeleted: true,
      customer: { select: { name: true, phone: true, address: true } },
      user: { select: { name: true } },
      items: {
        select: {
          id: true, qty: true, unitPrice: true, discount: true, subtotal: true,
          product: { select: { sku: true, name: true } },
        },
      },
      payments: {
        orderBy: { date: "asc" },
        select: { id: true, date: true, amount: true, method: true, notes: true, proof: { select: { paymentId: true } } },
      },
    },
  });
}
export type SaleDetail = NonNullable<Awaited<ReturnType<typeof getSale>>>;
