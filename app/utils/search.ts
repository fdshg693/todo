/** Partial match on the title, ignoring letter case. An empty query matches everything. */
export function titleMatches(title: string, query: string): boolean {
  return title.toLowerCase().includes(query.trim().toLowerCase())
}
