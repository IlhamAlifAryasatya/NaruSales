"use server";

import { AuthError } from "next-auth";
import { signIn, signOut } from "@/auth";

export async function login(_previous: string | null, form: FormData) {
  try {
    await signIn("credentials", {
      email: form.get("email"),
      password: form.get("password"),
      redirectTo: "/",
    });
    return null;
  } catch (error) {
    if (error instanceof AuthError) return "Email atau password salah.";
    throw error; // redirect setelah login berhasil
  }
}

export async function logout() {
  await signOut({ redirectTo: "/login" });
}
