import { describe, expect, it } from 'vitest';
import { BackStack, type HistoryHost } from './backStack.ts';

/** A browser history with a page before ours. `back` is the person's button. */
function fakeBrowser(saved: unknown[] = [null], at = saved.length - 1) {
  const entries = [...saved];
  const queue: (() => void)[] = [];
  let left = false;
  const host: HistoryHost = {
    read: () => entries[at],
    push: (state) => {
      at += 1;
      entries.splice(at, entries.length, structuredClone(state));
    },
    replace: (state) => {
      entries[at] = structuredClone(state);
    },
    go: (steps) => queue.push(() => move(steps)),
    later: (run) => queue.push(run),
  };
  const stack = new BackStack(host);
  const shown: string[] = [];
  stack.onTab = (tab) => shown.push(tab);
  function move(steps: number) {
    at += steps;
    if (at < 0) {
      left = true;
      return;
    }
    stack.popped(entries[at]);
  }
  const settle = () => {
    for (let run = queue.shift(); run; run = queue.shift()) run();
  };
  return {
    stack,
    shown,
    settle,
    entries,
    back: () => {
      move(-1);
      settle();
    },
    depth: () => at,
    left: () => left,
  };
}

describe('the back button', () => {
  it('closes the open window, then goes to the tab before, then leaves', () => {
    const b = fakeBrowser();
    b.stack.reset('today', 'p1');
    b.settle();
    b.stack.openTab('money');
    b.settle();
    let open = true;
    b.stack.add({ close: () => (open = false) });
    b.settle();
    expect(b.depth()).toBe(2);
    b.back();
    expect([open, b.shown]).toEqual([false, []]);
    b.back();
    expect(b.shown).toEqual(['today']);
    b.back();
    expect(b.left()).toBe(true);
  });

  it('leaves no dead entry behind when a window is closed by its own button', () => {
    const b = fakeBrowser();
    b.stack.reset('today', 'p1');
    const sheet = { close: () => {} };
    b.stack.add(sheet);
    b.settle();
    b.stack.remove(sheet);
    b.settle();
    expect(b.depth()).toBe(0);
    // One tap in the sheet closes it and opens a tab: the entry is used again.
    b.stack.add(sheet);
    b.settle();
    b.stack.remove(sheet);
    b.stack.openTab('work');
    b.settle();
    expect(b.depth()).toBe(1);
    b.back();
    expect(b.shown).toEqual(['today']);
  });

  it('opens the same tab after a reload, and still goes back from it', () => {
    const before = fakeBrowser();
    before.stack.reset('today', 'p1');
    before.settle();
    before.stack.openTab('work');
    before.stack.add({ close: () => {} });
    before.settle();
    expect(before.depth()).toBe(2);
    const after = fakeBrowser(before.entries, 2);
    expect(after.stack.restore('p1')).toBe('work');
    after.settle();
    // The window is gone with the reload, so its entry goes too.
    expect(after.depth()).toBe(1);
    after.back();
    expect(after.shown).toEqual(['today']);
    expect(fakeBrowser(before.entries, 2).stack.restore('p2')).toBeNull();
  });

  it('forgets the tabs of another project', () => {
    const b = fakeBrowser();
    b.stack.reset('today', 'p1');
    b.stack.openTab('work');
    b.settle();
    b.stack.reset('setup', 'p2');
    b.settle();
    expect(b.depth()).toBe(0);
    b.back();
    expect(b.left()).toBe(true);
  });
});
