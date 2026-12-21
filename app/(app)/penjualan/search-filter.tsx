"use client";

import { useState } from "react";
import { useFilterParams } from "@/components/range-filter";
import { Input, Select } from "@/components/ui/form";
import { STATUS_LABEL } from "@/lib/labels";

export function SearchFilter({ query, status }: { query: string; status: string }) {
  const { update } = useFilterParams();
  const [text, setText] = useState(query);
  return (
    <>
      <form
        role="search"
        className="w-full sm:w-64"
        onSubmit={(e) => {
          e.preventDefault();
          update({ q: text });
        }}
      >
        <Input
          type="search"
          aria-label="Cari faktur atau pelanggan"
          placeholder="Cari no. faktur / pelanggan"
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            if (!e.target.value) update({ q: "" });
          }}
        />
      </form>
      <Select aria-label="Status pembayaran" className="w-40" value={status} onChange={(e) => update({ status: e.target.value })}>
        <option value="">Semua status</option>
        {Object.entries(STATUS_LABEL).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        <option value="BATAL">Dibatalkan</option>
      </Select>
    </>
  );
}
