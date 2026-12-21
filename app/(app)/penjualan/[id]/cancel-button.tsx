"use client";

import { Ban } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/dialog";
import { cancelSale } from "@/lib/actions";
import { submit } from "@/lib/submit";

export function CancelButton({ id, invoiceNumber }: { id: string; invoiceNumber: string }) {
  return (
    <ConfirmDialog
      title={`Batalkan ${invoiceNumber}?`}
      description="Stok semua barang dikembalikan dan faktur keluar dari laporan. Tindakan ini tidak bisa diurungkan."
      confirmLabel="Batalkan faktur"
      onConfirm={async () => Boolean(await submit(cancelSale({ id }), "Faktur dibatalkan, stok dikembalikan"))}
      trigger={(open) => <Button variant="outline" className="text-danger" onClick={open}><Ban /> Batalkan</Button>}
    />
  );
}
