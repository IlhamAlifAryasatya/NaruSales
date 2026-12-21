"use client";

import { Trash2, UserPlus, X } from "lucide-react";
import { useEffect, useEffectEvent, useMemo, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { toast } from "sonner";
import { Combobox } from "@/components/combobox";
import { CustomerDialog } from "@/components/customer-dialog";
import { ProofInput, type ProofImage } from "@/components/proof-input";
import { Button } from "@/components/ui/button";
import { Card, Kbd, PageHeader, Table, Td, Th, numeric } from "@/components/ui/display";
import { Field, Input, MoneyInput, PercentInput, Select } from "@/components/ui/form";
import type { ItemType } from "@/generated/prisma/enums";
import { createSale } from "@/lib/actions";
import { today } from "@/lib/dates";
import { GENERAL_CUSTOMER, ITEM_LABEL, METHOD_LABEL } from "@/lib/labels";
import { formatNumber, formatRupiah, parsePercent, percentOf } from "@/lib/money";
import { submit } from "@/lib/submit";
import { cn } from "@/lib/utils";
import { SaleDone, type DoneInfo } from "./sale-done";

type Product = { id: string; type: ItemType; sku: string; name: string; sellPrice: number; stock: number };
type Customer = { id: string; name: string; phone?: string | null };
type Line = { productId: string; qty: string; discount: string };
type Mode = "LUNAS" | "DP" | "TEMPO";

/** Treatment tidak punya stok, jadi selalu bisa dijual. */
const outOfStock = (p: Product, qty = 1) => p.type === "PRODUCT" && p.stock < qty;
const stockInfo = (p: Product) => (p.type === "PRODUCT" ? `stok ${formatNumber(p.stock)}` : ITEM_LABEL.TREATMENT);
const validPercent = (text: string) => parsePercent(text) >= 0 && parsePercent(text) <= 100;

const MODES: Record<Mode, string> = { LUNAS: "Lunas", DP: "Sebagian / DP", TEMPO: "Tempo" };

const emptyForm = () => ({
  lines: [] as Line[],
  customer: null as Customer | null,
  date: today(),
  dueDate: "",
  discount: "",
  notes: "",
  mode: "LUNAS" as Mode,
  method: "CASH",
  received: 0,
  proof: null as ProofImage | null,
});

export function SaleForm({ products, customers }: { products: Product[]; customers: Customer[] }) {
  const [form, setForm] = useState(emptyForm);
  const [pending, setPending] = useState(false);
  const [done, setDone] = useState<DoneInfo | null>(null);
  const [addingCustomer, setAddingCustomer] = useState(false);
  const productInput = useRef<HTMLInputElement>(null);
  const customerInput = useRef<HTMLInputElement>(null);
  const receivedInput = useRef<HTMLInputElement>(null);
  const tableBody = useRef<HTMLTableSectionElement>(null);
  const qtyBeforeEdit = useRef("1");

  const patch = (changes: Partial<typeof form>) => setForm((f) => ({ ...f, ...changes }));
  const patchLine = (id: string, changes: Partial<Line>) =>
    setForm((f) => ({ ...f, lines: f.lines.map((l) => (l.productId === id ? { ...l, ...changes } : l)) }));

  const byId = useMemo(() => new Map(products.map((p) => [p.id, p])), [products]);
  const productOptions = useMemo(
    () => products.map((p) => ({
      id: p.id,
      label: p.name,
      code: p.sku,
      detail: outOfStock(p) ? "Stok habis" : `${formatRupiah(p.sellPrice)} · ${stockInfo(p)}`,
      disabled: outOfStock(p),
    })),
    [products],
  );
  const customerOptions = useMemo(
    () => customers.map((c) => ({ id: c.id, label: c.name, detail: c.phone ?? undefined })),
    [customers],
  );

  const lines = form.lines.flatMap((line) => {
    const product = byId.get(line.productId);
    if (!product) return [];
    const qty = Math.max(0, Math.trunc(Number(line.qty) || 0));
    const gross = product.sellPrice * qty;
    const discount = percentOf(parsePercent(line.discount), gross);
    return [{ ...line, product, count: qty, discountAmount: discount, subtotal: gross - discount }];
  });
  const subtotal = lines.reduce((sum, l) => sum + l.subtotal, 0);
  const discount = percentOf(parsePercent(form.discount), subtotal);
  const total = subtotal - discount;
  const cash = form.method === "CASH";
  const change = form.mode === "LUNAS" && cash && form.received > 0 ? form.received - total : 0;

  function addProduct(id: string) {
    // Render langsung agar fokus pindah ke Qty sebelum tombol berikutnya diketik (penting untuk scanner).
    flushSync(() =>
      setForm((f) => {
        const existing = f.lines.find((l) => l.productId === id);
        return {
          ...f,
          lines: existing
            ? f.lines.map((l) => (l === existing ? { ...l, qty: String((Number(l.qty) || 0) + 1) } : l))
            : [...f.lines, { productId: id, qty: "1", discount: "" }],
        };
      }),
    );
    const input = tableBody.current?.querySelector<HTMLInputElement>(`[data-qty="${id}"]`);
    if (!input) return;
    input.focus();
    input.select();
    // Bila kolom ini sudah aktif, onFocus tidak terpanggil, jadi catat jumlah terbaru di sini.
    qtyBeforeEdit.current = input.value;
  }

  /** Scan berturut-turut mengetik barcode ke kolom Qty; kenali sebagai produk, bukan jumlah. */
  function finishQty(line: Line) {
    const code = line.qty.trim().toLowerCase();
    const scanned = code.length >= 4 && products.find((p) => p.sku.toLowerCase() === code);
    if (!scanned) return productInput.current?.focus();
    patchLine(line.productId, { qty: qtyBeforeEdit.current });
    if (!outOfStock(scanned)) addProduct(scanned.id);
    else toast.error(`Stok ${scanned.name} habis`);
  }

  function findProblem() {
    if (lines.length === 0) return "Tambahkan minimal satu produk atau treatment";
    const empty = lines.find((l) => l.count < 1);
    if (empty) return `Isi jumlah ${empty.product.name}`;
    const short = lines.find((l) => outOfStock(l.product, l.count));
    if (short) return `Stok ${short.product.name} hanya ${formatNumber(short.product.stock)}`;
    if (![form.discount, ...lines.map((l) => l.discount)].every(validPercent)) return "Diskon harus antara 0 dan 100 persen";
    if (form.mode === "DP" && form.received <= 0) return "Isi nominal DP";
    if (form.mode === "DP" && form.received >= total) return "DP harus lebih kecil dari total. Pilih Lunas bila dibayar penuh.";
    if (change < 0) return `Uang diterima kurang ${formatRupiah(-change)}`;
    return null;
  }

  async function save() {
    if (pending || done) return;
    const problem = findProblem();
    if (problem) {
      toast.error(problem);
      return;
    }
    const amount = form.mode === "LUNAS" ? total : form.mode === "DP" ? form.received : 0;
    setPending(true);
    const saved = await submit(
      createSale({
        customerId: form.customer?.id ?? null,
        date: form.date,
        dueDate: form.mode !== "LUNAS" && form.dueDate ? form.dueDate : null,
        discount,
        notes: form.notes,
        items: lines.map((l) => ({ productId: l.productId, qty: l.count, discount: l.discountAmount })),
        payment: { amount, method: form.method, proof: amount > 0 ? form.proof : null },
        expectedTotal: total,
      }),
    );
    setPending(false);
    if (saved) setDone({ ...saved.data, change });
  }

  const onShortcut = useEffectEvent((event: KeyboardEvent) => {
    if (addingCustomer || done) return;
    const actions: Record<string, () => void> = {
      F2: () => productInput.current?.focus(),
      F4: () => customerInput.current?.focus(),
      F8: () => receivedInput.current?.focus(),
      F9: () => void save(),
    };
    const run = actions[event.key];
    if (!run) return;
    event.preventDefault();
    if (!event.repeat) run();
  });
  useEffect(() => {
    const listener = (event: KeyboardEvent) => onShortcut(event);
    window.addEventListener("keydown", listener);
    return () => window.removeEventListener("keydown", listener);
  }, []);

  return (
    <>
      <PageHeader title="Penjualan Baru" />
      <div className="grid items-start gap-4 grid-cols-1 xl:grid-cols-[minmax(0,1fr)_340px]">
        <Card>
          <div className="flex items-center gap-3 border-b p-3">
            <Combobox
              ref={productInput}
              autoFocus
              className="flex-1"
              label="Cari produk atau treatment"
              placeholder="Ketik nama produk / treatment atau scan barcode, lalu Enter"
              options={productOptions}
              onSelect={(option) => addProduct(option.id)}
            />
            <Kbd>F2</Kbd>
          </div>
          {lines.length === 0 ? (
            <p className="px-4 py-16 text-center text-muted">
              {products.length ? "Belum ada item. Cari produk atau treatment di atas untuk mulai." : "Belum ada produk atau treatment yang bisa dijual."}
            </p>
          ) : (
            <Table>
              <thead>
                <tr>
                  <Th>Produk / Treatment</Th>
                  <Th className="text-right">Harga</Th>
                  <Th className="text-right">Qty</Th>
                  <Th className="text-right">Diskon</Th>
                  <Th className="text-right">Subtotal</Th>
                  <Th><span className="sr-only">Hapus</span></Th>
                </tr>
              </thead>
              <tbody ref={tableBody}>
                {lines.map((line) => {
                  const { product } = line;
                  const short = outOfStock(product, line.count);
                  return (
                    <tr key={line.productId}>
                      <Td className="min-w-44">
                        <p className="font-medium">{product.name}</p>
                        <p className={cn("text-xs", short ? "font-semibold text-danger" : "text-muted")}>
                          {product.sku} · {stockInfo(product)}
                        </p>
                      </Td>
                      <Td className={numeric}>{formatRupiah(product.sellPrice)}</Td>
                      <Td className="w-24">
                        <Input
                          inputMode="numeric"
                          autoComplete="off"
                          data-qty={line.productId}
                          aria-label={`Jumlah ${product.name}`}
                          aria-invalid={short || line.count < 1}
                          className="text-right"
                          value={line.qty}
                          onChange={(e) => patchLine(line.productId, { qty: e.target.value })}
                          onFocus={(e) => {
                            qtyBeforeEdit.current = line.qty;
                            e.target.select();
                          }}
                          onKeyDown={(e) => e.key === "Enter" && finishQty(line)}
                        />
                      </Td>
                      <Td className="w-32">
                        <PercentInput
                          aria-label={`Diskon ${product.name}`}
                          aria-invalid={!validPercent(line.discount)}
                          value={line.discount}
                          onChange={(discount) => patchLine(line.productId, { discount })}
                          onKeyDown={(e) => e.key === "Enter" && productInput.current?.focus()}
                        />
                      </Td>
                      <Td className={cn(numeric, "font-semibold")}>{formatRupiah(line.subtotal)}</Td>
                      <Td className="w-10 px-1">
                        <Button
                          variant="ghost"
                          size="icon"
                          aria-label={`Hapus ${product.name}`}
                          onClick={() => {
                            patch({ lines: form.lines.filter((l) => l.productId !== line.productId) });
                            productInput.current?.focus();
                          }}
                        >
                          <Trash2 />
                        </Button>
                      </Td>
                    </tr>
                  );
                })}
              </tbody>
            </Table>
          )}
        </Card>

        <Card className="space-y-4 p-4">
          <div>
            <p className="mb-1 flex items-center justify-between text-xs font-semibold text-muted">Pelanggan <Kbd>F4</Kbd></p>
            {form.customer ? (
              <div className="flex h-9 items-center justify-between rounded-md bg-primary-soft pl-3 font-semibold">
                {form.customer.name}
                <Button variant="ghost" size="icon" aria-label="Ganti pelanggan" onClick={() => patch({ customer: null })}><X /></Button>
              </div>
            ) : (
              <div className="flex gap-2">
                <Combobox
                  ref={customerInput}
                  className="flex-1"
                  label="Cari pelanggan"
                  placeholder={GENERAL_CUSTOMER}
                  options={customerOptions}
                  onSelect={(option) => patch({ customer: { id: option.id, name: option.label } })}
                />
                <Button variant="outline" className="px-2.5" title="Pelanggan baru" aria-label="Pelanggan baru" onClick={() => setAddingCustomer(true)}><UserPlus /></Button>
              </div>
            )}
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Tanggal">
              <Input type="date" max={today()} value={form.date} onChange={(e) => e.target.value && patch({ date: e.target.value })} />
            </Field>
            <Field label="Diskon Faktur" error={validPercent(form.discount) ? undefined : "Maksimal 100%"}>
              <PercentInput value={form.discount} onChange={(discount) => patch({ discount })} />
            </Field>
          </div>

          <dl className="space-y-1 border-y py-3 tabular-nums">
            <div className="flex justify-between text-muted"><dt>Subtotal</dt><dd>{formatRupiah(subtotal)}</dd></div>
            {discount > 0 && <div className="flex justify-between text-muted"><dt>Diskon</dt><dd>-{formatRupiah(discount)}</dd></div>}
            <div className="flex items-baseline justify-between"><dt className="font-semibold">Total</dt><dd className="text-2xl font-bold">{formatRupiah(total)}</dd></div>
          </dl>

          <div role="group" aria-label="Cara bayar" className="grid grid-cols-3 overflow-hidden rounded-md border">
            {(Object.keys(MODES) as Mode[]).map((mode) => (
              <button
                key={mode}
                type="button"
                aria-pressed={form.mode === mode}
                onClick={() => patch({ mode, received: 0 })}
                className={cn("h-9 border-r text-xs font-semibold last:border-r-0", form.mode === mode ? "bg-primary text-white" : "hover:bg-hover")}
              >
                {MODES[mode]}
              </button>
            ))}
          </div>
          {form.mode !== "TEMPO" && (
            <div className="grid grid-cols-2 gap-3">
              <Field label="Metode">
                <Select value={form.method} onChange={(e) => patch({ method: e.target.value })}>
                  {Object.entries(METHOD_LABEL).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                </Select>
              </Field>
              {(form.mode === "DP" || cash) && (
                <Field label={form.mode === "DP" ? "Nominal DP (F8)" : "Uang Diterima (F8)"}>
                  <MoneyInput
                    ref={receivedInput}
                    placeholder={form.mode === "DP" ? "0" : "Uang pas"}
                    value={form.received}
                    onChange={(received) => patch({ received })}
                  />
                </Field>
              )}
            </div>
          )}
          {change !== 0 && (
            <p className={cn("flex justify-between rounded-md px-3 py-2 font-semibold tabular-nums", change > 0 ? "bg-success-soft text-success" : "bg-danger-soft text-danger")}>
              <span>{change > 0 ? "Kembalian" : "Uang kurang"}</span>
              <span>{formatRupiah(Math.abs(change))}</span>
            </p>
          )}
          {form.mode !== "TEMPO" && <ProofInput value={form.proof} onChange={(proof) => patch({ proof })} />}
          {form.mode !== "LUNAS" && (
            <>
              <Field label="Jatuh Tempo (opsional)">
                <Input type="date" min={form.date} value={form.dueDate} onChange={(e) => patch({ dueDate: e.target.value })} />
              </Field>
              {!form.customer && (
                <p className="rounded-md bg-warning-soft px-3 py-2 text-warning">Pilih pelanggan agar tagihan ini jelas atas nama siapa.</p>
              )}
            </>
          )}
          <Field label="Catatan (opsional)">
            <Input maxLength={500} value={form.notes} onChange={(e) => patch({ notes: e.target.value })} />
          </Field>
          <Button size="lg" className="w-full" disabled={pending} onClick={save}>
            {pending ? "Menyimpan..." : "Simpan Transaksi"} <Kbd>F9</Kbd>
          </Button>
        </Card>
      </div>

      {addingCustomer && (
        <CustomerDialog customer={null} onClose={() => setAddingCustomer(false)} onSaved={(customer) => patch({ customer })} />
      )}
      {done && (
        <SaleDone
          sale={done}
          onNew={() => {
            setDone(null);
            setForm(emptyForm());
            requestAnimationFrame(() => productInput.current?.focus());
          }}
        />
      )}
    </>
  );
}
