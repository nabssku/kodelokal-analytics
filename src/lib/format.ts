export function nomor(value: number) {
  return new Intl.NumberFormat("id-ID").format(value);
}

export function persen(value: number, digits = 1) {
  return `${value.toFixed(digits).replace(".", ",")}%`;
}

export function rupiah(value: number) {
  return new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(value);
}

export function tanggal(iso: string) {
  return new Date(`${iso.slice(0, 10)}T00:00:00`).toLocaleDateString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export function tanggalPendek(iso: string) {
  return new Date(`${iso}T00:00:00`).toLocaleDateString("id-ID", { day: "numeric", month: "short" });
}

export function delta(current: number, previous: number) {
  if (!previous) return 0;
  return ((current - previous) / previous) * 100;
}