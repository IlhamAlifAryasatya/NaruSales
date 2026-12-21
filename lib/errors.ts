/** Error yang pesannya aman dan layak ditampilkan ke pengguna. */
export class UserError extends Error {}

export function isUniqueViolation(error: unknown) {
  return typeof error === "object" && error !== null && "code" in error && error.code === "P2002";
}
