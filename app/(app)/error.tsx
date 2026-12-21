"use client";

import { TriangleAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, EmptyState } from "@/components/ui/display";

export default function ErrorPage() {
  return (
    <Card>
      <EmptyState icon={TriangleAlert} title="Halaman gagal dimuat">
        <p>Coba muat ulang halaman ini.</p>
        <Button onClick={() => window.location.reload()}>Muat ulang</Button>
      </EmptyState>
    </Card>
  );
}
