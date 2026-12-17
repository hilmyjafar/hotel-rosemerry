export const PAGE_SIZE = 10;

// Escape karakter spesial LIKE supaya pencarian "%" atau "_" tidak jadi wildcard
export function likeTerm(q: string) {
  return `%${q.replace(/[\\%_]/g, "\\$&")}%`;
}

export function parsePage(v: string | undefined) {
  return Number.parseInt(v ?? "1", 10) || 1;
}

export function pageInfo(total: number, requested: number) {
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const page = Math.min(Math.max(1, requested), totalPages);
  return { page, totalPages, offset: (page - 1) * PAGE_SIZE };
}
