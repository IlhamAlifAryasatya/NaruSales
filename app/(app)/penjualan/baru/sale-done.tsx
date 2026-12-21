import { Printer } from "lucide-react";
import Link from "next/link";
import { Button, buttonVariants } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { formatRupiah } from "@/lib/money";

export type DoneInfo = { id: string; invoiceNumber: string; totalAmount: number; paidAmount: number; change: number };

export function SaleDone({ sale, onNew }: { sale: DoneInfo; onNew: () => void }) {
  const remaining = sale.totalAmount - sale.paidAmount;
  return (
    <Dialog open onOpenChange={onNew} title="Transaksi tersimpan" description={sale.invoiceNumber} className="max-w-md">
      <dl className="mb-5 space-y-2 tabular-nums">
        <div className="flex justify-between"><dt>Total</dt><dd className="font-semibold">{formatRupiah(sale.totalAmount)}</dd></div>
        {remaining > 0 && (
          <div className="flex justify-between"><dt>Sisa tagihan</dt><dd className="font-semibold text-danger">{formatRupiah(remaining)}</dd></div>
        )}
        {sale.change > 0 && (
          <div className="flex items-baseline justify-between rounded-md bg-success-soft px-3 py-2 text-success">
            <dt className="font-semibold">Kembalian</dt><dd className="text-2xl font-bold">{formatRupiah(sale.change)}</dd>
          </div>
        )}
      </dl>
      <div className="grid grid-cols-2 gap-2">
        <Button autoFocus size="lg" className="col-span-2" onClick={onNew}>Transaksi Baru</Button>
        <a href={`/api/faktur/${sale.id}?format=struk`} target="_blank" className={buttonVariants({ variant: "outline" })}><Printer /> Cetak Struk</a>
        <Link href={`/penjualan/${sale.id}`} className={buttonVariants({ variant: "outline" })}>Lihat Faktur</Link>
      </div>
    </Dialog>
  );
}
