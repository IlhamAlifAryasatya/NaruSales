"use client";

import { useId, type ComponentProps, type ReactElement, cloneElement } from "react";
import { formatNumber, parseRupiah } from "@/lib/money";
import { cn } from "@/lib/utils";

const control =
  "w-full rounded-md border bg-surface px-3 placeholder:text-muted/70 disabled:bg-background aria-invalid:border-danger";

export function Input({ className, ...props }: ComponentProps<"input">) {
  return <input className={cn(control, "h-9", className)} {...props} />;
}

export function Textarea({ className, ...props }: ComponentProps<"textarea">) {
  return <textarea rows={2} className={cn(control, "py-2", className)} {...props} />;
}

export function Select({ className, ...props }: ComponentProps<"select">) {
  return <select className={cn(control, "h-9 pr-8", className)} {...props} />;
}

type MoneyInputProps = Omit<ComponentProps<"input">, "value" | "onChange"> & {
  value: number;
  onChange: (value: number) => void;
};

/** Kolom nominal: mengetik 150000 tampil sebagai 150.000. */
export function MoneyInput({ value, onChange, className, ...props }: MoneyInputProps) {
  return (
    <Input
      inputMode="numeric"
      autoComplete="off"
      placeholder="0"
      className={cn("text-right tabular-nums", className)}
      value={value ? formatNumber(value) : ""}
      onChange={(e) => onChange(parseRupiah(e.target.value))}
      {...props}
    />
  );
}

type PercentInputProps = Omit<ComponentProps<"input">, "value" | "onChange"> & {
  value: string;
  onChange: (value: string) => void;
};

/** Kolom persen: cukup ketik angkanya, tanda % sudah ada. */
export function PercentInput({ value, onChange, className, ...props }: PercentInputProps) {
  return (
    <span className="relative block">
      <Input
        inputMode="decimal"
        autoComplete="off"
        placeholder="0"
        className={cn("pr-7 text-right tabular-nums", className)}
        value={value}
        onChange={(e) => {
          const next = e.target.value.replace(".", ",").replace("%", "");
          if (/^\d{0,3}(,\d{0,2})?$/.test(next)) onChange(next);
        }}
        {...props}
      />
      <span aria-hidden className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-muted">%</span>
    </span>
  );
}

type FieldProps = {
  label: string;
  error?: string;
  hint?: string;
  className?: string;
  children: ReactElement<{ id?: string; "aria-invalid"?: boolean; "aria-describedby"?: string }>;
};

export function Field({ label, error, hint, className, children }: FieldProps) {
  const id = useId();
  const note = error ?? hint;
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1 block text-xs font-semibold text-muted">
        {label}
      </label>
      {cloneElement(children, { id, "aria-invalid": Boolean(error), "aria-describedby": note ? `${id}-note` : undefined })}
      {note && (
        <p id={`${id}-note`} className={cn("mt-1 text-xs", error ? "text-danger" : "text-muted")}>
          {note}
        </p>
      )}
    </div>
  );
}
