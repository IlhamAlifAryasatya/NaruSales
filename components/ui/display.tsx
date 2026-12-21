import type { LucideIcon } from "lucide-react";
import type { ComponentProps, ReactNode } from "react";
import type { PaymentStatus } from "@/generated/prisma/enums";
import { STATUS_LABEL } from "@/lib/labels";
import { cn } from "@/lib/utils";

export function Card({ className, ...props }: ComponentProps<"section">) {
  return <section className={cn("rounded-lg border bg-surface", className)} {...props} />;
}

const TONES = {
  success: "bg-success-soft text-success",
  warning: "bg-warning-soft text-warning",
  danger: "bg-danger-soft text-danger",
  neutral: "bg-background text-muted",
  info: "bg-primary-soft text-primary-dark",
};

export function Badge({ tone = "neutral", children }: { tone?: keyof typeof TONES; children: ReactNode }) {
  return (
    <span className={cn("inline-block whitespace-nowrap rounded px-2 py-0.5 text-xs font-semibold", TONES[tone])}>
      {children}
    </span>
  );
}

export function StatusBadge({ status, cancelled }: { status: PaymentStatus; cancelled?: boolean }) {
  if (cancelled) return <Badge>Dibatalkan</Badge>;
  const tone = status === "PAID" ? "success" : status === "PARTIAL" ? "warning" : "danger";
  return <Badge tone={tone}>{STATUS_LABEL[status]}</Badge>;
}

export function PageHeader({ title, description, children }: { title: string; description?: string; children?: ReactNode }) {
  return (
    <header className="mb-4 flex flex-wrap items-center justify-between gap-3">
      <div>
        <h1 className="text-xl font-bold">{title}</h1>
        {description && <p className="mt-0.5 text-muted">{description}</p>}
      </div>
      {children && <div className="flex flex-wrap items-center gap-2">{children}</div>}
    </header>
  );
}

export function EmptyState({ icon: Icon, title, children }: { icon: LucideIcon; title: string; children?: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-2 px-4 py-12 text-center text-muted">
      <Icon className="size-8 opacity-60" aria-hidden />
      <p className="font-semibold text-foreground">{title}</p>
      {children}
    </div>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn("animate-pulse rounded-md bg-line/70", className)} />;
}

export function Kbd({ children }: { children: ReactNode }) {
  return (
    <kbd className="hidden rounded border border-current/30 px-1.5 font-sans text-[11px] font-semibold opacity-80 lg:inline-block">
      {children}
    </kbd>
  );
}

/* Tabel */
export function Table({ className, ...props }: ComponentProps<"table">) {
  return (
    <div className="relative overflow-x-auto">
      <table className={cn("w-full border-collapse", className)} {...props} />
    </div>
  );
}
export function Th({ className, ...props }: ComponentProps<"th">) {
  return (
    <th
      className={cn("whitespace-nowrap border-b bg-hover px-3 py-2.5 text-left text-xs font-semibold text-muted", className)}
      {...props}
    />
  );
}
export function Td({ className, ...props }: ComponentProps<"td">) {
  return <td className={cn("border-b px-3 py-2.5", className)} {...props} />;
}
export const numeric = "text-right tabular-nums whitespace-nowrap";
