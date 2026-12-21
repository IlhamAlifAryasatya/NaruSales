import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/session";
import { STORE } from "@/lib/store";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Masuk" };

export default async function LoginPage() {
  if (await getCurrentUser()) redirect("/");
  return (
    <main className="grid min-h-dvh place-items-center bg-nav p-4">
      <div className="w-full max-w-sm rounded-lg bg-surface p-7">
        <h1 className="text-2xl font-bold">NaruSales</h1>
        <p className="mb-6 mt-1 text-muted">Pencatatan penjualan {STORE.name}</p>
        <LoginForm />
      </div>
    </main>
  );
}
