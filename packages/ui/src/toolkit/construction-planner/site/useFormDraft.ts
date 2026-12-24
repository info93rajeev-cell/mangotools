import { useState } from 'preact/hooks';

/** Kept in memory only. It is gone when the page is closed or loaded again. */
const kept = new Map<string, unknown>();

export interface FormDraft<T extends object> {
  values: T;
  /** Changes some of the fields, such as `change({ text: 'new' })`. */
  change: (patch: Partial<T>) => void;
  /** Call it after saving, after cancelling, and from the "Clear" button. */
  clear: () => void;
  /** Keep convenient defaults on screen after saving, without keeping a draft. */
  clearTo: (next: T) => void;
  /** True when the form came back with something typed before. Show <DraftNote> then. */
  restored: boolean;
}

/**
 * What a person typed in a form, kept while they look at another tab.
 *
 *   const draft = useFormDraft(`expense:${project.id}`, { amount: '', what: '' });
 *   <TextInput value={draft.values.amount} onValue={(amount) => draft.change({ amount })} />
 *
 * The key must name the project, because stage ids are the same in every project. Give the form
 * component the same value as its `key` if one form is reused for several records.
 */
export function useFormDraft<T extends object>(key: string, blank: T): FormDraft<T> {
  const [values, setValues] = useState<T>(() => (kept.get(key) as T | undefined) ?? blank);
  const [restored, setRestored] = useState(() => kept.has(key));
  const clearTo = (next: T) => {
    kept.delete(key);
    setValues(next);
    setRestored(false);
  };
  return {
    values,
    restored,
    change: (patch) =>
      setValues((prev) => {
        const next = { ...prev, ...patch };
        // Insertion order tells a page which of several unfinished forms was typed in last.
        kept.delete(key);
        if (JSON.stringify(next) !== JSON.stringify(blank)) kept.set(key, next);
        return next;
      }),
    clear: () => clearTo(blank),
    clearTo,
  };
}

/** Tells a page to open the form again, because something was typed in it. */
export const hasFormDraft = (key: string): boolean => kept.has(key);

export function lastFormDraft<T>(items: readonly T[], key: (item: T) => string): T | null {
  const drafts = new Map(items.map((item) => [key(item), item]));
  let last: T | null = null;
  for (const id of kept.keys()) last = drafts.get(id) ?? last;
  return last;
}
