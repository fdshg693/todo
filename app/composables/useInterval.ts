/** Runs the callback on mount, then repeatedly, and again when the tab becomes visible. */
export function useInterval(callback: () => unknown, ms: number) {
  let timer: ReturnType<typeof setInterval> | undefined
  const onVisible = () => {
    if (!document.hidden) callback()
  }
  onMounted(() => {
    callback()
    timer = setInterval(callback, ms)
    document.addEventListener('visibilitychange', onVisible)
  })
  onUnmounted(() => {
    clearInterval(timer)
    document.removeEventListener('visibilitychange', onVisible)
  })
}
