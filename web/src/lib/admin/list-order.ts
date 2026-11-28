// Admin list order: drafts first, then scheduled, published, archived.
// Inside drafts the newest is on top, so the oldest draft sits directly above the latest published item.
const RANK: Record<string, number> = { draft: 0, scheduled: 1, published: 2, archived: 3 };

type Dated = { status: string; created_at?: string | null; published_at?: string | null };

export function sortDraftsFirst<T extends Dated>(rows: T[]): T[] {
  const time = (r: T) => Date.parse((r.status === "published" ? r.published_at || r.created_at : r.created_at) ?? "") || 0;
  return [...rows].sort((a, b) => (RANK[a.status] ?? 4) - (RANK[b.status] ?? 4) || time(b) - time(a));
}

// For lists that keep a manual order (services, work): group by status only, keep the incoming order inside each group.
export function groupByStatus<T extends { status: string }>(rows: T[]): T[] {
  return [...rows].sort((a, b) => (RANK[a.status] ?? 4) - (RANK[b.status] ?? 4));
}
