/**
 * Run `tasks` with at most `concurrency` tasks in flight. Every task runs
 * exactly once; a rejecting task never stops the others.
 */
export async function runConcurrently(
  tasks: readonly (() => Promise<unknown>)[],
  concurrency: number,
): Promise<void> {
  if (tasks.length === 0) return;
  const width = Math.min(Math.max(0, concurrency), tasks.length);
  let index = 0;
  await Promise.allSettled(
    Array.from({ length: width }, async () => {
      while (index < tasks.length) {
        // `index` is always in range: width <= tasks.length and each index is
        // dequeued exactly once by a single worker.
        const task = tasks[index++]!;
        await task();
      }
    }),
  );
}
