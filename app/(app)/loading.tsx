import { Skeleton } from "@/components/ui/display";

export default function Loading() {
  return (
    <div role="status" aria-label="Memuat" className="space-y-4">
      <Skeleton className="h-8 w-48" />
      <Skeleton className="h-14" />
      <Skeleton className="h-80" />
    </div>
  );
}
