import { ChevronLeft, ChevronRight, ReceiptText } from "lucide-react";
import Link from "next/link";
import { formatDate, startOfDay, today } from "@/lib/dates";
import { GENERAL_CUSTOMER } from "@/lib/labels";
import { formatRupiah } from "@/lib/money";
import type { SaleListItem } from "@/lib/services/sale-queries";
import { cn } from "@/lib/utils";
import { PaymentButton } from "./payment-dialog";
import { buttonVariants } from "./ui/button";
import { Badge, EmptyState, StatusBadge, Table, Td, Th, numeric } from "./ui/display";

type Props = {
  sales: SaleListItem[];
  count: number;
  page: number;
  pages: number;
  pageHref: (page: number) => string;
  emptyTitle: string;
  showPay?: boolean;
};

export function SalesTable({ sales, count, page, pages, pageHref, emptyTitle, showPay }: Props) {
  if (sales.length === 0) return <EmptyState icon={ReceiptText} title={emptyTitle} />;
  const startToday = startOfDay(today());
  return (
    <>
      <Table>
        <thead>
          <tr>
            <Th>No. Faktur</Th>
            <Th>Tanggal</Th>
            <Th>Pelanggan</Th>
            <Th>Kasir</Th>
            <Th>Jatuh Tempo</Th>
            <Th className="text-right">Total</Th>
            <Th className="text-right">Sisa Tagihan</Th>
            <Th>Status</Th>
            {showPay && <Th><span className="sr-only">Aksi</span></Th>}
          </tr>
        </thead>
        <tbody>
          {sales.map((s) => {
            const remaining = s.totalAmount - s.paidAmount;
            const overdue = remaining > 0 && !s.isDeleted && s.dueDate !== null && s.dueDate < startToday;
            return (
              <tr key={s.id} className="hover:bg-hover">
                <Td className="whitespace-nowrap">
                  <Link href={`/penjualan/${s.id}`} className="font-semibold text-primary hover:underline">{s.invoiceNumber}</Link>
                </Td>
                <Td className="whitespace-nowrap">{formatDate(s.date)}</Td>
                <Td>{s.customer?.name ?? GENERAL_CUSTOMER}</Td>
                <Td>{s.user.name}</Td>
                <Td className="whitespace-nowrap">
                  {s.dueDate ? formatDate(s.dueDate) : "-"} {overdue && <Badge tone="danger">Lewat Tempo</Badge>}
                </Td>
                <Td className={numeric}>{formatRupiah(s.totalAmount)}</Td>
                <Td className={cn(numeric, remaining > 0 && "font-semibold")}>{remaining > 0 ? formatRupiah(remaining) : "-"}</Td>
                <Td><StatusBadge status={s.paymentStatus} cancelled={s.isDeleted} /></Td>
                {showPay && (
                  <Td className="text-right">
                    <PaymentButton saleId={s.id} invoiceNumber={s.invoiceNumber} remaining={remaining} size="sm" />
                  </Td>
                )}
              </tr>
            );
          })}
        </tbody>
      </Table>
      <div className="flex items-center justify-between gap-2 p-3 text-muted">
        <span>{count} faktur</span>
        {pages > 1 && (
          <span className="flex items-center gap-2">
            Halaman {page} dari {pages}
            {page > 1 && (
              <Link href={pageHref(page - 1)} aria-label="Halaman sebelumnya" className={buttonVariants({ variant: "outline", size: "icon" })}><ChevronLeft /></Link>
            )}
            {page < pages && (
              <Link href={pageHref(page + 1)} aria-label="Halaman berikutnya" className={buttonVariants({ variant: "outline", size: "icon" })}><ChevronRight /></Link>
            )}
          </span>
        )}
      </div>
    </>
  );
}
