import type { Metadata } from "next";
import { ItemPage } from "@/components/items/item-page";

export const metadata: Metadata = { title: "Treatment" };

export default function TreatmentPage() {
  return <ItemPage type="TREATMENT" />;
}
