"use client";

import { ImagePlus, X } from "lucide-react";
import { useEffect, useMemo, useState, type ChangeEvent } from "react";
import { toast } from "sonner";
import { compressImage } from "@/lib/compress-image";
import { cn } from "@/lib/utils";
import { Button, buttonVariants } from "./ui/button";

export type ProofImage = Uint8Array<ArrayBuffer>;

type PickerProps = {
  label: string;
  disabled?: boolean;
  size?: "sm" | "md";
  className?: string;
  onPick: (image: ProofImage) => void | Promise<void>;
};

/** Tombol pilih foto; di HP menawarkan kamera atau galeri. */
export function ProofPicker({ label, disabled, size, className, onPick }: PickerProps) {
  const [busy, setBusy] = useState(false);
  async function onChange(event: ChangeEvent<HTMLInputElement>) {
    const input = event.target;
    const file = input.files?.[0];
    if (!file) return;
    setBusy(true);
    try {
      await onPick(await compressImage(file));
    } catch {
      toast.error("Foto tidak bisa dibaca. Gunakan file JPG, PNG, atau WebP.");
    } finally {
      input.value = "";
      setBusy(false);
    }
  }
  return (
    <label
      className={cn(
        buttonVariants({ variant: "outline", size }),
        "cursor-pointer focus-within:outline-2 focus-within:outline-primary",
        (busy || disabled) && "pointer-events-none opacity-50",
        className,
      )}
    >
      <ImagePlus aria-hidden /> {busy ? "Memproses..." : label}
      <input type="file" accept="image/*" className="sr-only" disabled={busy || disabled} onChange={onChange} />
    </label>
  );
}

/** Kolom bukti pembayaran dengan pratinjau, dipakai di form penjualan dan pembayaran. */
export function ProofInput({ value, onChange }: { value: ProofImage | null; onChange: (image: ProofImage | null) => void }) {
  const url = useMemo(() => (value ? URL.createObjectURL(new Blob([value], { type: "image/jpeg" })) : null), [value]);
  useEffect(() => () => {
    if (url) URL.revokeObjectURL(url);
  }, [url]);
  return (
    <div>
      <p className="mb-1 text-xs font-semibold text-muted">Bukti Pembayaran (opsional)</p>
      {url ? (
        <div className="flex items-center justify-between gap-3 rounded-md border p-2">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={url} alt="Pratinjau bukti pembayaran" className="h-16 max-w-40 rounded object-cover" />
          <Button variant="ghost" size="icon" aria-label="Hapus foto bukti" onClick={() => onChange(null)}><X /></Button>
        </div>
      ) : (
        <ProofPicker label="Upload Foto" className="relative w-full" onPick={onChange} />
      )}
    </div>
  );
}
