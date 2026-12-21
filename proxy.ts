import NextAuth from "next-auth";
import { authConfig } from "./auth.config";

// Pemeriksaan awal saja: arahkan pengunjung tanpa sesi ke halaman login.
// Hak akses sesungguhnya diperiksa di setiap halaman, action, dan route handler.
export default NextAuth(authConfig).auth;

export const config = {
  matcher: ["/((?!api|login|_next/static|_next/image|favicon.ico|icon.svg).*)"],
};
