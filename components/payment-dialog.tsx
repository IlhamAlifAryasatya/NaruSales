"use client";

import { HandCoins } from "lucide-react";
import { useState, type FormEvent } from "react";
import { addPayment } from "@/lib/actions";
import { today } from "@/lib/dates";
import { METHOD_LABEL } from "@/lib/labels";
import { formatRupiah } from "@/lib/money";
import { submit } from "@/lib/submit";
import { FormActions } from "./form-actions";
import { ProofInput, type ProofImage } from "./proof-input";
import { Button } from "./ui/button";
import { Dialog } from "./ui/dialog";
import { Field, Input, MoneyInput, Select } from "./ui/form";

type Props = { saleId: string; invoiceNumber: string; remaining: number };

export function PaymentButton({ size, ...props }: Props & { size?: "sm" | "md" }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button size={size} onClick={() => setOpen(true)}><HandCoins /> Catat Bayar</Button>
      {open && <PaymentDialog {...props} onClose={() => setOpen(false)} />}
    </>
  );
}

function PaymentDialog({ saleId, invoiceNumber, remaining, onClose }: Props & { onClose: () => void }) {
  const [amount, setAmount] = useState(remaining);
  const [method, setMethod] = useState("CASH");
  const [date, setDate] = useState(today);
  const [notes, setNotes] = useState("");
  const [proof, setProof] = useState<ProofImage | null>(null);
  const [pending, setPending] = useState(false);
  const left = remaining - amount;

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setPending(true);
    const saved = await submit(
      addPayment({ saleId, amount, method, date, notes, proof }),
      left === 0 ? `${invoiceNumber} lunas` : "Pembayaran dicatat",
    );
    setPending(false);
    if (saved) onClose();
  }
  return (
    <Dialog open onOpenChange={onClose} title="Catat Pembayaran" description={`${invoiceNumber}, sisa tagihan ${formatRupiah(remaining)}`}>
      <form onSubmit={onSubmit} className="grid gap-4 sm:grid-cols-2">
        <Field
          label="Nominal (Rp)"
          className="sm:col-span-2"
          error={left < 0 ? "Melebihi sisa tagihan" : undefined}
          hint={left > 0 ? `Sisa setelah bayar: ${formatRupiah(left)}` : "Faktur akan menjadi lunas"}
        >
          <MoneyInput autoFocus onFocus={(e) => e.target.select()} value={amount} onChange={setAmount} className="h-11 text-lg font-semibold" />
        </Field>
        <Field label="Metode">
          <Select value={method} onChange={(e) => setMethod(e.target.value)}>
            {Object.entries(METHOD_LABEL).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </Select>
        </Field>
        <Field label="Tanggal">
          <Input type="date" required max={today()} value={date} onChange={(e) => setDate(e.target.value)} />
        </Field>
        <Field label="Catatan (opsional)" className="sm:col-span-2">
          <Input maxLength={200} value={notes} onChange={(e) => setNotes(e.target.value)} />
        </Field>
        <div className="sm:col-span-2"><ProofInput value={proof} onChange={setProof} /></div>
        <FormActions pending={pending} disabled={amount <= 0 || left < 0} onCancel={onClose} className="sm:col-span-2" />
      </form>
    </Dialog>
  );
}
