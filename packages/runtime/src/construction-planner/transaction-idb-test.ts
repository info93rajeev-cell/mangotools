/** Minimal serial transaction model: request success may enqueue writes before commit. */
export function serialIdbFactory(): IDBFactory {
  const stores = new Map<string, Map<string, unknown>>();
  const db = {
    transaction() {
      const tasks: (() => void)[] = [];
      let aborted = false;
      const tx = {
        oncomplete: null as (() => void) | null,
        onerror: null as (() => void) | null,
        onabort: null as (() => void) | null,
        error: null,
        abort() {
          aborted = true;
        },
        objectStore(name: string) {
          if (!stores.has(name)) stores.set(name, new Map());
          const data = stores.get(name) as Map<string, unknown>;
          const request = (action: () => unknown) => {
            const req = {
              result: undefined as unknown,
              onsuccess: null as (() => void) | null,
              onerror: null,
            };
            tasks.push(() => {
              req.result = action();
              req.onsuccess?.();
            });
            return req;
          };
          return {
            get: (id: unknown) => request(() => structuredClone(data.get(JSON.stringify(id)))),
            put: (value: { id?: string; projectId?: string; drawingId?: string }) =>
              request(() => {
                data.set(
                  JSON.stringify(value.id ?? [value.projectId, value.drawingId]),
                  structuredClone(value),
                );
                return value.id;
              }),
          };
        },
      };
      setTimeout(() => {
        while (tasks.length && !aborted) tasks.shift()?.();
        if (aborted) tx.onabort?.();
        else tx.oncomplete?.();
      }, 0);
      return tx;
    },
    close() {},
  };
  return {
    open() {
      const req = { result: db, onsuccess: null as (() => void) | null, onerror: null };
      queueMicrotask(() => req.onsuccess?.());
      return req;
    },
  } as unknown as IDBFactory;
}
