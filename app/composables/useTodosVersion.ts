/** Counts changes to todos made on this screen. */
export const useTodosVersion = () => useState('todos-version', () => 0)
