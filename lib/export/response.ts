const TYPES = {
  pdf: "application/pdf",
  xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
};

export function fileResponse(content: Buffer, name: string, type: keyof typeof TYPES, download: boolean) {
  return new Response(new Uint8Array(content), {
    headers: {
      "Content-Type": TYPES[type],
      "Content-Disposition": `${download ? "attachment" : "inline"}; filename="${name}.${type}"`,
      "Cache-Control": "private, no-store",
    },
  });
}
