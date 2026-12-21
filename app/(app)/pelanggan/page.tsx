import type { Metadata } from "next";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/session";
import { CustomerList } from "./customer-list";

export const metadata: Metadata = { title: "Pelanggan" };

export default async function CustomerPage() {
  await requireUser();
  const customers = await db.customer.findMany({
    where: { isDeleted: false },
    orderBy: { name: "asc" },
    select: { id: true, name: true, phone: true, address: true, notes: true },
  });
  return <CustomerList customers={customers} />;
}
