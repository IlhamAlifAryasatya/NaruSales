"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm } from "react-hook-form";
import type { z } from "zod";
import { FormActions } from "@/components/form-actions";
import { Dialog } from "@/components/ui/dialog";
import { Field, Input, MoneyInput } from "@/components/ui/form";
import { saveProduct } from "@/lib/actions";
import { productSchema } from "@/lib/schemas";
import { submit } from "@/lib/submit";
import type { ProductRow } from "./product-list";

type Props = { product: ProductRow | null; categories: string[]; onClose: () => void };

export function ProductDialog({ product, categories, onClose }: Props) {
  const { register, control, handleSubmit, getValues, formState: { errors, isSubmitting } } =
    useForm<z.input<typeof productSchema>, unknown, z.output<typeof productSchema>>({
      resolver: zodResolver(productSchema),
      defaultValues: {
        id: product?.id,
        sku: product?.sku ?? "",
        name: product?.name ?? "",
        category: product?.category ?? "",
        costPrice: product?.costPrice ?? 0,
        sellPrice: product?.sellPrice ?? 0,
        minStock: product?.minStock ?? 5,
        initialStock: 0,
      },
    });
  // Yang dikirim nilai mentah form; server menjalankan validasi dan transformasi yang sama.
  const onSubmit = handleSubmit(async () => {
    if (await submit(saveProduct(getValues()), "Produk disimpan")) onClose();
  });
  return (
    <Dialog open onOpenChange={onClose} title={product ? "Ubah Produk" : "Tambah Produk"}>
      <form onSubmit={onSubmit} className="grid gap-4 sm:grid-cols-2">
        <Field label="SKU / Barcode" error={errors.sku?.message}>
          <Input autoFocus {...register("sku")} />
        </Field>
        <Field label="Kategori" error={errors.category?.message}>
          <Input list="kategori" {...register("category")} />
        </Field>
        <datalist id="kategori">{categories.map((c) => <option key={c} value={c} />)}</datalist>
        <Field label="Nama Produk" error={errors.name?.message} className="sm:col-span-2">
          <Input {...register("name")} />
        </Field>
        <Controller
          control={control}
          name="costPrice"
          render={({ field }) => (
            <Field label="Harga Modal (Rp)" error={errors.costPrice?.message}><MoneyInput {...field} /></Field>
          )}
        />
        <Controller
          control={control}
          name="sellPrice"
          render={({ field }) => (
            <Field label="Harga Jual (Rp)" error={errors.sellPrice?.message}><MoneyInput {...field} /></Field>
          )}
        />
        {!product && (
          <Field label="Stok Awal" error={errors.initialStock?.message}>
            <Input type="number" min={0} {...register("initialStock", { valueAsNumber: true })} />
          </Field>
        )}
        <Field label="Peringatan Stok Minimum" error={errors.minStock?.message}>
          <Input type="number" min={0} {...register("minStock", { valueAsNumber: true })} />
        </Field>
        <FormActions pending={isSubmitting} onCancel={onClose} className="sm:col-span-2" />
      </form>
    </Dialog>
  );
}
