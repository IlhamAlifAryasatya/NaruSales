"use client";

import type { ColumnDef } from "@tanstack/react-table";
import { Boxes, Package, Pencil, Plus, Sparkles, Trash2 } from "lucide-react";
import { useMemo, useState } from "react";
import { DataTable } from "@/components/data-table";
import { StockDialog } from "@/components/stock-dialog";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/dialog";
import { Badge, PageHeader } from "@/components/ui/display";
import type { ItemType } from "@/generated/prisma/enums";
import { deleteProduct } from "@/lib/actions";
import { ITEM_LABEL } from "@/lib/labels";
import { formatNumber, formatRupiah } from "@/lib/money";
import { submit } from "@/lib/submit";
import { cn } from "@/lib/utils";
import { ItemDialog } from "./item-dialog";

export type ItemRow = {
  id: string;
  sku: string;
  name: string;
  category: string | null;
  sellPrice: number;
  /** Hanya ada untuk admin. */
  costPrice?: number;
  stock: number;
  minStock: number;
};

/** Keuntungan per sekali jual, sebelum diskon. */
const profitOf = (item: ItemRow) => item.sellPrice - (item.costPrice ?? 0);

export function ItemList({ type, items, isAdmin }: { type: ItemType; items: ItemRow[]; isAdmin: boolean }) {
  const label = ITEM_LABEL[type];
  const hasStock = type === "PRODUCT";
  const [editing, setEditing] = useState<ItemRow | "new" | null>(null);
  const [adjusting, setAdjusting] = useState<ItemRow | null>(null);
  const categories = useMemo(() => [...new Set(items.flatMap((p) => p.category ?? []))].sort(), [items]);

  const columns = useMemo(() => {
    const list: ColumnDef<ItemRow>[] = [
      { accessorKey: "sku", header: "Kode" },
      { accessorKey: "name", header: `Nama ${label}`, cell: ({ row }) => <span className="font-medium">{row.original.name}</span> },
      { accessorKey: "category", header: "Kategori", cell: ({ row }) => row.original.category ?? "-" },
    ];
    if (isAdmin) {
      list.push({
        accessorKey: "costPrice",
        header: hasStock ? "Harga Modal" : "Modal Bahan",
        meta: { numeric: true },
        cell: ({ row }) => formatRupiah(row.original.costPrice ?? 0),
      });
    }
    list.push({
      accessorKey: "sellPrice",
      header: hasStock ? "Harga Jual" : "Harga",
      meta: { numeric: true },
      cell: ({ row }) => formatRupiah(row.original.sellPrice),
    });
    if (isAdmin && !hasStock) {
      list.push({
        id: "profit",
        accessorFn: profitOf,
        header: "Keuntungan",
        meta: { numeric: true },
        cell: ({ row: { original: p } }) => {
          const profit = profitOf(p);
          return (
            <span className={cn("font-semibold", profit < 0 ? "text-danger" : "text-success")}>
              {formatRupiah(profit)}
              {p.sellPrice > 0 && (
                <span className="ml-1.5 font-normal text-muted">({Math.round((profit / p.sellPrice) * 100)}%)</span>
              )}
            </span>
          );
        },
      });
    }
    if (hasStock) {
      list.push({
        accessorKey: "stock",
        header: "Stok",
        meta: { numeric: true },
        cell: ({ row: { original: p } }) => (
          <span className="inline-flex items-center gap-2">
            {p.stock <= p.minStock && (
              <Badge tone={p.stock === 0 ? "danger" : "warning"}>{p.stock === 0 ? "Habis" : "Menipis"}</Badge>
            )}
            {formatNumber(p.stock)}
          </span>
        ),
      });
    }
    if (isAdmin) {
      list.push({
        id: "actions",
        header: "",
        meta: { numeric: true },
        cell: ({ row: { original: p } }) => (
          <span className="inline-flex">
            {hasStock && (
              <Button variant="ghost" size="icon" title="Restock / sesuaikan stok" aria-label={`Sesuaikan stok ${p.name}`} onClick={() => setAdjusting(p)}>
                <Boxes />
              </Button>
            )}
            <Button variant="ghost" size="icon" title="Ubah" aria-label={`Ubah ${p.name}`} onClick={() => setEditing(p)}>
              <Pencil />
            </Button>
            <ConfirmDialog
              title={`Hapus ${p.name}?`}
              description="Tidak bisa dijual lagi. Riwayat penjualan dan laporannya tetap tersimpan."
              confirmLabel="Hapus"
              onConfirm={async () => Boolean(await submit(deleteProduct({ id: p.id }), `${label} dihapus`))}
              trigger={(open) => (
                <Button variant="ghost" size="icon" title="Hapus" aria-label={`Hapus ${p.name}`} onClick={open}>
                  <Trash2 />
                </Button>
              )}
            />
          </span>
        ),
      });
    }
    return list;
  }, [isAdmin, hasStock, label]);

  const addButton = isAdmin && <Button onClick={() => setEditing("new")}><Plus /> Tambah {label}</Button>;
  return (
    <>
      <PageHeader title={label}>{addButton}</PageHeader>
      <DataTable
        data={items}
        columns={columns}
        searchPlaceholder="Cari kode, nama, atau kategori"
        empty={{ icon: hasStock ? Package : Sparkles, title: `Belum ada ${label.toLowerCase()}`, action: addButton }}
      />
      {editing && (
        <ItemDialog type={type} item={editing === "new" ? null : editing} categories={categories} onClose={() => setEditing(null)} />
      )}
      {adjusting && <StockDialog products={[adjusting]} onClose={() => setAdjusting(null)} />}
    </>
  );
}
