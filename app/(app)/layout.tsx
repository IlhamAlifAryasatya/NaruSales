import { Shell } from "@/components/shell";
import { requireUser } from "@/lib/session";
import { STORE } from "@/lib/store";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  return <Shell storeName={STORE.name} user={{ name: user.name, role: user.role }}>{children}</Shell>;
}
