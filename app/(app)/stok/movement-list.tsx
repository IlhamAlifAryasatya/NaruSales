"use client";

import type { ColumnDef } from "@tanstack/react-table";
import { Boxes } from "lucide-react";
import { useState } from "react";
import { DataTable } from "@/components/data-table";
import { StockDialog } from "@/components/stock-dialog";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/display";
import { formatDateTime } from "@/lib/dates";
import { formatNumber } from "@/lib/money";
import { cn } from "@/lib/utils";

type Movement = { id: string; createdAt: Date; qtyChange: number; reason: string; product: { sku: string; name: string } };
type Props = {
  movements: Movement[];
  products: { id: string; sku: string; name: string; stock: number }[];
  limit: number;
};

const columns: ColumnDef<Movement>[] = [
  { accessorKey: "createdAt", header: "Waktu", cell: ({ row }) => <span className="whitespace-nowrap">{formatDateTime(row.original.createdAt)}</span> },
  { id: "sku", accessorFn: (m) => m.product.sku, header: "SKU" },
  { id: "name", accessorFn: (m) => m.product.name, header: "Produk", cell: ({ row }) => <span className="font-medium">{row.original.product.name}</span> },
  {
    accessorKey: "qtyChange",
    header: "Perubahan",
    meta: { numeric: true },
    cell: ({ row: { original: m } }) => (
      <span className={cn("font-semibold", m.qtyChange > 0 ? "text-success" : "text-danger")}>
        {m.qtyChange > 0 && "+"}{formatNumber(m.qtyChange)}
      </span>
    ),
  },
  { accessorKey: "reason", header: "Keterangan" },
];

export function MovementList({ movements, products, limit }: Props) {
  const [open, setOpen] = useState(false);
  const button = <Button onClick={() => setOpen(true)}><Boxes /> Restock / Penyesuaian</Button>;
  return (
    <>
      <PageHeader title="Mutasi Stok" description={`${limit} perubahan stok terakhir`}>{button}</PageHeader>
      <DataTable
        data={movements}
        columns={columns}
        searchPlaceholder="Cari produk, SKU, atau keterangan"
        empty={{ icon: Boxes, title: "Belum ada perubahan stok", action: button }}
      />
      {open && <StockDialog products={products} selectable onClose={() => setOpen(false)} />}
    </>
  );
}
