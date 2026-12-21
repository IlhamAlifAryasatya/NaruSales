"use client";

import { Bar, BarChart, LabelList, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { formatNumber } from "@/lib/money";

type Item = { name: string; qty: number };

export function TopProducts({ products }: { products: Item[] }) {
  return (
    <figure className="p-4" aria-label={`Produk terlaris: ${products.map((p) => `${p.name} ${p.qty} terjual`).join(", ")}`}>
      <ResponsiveContainer width="100%" height={products.length * 48 + 8}>
        <BarChart data={products} layout="vertical" margin={{ top: 0, right: 44, bottom: 0, left: 0 }}>
          <XAxis type="number" hide domain={[0, "dataMax"]} />
          <YAxis type="category" dataKey="name" width={130} axisLine={false} tickLine={false} tick={{ fill: "var(--color-foreground)", fontSize: 12 }} />
          <Tooltip
            cursor={{ fill: "var(--color-hover)" }}
            formatter={(value) => [`${formatNumber(Number(value))} terjual`, null]}
            separator=""
            contentStyle={{ borderRadius: 6, borderColor: "var(--color-line)", fontSize: 12 }}
            itemStyle={{ color: "var(--color-foreground)" }}
          />
          <Bar dataKey="qty" fill="var(--color-primary)" barSize={20} radius={[0, 4, 4, 0]} isAnimationActive={false}>
            <LabelList dataKey="qty" position="right" fill="var(--color-foreground)" fontSize={12} fontWeight={600} />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </figure>
  );
}
