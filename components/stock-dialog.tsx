"use client";

import { useState, type FormEvent } from "react";
import { adjustStock } from "@/lib/actions";
import { ADJUST_REASONS } from "@/lib/labels";
import { formatNumber } from "@/lib/money";
import { submit } from "@/lib/submit";
import { Combobox } from "./combobox";
import { FormActions } from "./form-actions";
import { Dialog } from "./ui/dialog";
import { Field, Input, Select } from "./ui/form";

type StockProduct = { id: string; sku: string; name: string; stock: number };

type Props = {
  products: StockProduct[];
  /** Tampilkan pencarian produk (dipakai di halaman Mutasi Stok). */
  selectable?: boolean;
  onClose: () => void;
};

export function StockDialog({ products, selectable, onClose }: Props) {
  const [product, setProduct] = useState(selectable ? null : products[0]);
  const [type, setType] = useState("IN");
  const [qty, setQty] = useState("");
  const [reason, setReason] = useState("RESTOCK");
  const [note, setNote] = useState("");
  const [pending, setPending] = useState(false);
  const change = (type === "IN" ? 1 : -1) * (Number(qty) || 0);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    if (!product) return;
    setPending(true);
    const input = { productId: product.id, type, qty: Number(qty), reason, note };
    const saved = await submit(adjustStock(input), "Stok diperbarui");
    setPending(false);
    if (saved) onClose();
  }
  return (
    <Dialog open onOpenChange={onClose} title="Restock / Penyesuaian Stok">
      <form onSubmit={onSubmit} className="grid gap-4 sm:grid-cols-2">
        {selectable && (
          <Combobox
            className="sm:col-span-2"
            autoFocus
            label="Cari produk"
            placeholder="Cari nama atau SKU"
            options={products.map((p) => ({ id: p.id, label: p.name, code: p.sku, detail: `Stok ${formatNumber(p.stock)}` }))}
            onSelect={(option) => setProduct(products.find((p) => p.id === option.id) ?? null)}
          />
        )}
        {product && (
          <p className="flex justify-between gap-3 rounded-md bg-primary-soft px-3 py-2 sm:col-span-2">
            <strong>{product.name}</strong>
            <span className="whitespace-nowrap tabular-nums">
              Stok {formatNumber(product.stock)}
              {change !== 0 && ` → ${formatNumber(product.stock + change)}`}
            </span>
          </p>
        )}
        <Field label="Jenis">
          <Select
            value={type}
            onChange={(e) => {
              setType(e.target.value);
              setReason(e.target.value === "IN" ? "RESTOCK" : "OPNAME");
            }}
          >
            <option value="IN">Tambah stok</option>
            <option value="OUT">Kurangi stok</option>
          </Select>
        </Field>
        <Field label="Jumlah">
          <Input type="number" min={1} required value={qty} onChange={(e) => setQty(e.target.value)} />
        </Field>
        <Field label="Alasan">
          <Select value={reason} onChange={(e) => setReason(e.target.value)}>
            {Object.entries(ADJUST_REASONS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </Select>
        </Field>
        <Field label="Catatan (opsional)">
          <Input maxLength={200} value={note} onChange={(e) => setNote(e.target.value)} />
        </Field>
        <FormActions pending={pending} disabled={!product} onCancel={onClose} className="sm:col-span-2" />
      </form>
    </Dialog>
  );
}
