import { FileQuestion } from "lucide-react";
import { Card, EmptyState } from "@/components/ui/display";

export default function NotFound() {
  return (
    <Card>
      <EmptyState icon={FileQuestion} title="Data tidak ditemukan">
        <p>Mungkin sudah dihapus, atau Anda tidak punya akses ke data ini.</p>
      </EmptyState>
    </Card>
  );
}
