import type { Status } from './status.ts'

/** A todo as returned by GET /api/todos. */
export type Todo = { id: number; title: string; body: string; status: Status; remindAt: string | null; tagIds: number[] }
