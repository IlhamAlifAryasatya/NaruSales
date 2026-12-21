"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm } from "react-hook-form";
import type { z } from "zod";
import { FormActions } from "@/components/form-actions";
import { Dialog } from "@/components/ui/dialog";
import { Field, Input, MoneyInput } from "@/components/ui/form";
import type { ItemType } from "@/generated/prisma/enums";
import { saveProduct } from "@/lib/actions";
import { ITEM_LABEL } from "@/lib/labels";
import { productSchema } from "@/lib/schemas";
import { submit } from "@/lib/submit";
import type { ItemRow } from "./item-list";

type Props = { type: ItemType; item: ItemRow | null; categories: string[]; onClose: () => void };

export function ItemDialog({ type, item, categories, onClose }: Props) {
  const label = ITEM_LABEL[type];
  const hasStock = type === "PRODUCT";
  const { register, control, handleSubmit, getValues, formState: { errors, isSubmitting } } =
    useForm<z.input<typeof productSchema>, unknown, z.output<typeof productSchema>>({
      resolver: zodResolver(productSchema),
      defaultValues: {
        id: item?.id,
        type,
        sku: item?.sku ?? "",
        name: item?.name ?? "",
        category: item?.category ?? "",
        costPrice: item?.costPrice ?? 0,
        sellPrice: item?.sellPrice ?? 0,
        minStock: item?.minStock ?? 5,
        initialStock: 0,
      },
    });
  // Yang dikirim nilai mentah form; server menjalankan validasi dan transformasi yang sama.
  const onSubmit = handleSubmit(async () => {
    if (await submit(saveProduct(getValues()), `${label} disimpan`)) onClose();
  });
  return (
    <Dialog open onOpenChange={onClose} title={`${item ? "Ubah" : "Tambah"} ${label}`}>
      <form onSubmit={onSubmit} className="grid gap-4 sm:grid-cols-2">
        <Field label={hasStock ? "SKU / Barcode" : "Kode"} error={errors.sku?.message}>
          <Input autoFocus {...register("sku")} />
        </Field>
        <Field label="Kategori" error={errors.category?.message}>
          <Input list="kategori" {...register("category")} />
        </Field>
        <datalist id="kategori">{categories.map((c) => <option key={c} value={c} />)}</datalist>
        <Field label={`Nama ${label}`} error={errors.name?.message} className="sm:col-span-2">
          <Input {...register("name")} />
        </Field>
        <Controller
          control={control}
          name="costPrice"
          render={({ field }) => (
            <Field label={hasStock ? "Harga Modal (Rp)" : "Modal Bahan (Rp)"} error={errors.costPrice?.message}><MoneyInput {...field} /></Field>
          )}
        />
        <Controller
          control={control}
          name="sellPrice"
          render={({ field }) => (
            <Field label={hasStock ? "Harga Jual (Rp)" : "Harga (Rp)"} error={errors.sellPrice?.message}><MoneyInput {...field} /></Field>
          )}
        />
        {hasStock && !item && (
          <Field label="Stok Awal" error={errors.initialStock?.message}>
            <Input type="number" min={0} {...register("initialStock", { valueAsNumber: true })} />
          </Field>
        )}
        {hasStock && (
          <Field label="Peringatan Stok Minimum" error={errors.minStock?.message}>
            <Input type="number" min={0} {...register("minStock", { valueAsNumber: true })} />
          </Field>
        )}
        <FormActions pending={isSubmitting} onCancel={onClose} className="sm:col-span-2" />
      </form>
    </Dialog>
  );
}
