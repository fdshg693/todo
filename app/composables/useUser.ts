export type CurrentUser = { id: number; username: string; role: 'admin' | 'user' }

export const useUser = () => useState<CurrentUser | null>('user', () => null)
