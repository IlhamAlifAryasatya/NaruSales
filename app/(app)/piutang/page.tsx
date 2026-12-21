import type { Metadata } from "next";
import { SalesTable } from "@/components/sales-table";
import { Card, PageHeader } from "@/components/ui/display";
import { db } from "@/lib/db";
import { pageLink, pageNumber } from "@/lib/params";
import { listSales } from "@/lib/services/sale-queries";
import { requireUser } from "@/lib/session";

export const metadata: Metadata = { title: "Piutang" };

export default async function ReceivablePage({ searchParams }: PageProps<"/piutang">) {
  const user = await requireUser();
  const params = await searchParams;
  const page = pageNumber(params.hal);
  const result = await listSales(db, user, { status: "TERBUKA", page });
  return (
    <>
      <PageHeader title="Piutang" description="Faktur yang belum lunas, jatuh tempo terdekat di atas" />
      <Card>
        <SalesTable {...result} page={page} pageHref={pageLink("/piutang", params)} emptyTitle="Semua faktur sudah lunas" showPay />
      </Card>
    </>
  );
}
