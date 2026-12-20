export const STATUSES = ['not_started', 'in_progress', 'done'] as const

export type Status = (typeof STATUSES)[number]

export const STATUS_LABELS: Record<Status, string> = { not_started: '着手前', in_progress: '着手中', done: '完了' }
