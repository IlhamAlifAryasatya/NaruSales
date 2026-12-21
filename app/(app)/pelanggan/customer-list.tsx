"use client";

import type { ColumnDef } from "@tanstack/react-table";
import { Pencil, Plus, Trash2, Users } from "lucide-react";
import { useMemo, useState } from "react";
import { CustomerDialog, type CustomerRow } from "@/components/customer-dialog";
import { DataTable } from "@/components/data-table";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/dialog";
import { PageHeader } from "@/components/ui/display";
import { deleteCustomer } from "@/lib/actions";
import { GENERAL_CUSTOMER } from "@/lib/labels";
import { submit } from "@/lib/submit";

export function CustomerList({ customers }: { customers: CustomerRow[] }) {
  const [editing, setEditing] = useState<CustomerRow | "new" | null>(null);
  const columns = useMemo<ColumnDef<CustomerRow>[]>(
    () => [
      { accessorKey: "name", header: "Nama", cell: ({ row }) => <span className="font-medium">{row.original.name}</span> },
      { accessorKey: "phone", header: "No. HP", cell: ({ row }) => row.original.phone ?? "-" },
      { accessorKey: "address", header: "Alamat", cell: ({ row }) => row.original.address ?? "-" },
      { accessorKey: "notes", header: "Catatan", cell: ({ row }) => row.original.notes ?? "-" },
      {
        id: "actions",
        header: "",
        meta: { numeric: true },
        cell: ({ row: { original: c } }) => (
          <span className="inline-flex">
            <Button variant="ghost" size="icon" title="Ubah" aria-label={`Ubah ${c.name}`} onClick={() => setEditing(c)}>
              <Pencil />
            </Button>
            <ConfirmDialog
              title={`Hapus ${c.name}?`}
              description="Pelanggan hilang dari daftar pilihan. Riwayat fakturnya tetap tersimpan."
              confirmLabel="Hapus pelanggan"
              onConfirm={async () => Boolean(await submit(deleteCustomer({ id: c.id }), "Pelanggan dihapus"))}
              trigger={(open) => (
                <Button variant="ghost" size="icon" title="Hapus" aria-label={`Hapus ${c.name}`} onClick={open}>
                  <Trash2 />
                </Button>
              )}
            />
          </span>
        ),
      },
    ],
    [],
  );
  const addButton = <Button onClick={() => setEditing("new")}><Plus /> Tambah Pelanggan</Button>;
  return (
    <>
      <PageHeader title="Pelanggan" description={`Pembeli tanpa nama tercatat sebagai ${GENERAL_CUSTOMER}`}>
        {addButton}
      </PageHeader>
      <DataTable
        data={customers}
        columns={columns}
        searchPlaceholder="Cari nama, HP, atau alamat"
        empty={{ icon: Users, title: "Belum ada pelanggan", action: addButton }}
      />
      {editing && <CustomerDialog customer={editing === "new" ? null : editing} onClose={() => setEditing(null)} />}
    </>
  );
}
