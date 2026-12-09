import { describe, expect, it } from 'vitest';
import { runConcurrently } from '../scripts/lib/pool';

describe('runConcurrently', () => {
  it('runs every task exactly once', async () => {
    const calls = new Set<number>();
    const tasks = Array.from({ length: 20 }, (_, i) => async () => {
      calls.add(i);
    });
    await runConcurrently(tasks, 4);
    expect(calls.size).toBe(20);
    expect([...calls].sort((a, b) => a - b)).toEqual([...Array(20).keys()]);
  });

  it('keeps running the other tasks when one rejects', async () => {
    const calls = new Set<number>();
    const tasks = [
      async () => {
        calls.add(0);
        throw new Error('boom');
      },
      async () => {
        calls.add(1);
      },
    ];
    await expect(runConcurrently(tasks, 2)).resolves.toBeUndefined();
    expect(calls.size).toBe(2);
  });

  it('runs nothing for an empty list', async () => {
    let ran = false;
    await runConcurrently([async () => {
      ran = true;
    }], 0);
    expect(ran).toBe(false);
  });
});
