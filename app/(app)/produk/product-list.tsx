"use client";

import type { ColumnDef } from "@tanstack/react-table";
import { Boxes, Package, Pencil, Plus, Trash2 } from "lucide-react";
import { useMemo, useState } from "react";
import { DataTable } from "@/components/data-table";
import { StockDialog } from "@/components/stock-dialog";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/dialog";
import { Badge, PageHeader } from "@/components/ui/display";
import { deleteProduct } from "@/lib/actions";
import { formatNumber, formatRupiah } from "@/lib/money";
import { submit } from "@/lib/submit";
import { ProductDialog } from "./product-dialog";

export type ProductRow = {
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

export function ProductList({ products, isAdmin }: { products: ProductRow[]; isAdmin: boolean }) {
  const [editing, setEditing] = useState<ProductRow | "new" | null>(null);
  const [adjusting, setAdjusting] = useState<ProductRow | null>(null);
  const categories = useMemo(() => [...new Set(products.flatMap((p) => p.category ?? []))].sort(), [products]);

  const columns = useMemo(() => {
    const list: ColumnDef<ProductRow>[] = [
      { accessorKey: "sku", header: "SKU" },
      { accessorKey: "name", header: "Nama Produk", cell: ({ row }) => <span className="font-medium">{row.original.name}</span> },
      { accessorKey: "category", header: "Kategori", cell: ({ row }) => row.original.category ?? "-" },
    ];
    if (isAdmin) {
      list.push({
        accessorKey: "costPrice",
        header: "Harga Modal",
        meta: { numeric: true },
        cell: ({ row }) => formatRupiah(row.original.costPrice ?? 0),
      });
    }
    list.push(
      {
        accessorKey: "sellPrice",
        header: "Harga Jual",
        meta: { numeric: true },
        cell: ({ row }) => formatRupiah(row.original.sellPrice),
      },
      {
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
      },
    );
    if (isAdmin) {
      list.push({
        id: "actions",
        header: "",
        meta: { numeric: true },
        cell: ({ row: { original: p } }) => (
          <span className="inline-flex">
            <Button variant="ghost" size="icon" title="Restock / sesuaikan stok" aria-label={`Sesuaikan stok ${p.name}`} onClick={() => setAdjusting(p)}>
              <Boxes />
            </Button>
            <Button variant="ghost" size="icon" title="Ubah" aria-label={`Ubah ${p.name}`} onClick={() => setEditing(p)}>
              <Pencil />
            </Button>
            <ConfirmDialog
              title={`Hapus ${p.name}?`}
              description="Produk tidak bisa dijual lagi. Riwayat penjualan dan laporannya tetap tersimpan."
              confirmLabel="Hapus produk"
              onConfirm={async () => Boolean(await submit(deleteProduct({ id: p.id }), "Produk dihapus"))}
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
  }, [isAdmin]);

  const addButton = isAdmin && <Button onClick={() => setEditing("new")}><Plus /> Tambah Produk</Button>;
  return (
    <>
      <PageHeader title="Produk">{addButton}</PageHeader>
      <DataTable
        data={products}
        columns={columns}
        searchPlaceholder="Cari SKU, nama, atau kategori"
        empty={{ icon: Package, title: "Belum ada produk", action: addButton }}
      />
      {editing && (
        <ProductDialog product={editing === "new" ? null : editing} categories={categories} onClose={() => setEditing(null)} />
      )}
      {adjusting && <StockDialog products={[adjusting]} onClose={() => setAdjusting(null)} />}
    </>
  );
}
