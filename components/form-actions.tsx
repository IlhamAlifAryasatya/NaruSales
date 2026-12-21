import { cn } from "@/lib/utils";
import { Button } from "./ui/button";

type Props = { pending: boolean; onCancel: () => void; disabled?: boolean; className?: string };

export function FormActions({ pending, onCancel, disabled, className }: Props) {
  return (
    <div className={cn("flex justify-end gap-2", className)}>
      <Button variant="outline" onClick={onCancel}>Batal</Button>
      <Button type="submit" disabled={pending || disabled}>{pending ? "Menyimpan..." : "Simpan"}</Button>
    </div>
  );
}
