import { Download, Printer } from "lucide-react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PaymentButton } from "@/components/payment-dialog";
import { buttonVariants } from "@/components/ui/button";
import { Card, PageHeader, StatusBadge, Table, Td, Th, numeric } from "@/components/ui/display";
import { formatDate, formatDateTime } from "@/lib/dates";
import { db } from "@/lib/db";
import { GENERAL_CUSTOMER, METHOD_LABEL } from "@/lib/labels";
import { formatNumber, formatRupiah } from "@/lib/money";
import { getSale } from "@/lib/services/sale-queries";
import { requireUser } from "@/lib/session";
import { CancelButton } from "./cancel-button";
import { PaymentProof } from "./payment-proof";

export const metadata: Metadata = { title: "Detail Faktur" };

export default async function SaleDetailPage({ params }: PageProps<"/penjualan/[id]">) {
  const user = await requireUser();
  const { id } = await params;
  const sale = await getSale(db, user, id);
  if (!sale) notFound();
  const remaining = sale.totalAmount - sale.paidAmount;
  const pdf = `/api/faktur/${sale.id}`;
  const info = [
    ["Pelanggan", sale.customer?.name ?? GENERAL_CUSTOMER],
    ["Tanggal", formatDateTime(sale.date)],
    ["Jatuh Tempo", sale.dueDate ? formatDate(sale.dueDate) : "-"],
    ["Kasir", sale.user.name],
  ];
  return (
    <>
      <PageHeader title={sale.invoiceNumber}>
        {!sale.isDeleted && (
          <>
            <a href={`${pdf}?format=struk`} target="_blank" className={buttonVariants({ variant: "outline" })}><Printer /> Struk</a>
            <a href={`${pdf}?format=a4`} target="_blank" className={buttonVariants({ variant: "outline" })}><Printer /> Faktur A4</a>
            <a href={`${pdf}?format=a4&unduh=1`} className={buttonVariants({ variant: "outline" })}><Download /> Unduh PDF</a>
            {user.role === "ADMIN" && <CancelButton id={sale.id} invoiceNumber={sale.invoiceNumber} />}
            {remaining > 0 && <PaymentButton saleId={sale.id} invoiceNumber={sale.invoiceNumber} remaining={remaining} />}
          </>
        )}
      </PageHeader>
      {sale.isDeleted && (
        <p className="mb-4 rounded-md bg-danger-soft px-4 py-3 font-medium text-danger">
          Faktur ini dibatalkan. Stok sudah dikembalikan dan nilainya tidak masuk laporan.
        </p>
      )}
      <div className="grid items-start gap-4 grid-cols-1 lg:grid-cols-[minmax(0,1fr)_340px]">
        <Card>
          <dl className="grid grid-cols-2 gap-4 border-b p-4 sm:grid-cols-4">
            {info.map(([label, value]) => (
              <div key={label}><dt className="text-xs font-semibold text-muted">{label}</dt><dd className="mt-0.5 font-medium">{value}</dd></div>
            ))}
          </dl>
          <Table>
            <thead>
              <tr>
                <Th>Item</Th>
                <Th className="text-right">Qty</Th>
                <Th className="text-right">Harga</Th>
                <Th className="text-right">Diskon</Th>
                <Th className="text-right">Subtotal</Th>
              </tr>
            </thead>
            <tbody>
              {sale.items.map((item) => (
                <tr key={item.id}>
                  <Td><p className="font-medium">{item.product.name}</p><p className="text-xs text-muted">{item.product.sku}</p></Td>
                  <Td className={numeric}>{formatNumber(item.qty)}</Td>
                  <Td className={numeric}>{formatRupiah(item.unitPrice)}</Td>
                  <Td className={numeric}>{item.discount ? formatRupiah(item.discount) : "-"}</Td>
                  <Td className={numeric}>{formatRupiah(item.subtotal)}</Td>
                </tr>
              ))}
            </tbody>
          </Table>
          {sale.notes && <p className="p-4"><span className="font-semibold">Catatan:</span> {sale.notes}</p>}
        </Card>
        <div className="space-y-4">
          <Card className="space-y-2 p-4 tabular-nums">
            <div className="flex justify-between"><span>Status</span><StatusBadge status={sale.paymentStatus} cancelled={sale.isDeleted} /></div>
            <div className="flex justify-between"><span>Subtotal</span><span>{formatRupiah(sale.subtotal)}</span></div>
            {sale.discount > 0 && <div className="flex justify-between"><span>Diskon faktur</span><span>-{formatRupiah(sale.discount)}</span></div>}
            <div className="flex items-baseline justify-between border-t pt-2 font-bold"><span>Total</span><span className="text-xl">{formatRupiah(sale.totalAmount)}</span></div>
            <div className="flex justify-between"><span>Dibayar</span><span>{formatRupiah(sale.paidAmount)}</span></div>
            <div className="flex justify-between font-semibold"><span>Sisa tagihan</span><span>{formatRupiah(remaining)}</span></div>
          </Card>
          <Card>
            <h2 className="border-b px-4 py-3 font-semibold">Riwayat Pembayaran</h2>
            {sale.payments.length === 0 && <p className="p-4 text-muted">Belum ada pembayaran.</p>}
            <ul className="divide-y">
              {sale.payments.map((p) => (
                <li key={p.id} className="flex justify-between gap-3 px-4 py-3">
                  <div>
                    <p className="font-medium">{METHOD_LABEL[p.method]}</p>
                    <p className="text-xs text-muted">{formatDateTime(p.date)}{p.notes && `, ${p.notes}`}</p>
                    <PaymentProof
                      paymentId={p.id}
                      hasProof={p.proof !== null}
                      canUpload={!sale.isDeleted && (p.proof === null || user.role === "ADMIN")}
                    />
                  </div>
                  <span className="whitespace-nowrap font-semibold tabular-nums">{formatRupiah(p.amount)}</span>
                </li>
              ))}
            </ul>
          </Card>
        </div>
      </div>
    </>
  );
}
