"use client";

import { ProofPicker } from "@/components/proof-input";
import { saveProof } from "@/lib/actions";
import { submit } from "@/lib/submit";

type Props = { paymentId: string; hasProof: boolean; canUpload: boolean };

export function PaymentProof({ paymentId, hasProof, canUpload }: Props) {
  return (
    <div className="mt-2 flex items-center gap-3">
      {hasProof && (
        <a href={`/api/bukti/${paymentId}`} target="_blank" className="font-medium text-primary hover:underline">
          Lihat bukti
        </a>
      )}
      {canUpload && (
        <ProofPicker
          size="sm"
          className="relative"
          label={hasProof ? "Ganti" : "Tambah Bukti"}
          onPick={async (image) => {
            await submit(saveProof({ paymentId, image }), "Bukti pembayaran disimpan");
          }}
        />
      )}
    </div>
  );
}
