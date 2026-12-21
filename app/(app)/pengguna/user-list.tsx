"use client";

import type { ColumnDef } from "@tanstack/react-table";
import { Pencil, Plus, UserCog } from "lucide-react";
import { useMemo, useState } from "react";
import { DataTable } from "@/components/data-table";
import { Button } from "@/components/ui/button";
import { Badge, PageHeader } from "@/components/ui/display";
import { ROLE_LABEL } from "@/lib/labels";
import { UserDialog, type UserRow } from "./user-dialog";

const statusOf = (user: UserRow) => (user.isActive ? "Aktif" : "Nonaktif");

export function UserList({ users, currentUserId }: { users: UserRow[]; currentUserId: string }) {
  const [editing, setEditing] = useState<UserRow | "new" | null>(null);
  const columns = useMemo<ColumnDef<UserRow>[]>(
    () => [
      { accessorKey: "name", header: "Nama", cell: ({ row }) => <span className="font-medium">{row.original.name}</span> },
      { accessorKey: "email", header: "Email" },
      { id: "role", accessorFn: (u) => ROLE_LABEL[u.role], header: "Peran" },
      {
        id: "status",
        accessorFn: statusOf,
        header: "Status",
        cell: ({ row }) => <Badge tone={row.original.isActive ? "success" : "neutral"}>{statusOf(row.original)}</Badge>,
      },
      {
        id: "actions",
        header: "",
        meta: { numeric: true },
        cell: ({ row }) => (
          <Button variant="ghost" size="icon" title="Ubah" aria-label={`Ubah ${row.original.name}`} onClick={() => setEditing(row.original)}>
            <Pencil />
          </Button>
        ),
      },
    ],
    [],
  );
  return (
    <>
      <PageHeader title="Pengguna">
        <Button onClick={() => setEditing("new")}><Plus /> Tambah Pengguna</Button>
      </PageHeader>
      <DataTable
        data={users}
        columns={columns}
        searchPlaceholder="Cari nama atau email"
        empty={{ icon: UserCog, title: "Belum ada pengguna" }}
      />
      {editing && (
        <UserDialog
          user={editing === "new" ? null : editing}
          isSelf={editing !== "new" && editing.id === currentUserId}
          onClose={() => setEditing(null)}
        />
      )}
    </>
  );
}
