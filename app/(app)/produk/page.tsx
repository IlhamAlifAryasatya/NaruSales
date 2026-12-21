import type { Metadata } from "next";
import { ItemPage } from "@/components/items/item-page";

export const metadata: Metadata = { title: "Produk" };

export default function ProductPage() {
  return <ItemPage type="PRODUCT" />;
}
