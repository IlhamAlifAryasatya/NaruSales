"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import type { z } from "zod";
import { saveCustomer } from "@/lib/actions";
import { customerSchema } from "@/lib/schemas";
import { submit } from "@/lib/submit";
import { FormActions } from "./form-actions";
import { Dialog } from "./ui/dialog";
import { Field, Input, Textarea } from "./ui/form";

export type CustomerRow = {
  id: string;
  name: string;
  phone: string | null;
  address: string | null;
  notes: string | null;
};

type Props = {
  customer: CustomerRow | null;
  onClose: () => void;
  onSaved?: (customer: { id: string; name: string }) => void;
};

export function CustomerDialog({ customer, onClose, onSaved }: Props) {
  const { register, handleSubmit, getValues, formState: { errors, isSubmitting } } =
    useForm<z.input<typeof customerSchema>, unknown, z.output<typeof customerSchema>>({
      resolver: zodResolver(customerSchema),
      defaultValues: {
        id: customer?.id,
        name: customer?.name ?? "",
        phone: customer?.phone ?? "",
        address: customer?.address ?? "",
        notes: customer?.notes ?? "",
      },
    });
  const onSubmit = handleSubmit(async () => {
    const saved = await submit(saveCustomer(getValues()), "Pelanggan disimpan");
    if (!saved) return;
    onSaved?.(saved.data);
    onClose();
  });
  return (
    <Dialog open onOpenChange={onClose} title={customer ? "Ubah Pelanggan" : "Tambah Pelanggan"}>
      <form onSubmit={onSubmit} className="space-y-4">
        <Field label="Nama" error={errors.name?.message}><Input autoFocus {...register("name")} /></Field>
        <Field label="No. HP" error={errors.phone?.message}><Input type="tel" {...register("phone")} /></Field>
        <Field label="Alamat" error={errors.address?.message}><Textarea {...register("address")} /></Field>
        <Field label="Catatan" error={errors.notes?.message}><Textarea {...register("notes")} /></Field>
        <FormActions pending={isSubmitting} onCancel={onClose} />
      </form>
    </Dialog>
  );
}
