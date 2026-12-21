type Params = Record<string, string | string[] | undefined>;

export const textParam = (value: string | string[] | undefined) =>
  typeof value === "string" ? value.trim().slice(0, 100) : "";

export function pageNumber(value: string | string[] | undefined) {
  const page = Number(value);
  return Number.isInteger(page) && page > 0 && page < 100_000 ? page : 1;
}

/** Link halaman yang mempertahankan filter aktif. */
export const pageLink = (path: string, params: Params) => (page: number) => {
  const entries = Object.entries(params).filter((e): e is [string, string] => typeof e[1] === "string");
  return `${path}?${new URLSearchParams({ ...Object.fromEntries(entries), hal: String(page) })}`;
};
