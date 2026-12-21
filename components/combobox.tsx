"use client";

import { useId, useState, type KeyboardEvent, type Ref } from "react";
import { cn } from "@/lib/utils";
import { Input } from "./ui/form";

export type Option = { id: string; label: string; code?: string; detail?: string; disabled?: boolean };

type Props = {
  options: Option[];
  onSelect: (option: Option) => void;
  placeholder: string;
  label: string;
  ref?: Ref<HTMLInputElement>;
  autoFocus?: boolean;
  id?: string;
  className?: string;
};

const MAX_RESULTS = 8;

/** Semua kata harus cocok; kode yang persis sama (hasil scan barcode) selalu di urutan pertama. */
function search(options: Option[], query: string) {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  const matches = options.filter((o) => {
    const text = `${o.code ?? ""} ${o.label} ${o.detail ?? ""}`.toLowerCase();
    return words.every((w) => text.includes(w));
  });
  const exact = matches.findIndex((o) => o.code?.toLowerCase() === query.trim().toLowerCase());
  if (exact > 0) matches.unshift(...matches.splice(exact, 1));
  return matches.slice(0, MAX_RESULTS);
}

export function Combobox({ options, onSelect, placeholder, label, ref, autoFocus, id, className }: Props) {
  const listId = useId();
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const results = open ? search(options, query) : [];

  function choose(option: Option | undefined) {
    if (!option || option.disabled) return;
    setQuery("");
    setOpen(false);
    setActive(0);
    onSelect(option);
  }

  function onKeyDown(event: KeyboardEvent) {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      if (!open) return setOpen(true);
      const step = event.key === "ArrowDown" ? 1 : -1;
      if (results.length) setActive((active + step + results.length) % results.length);
    } else if (event.key === "Enter") {
      event.preventDefault();
      if (open) choose(results[active]);
    } else if (event.key === "Escape" && open) {
      event.stopPropagation();
      setOpen(false);
    }
  }

  return (
    <div className={cn("relative", className)}>
      <Input
        ref={ref}
        id={id}
        role="combobox"
        aria-label={label}
        aria-expanded={open}
        aria-controls={listId}
        aria-activedescendant={results[active] ? `${listId}-${active}` : undefined}
        autoComplete="off"
        autoFocus={autoFocus}
        placeholder={placeholder}
        value={query}
        onChange={(e) => {
          setQuery(e.target.value);
          setActive(0);
          setOpen(true);
        }}
        onClick={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        onKeyDown={onKeyDown}
      />
      {open && (
        <ul id={listId} role="listbox" className="absolute z-30 mt-1 w-full min-w-64 overflow-hidden rounded-md border bg-surface py-1 shadow-lg">
          {results.length === 0 && <li className="px-3 py-2 text-muted">Tidak ditemukan</li>}
          {results.map((option, index) => (
            <li
              key={option.id}
              id={`${listId}-${index}`}
              role="option"
              aria-selected={index === active}
              aria-disabled={option.disabled}
              onMouseDown={(e) => e.preventDefault()}
              onMouseEnter={() => setActive(index)}
              onClick={() => choose(option)}
              className={cn(
                "flex cursor-pointer items-center justify-between gap-3 px-3 py-2",
                index === active && "bg-primary-soft",
                option.disabled && "cursor-not-allowed opacity-50",
              )}
            >
              <span>
                <span className="font-medium">{option.label}</span>
                {option.code && <span className="ml-2 text-xs text-muted">{option.code}</span>}
              </span>
              {option.detail && <span className="whitespace-nowrap text-xs text-muted">{option.detail}</span>}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
