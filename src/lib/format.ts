const rupiah = new Intl.NumberFormat("id-ID");

export function formatRupiah(n: number) {
  return `Rp${rupiah.format(n)}`;
}
