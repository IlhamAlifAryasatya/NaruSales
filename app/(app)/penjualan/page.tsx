import { Plus } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { RangeFilter } from "@/components/range-filter";
import { SalesTable } from "@/components/sales-table";
import { buttonVariants } from "@/components/ui/button";
import { Card, PageHeader } from "@/components/ui/display";
import { resolveRange } from "@/lib/dates";
import { db } from "@/lib/db";
import { pageLink, pageNumber, textParam } from "@/lib/params";
import { listSales, type SaleFilters } from "@/lib/services/sale-queries";
import { requireUser } from "@/lib/session";
import { SearchFilter } from "./search-filter";

export const metadata: Metadata = { title: "Penjualan" };

const STATUSES = ["PAID", "PARTIAL", "UNPAID", "BATAL"] as const;

export default async function SalesPage({ searchParams }: PageProps<"/penjualan">) {
  const user = await requireUser();
  const params = await searchParams;
  const range = resolveRange(params);
  const all = !params.rentang || params.rentang === "semua";
  const status: SaleFilters["status"] = STATUSES.find((s) => s === params.status);
  const query = textParam(params.q);
  const page = pageNumber(params.hal);
  const result = await listSales(db, user, { query, status, range: all ? undefined : range, page });
  return (
    <>
      <PageHeader title="Penjualan" description={user.role === "STAFF" ? "Transaksi Anda dan semua transaksi 7 hari terakhir" : undefined}>
        <Link href="/penjualan/baru" className={buttonVariants()}><Plus /> Penjualan Baru</Link>
      </PageHeader>
      <Card>
        <div className="flex flex-wrap items-center gap-2 border-b p-3">
          <SearchFilter query={query} status={status ?? ""} />
          <RangeFilter allowAll preset={all ? "semua" : range.preset} from={range.from} to={range.to} />
        </div>
        <SalesTable {...result} page={page} pageHref={pageLink("/penjualan", params)} emptyTitle="Tidak ada faktur untuk filter ini" />
      </Card>
    </>
  );
}
