"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import type { z } from "zod";
import { FormActions } from "@/components/form-actions";
import { Dialog } from "@/components/ui/dialog";
import { Field, Input, Select } from "@/components/ui/form";
import type { Role } from "@/generated/prisma/enums";
import { saveUser } from "@/lib/actions";
import { ROLE_LABEL } from "@/lib/labels";
import { userSchema } from "@/lib/schemas";
import { submit } from "@/lib/submit";

export type UserRow = { id: string; name: string; email: string; role: Role; isActive: boolean };

export function UserDialog({ user, isSelf, onClose }: { user: UserRow | null; isSelf: boolean; onClose: () => void }) {
  const { register, handleSubmit, formState: { errors, isSubmitting } } =
    useForm<z.input<typeof userSchema>, unknown, z.output<typeof userSchema>>({
      resolver: zodResolver(userSchema),
      defaultValues: {
        id: user?.id,
        name: user?.name ?? "",
        email: user?.email ?? "",
        role: user?.role ?? "STAFF",
        isActive: user?.isActive ?? true,
        password: "",
      },
    });
  const onSubmit = handleSubmit(async (values) => {
    if (await submit(saveUser(values), "Pengguna disimpan")) onClose();
  });
  return (
    <Dialog open onOpenChange={onClose} title={user ? "Ubah Pengguna" : "Tambah Pengguna"}>
      <form onSubmit={onSubmit} className="space-y-4">
        <Field label="Nama" error={errors.name?.message}><Input autoFocus {...register("name")} /></Field>
        <Field label="Email" error={errors.email?.message}>
          <Input type="email" autoComplete="off" {...register("email")} />
        </Field>
        <Field
          label={user ? "Password baru" : "Password"}
          error={errors.password?.message}
          hint={user ? "Kosongkan bila tidak diganti" : "Minimal 8 karakter"}
        >
          <Input type="password" autoComplete="new-password" {...register("password")} />
        </Field>
        {!isSelf && (
          <>
            <Field label="Peran" error={errors.role?.message}>
              <Select {...register("role")}>
                {Object.entries(ROLE_LABEL).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
              </Select>
            </Field>
            <label className="flex items-center gap-2">
              <input type="checkbox" className="size-4 accent-primary" {...register("isActive")} />
              Akun aktif (bisa login)
            </label>
          </>
        )}
        <FormActions pending={isSubmitting} onCancel={onClose} />
      </form>
    </Dialog>
  );
}
