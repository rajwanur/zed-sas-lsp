/**
 * Creates a debounced version of a function.
 *
 * Per D-16: Used for the diagnostic pipeline to delay re-parsing
 * until 500ms after the last document change.
 */
export function createDebounceTimer<T extends (...args: any[]) => void>(
  fn: T,
  delayMs: number
): { trigger: T; cancel: () => void } {
  let timer: ReturnType<typeof setTimeout> | undefined;
  return {
    trigger: ((...args: Parameters<T>) => {
      if (timer !== undefined) clearTimeout(timer);
      timer = setTimeout(() => fn(...args), delayMs);
    }) as T,
    cancel: () => {
      if (timer !== undefined) clearTimeout(timer);
    },
  };
}
