/** ISO string to the value of <input type="datetime-local">, in the browser's time zone. */
export function toLocalInput(iso: string | null): string {
  if (!iso) return ''
  const date = new Date(iso)
  return new Date(date.getTime() - date.getTimezoneOffset() * 60_000).toISOString().slice(0, 16)
}

/** The reverse of toLocalInput. An empty input means no time. */
export function fromLocalInput(value: string): string | null {
  return value ? new Date(value).toISOString() : null
}

export function formatDateTime(iso: string): string {
  return new Date(iso).toLocaleString('ja-JP', { dateStyle: 'medium', timeStyle: 'short' })
}
