import type { Metadata } from "next";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/session";
import { UserList } from "./user-list";

export const metadata: Metadata = { title: "Pengguna" };

export default async function UserPage() {
  const me = await requireAdmin();
  const users = await db.user.findMany({
    orderBy: { name: "asc" },
    select: { id: true, name: true, email: true, role: true, isActive: true },
  });
  return <UserList users={users} currentUserId={me.id} />;
}
