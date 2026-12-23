import { useEffect, useState } from 'preact/hooks';

/** Prints one sheet by itself. Put `data-print-alone` on the sheet while `printing` is true. */
export function usePrintAlone() {
  const [printing, setPrinting] = useState(false);
  useEffect(() => {
    if (!printing) return;
    const done = () => setPrinting(false);
    window.addEventListener('afterprint', done);
    window.print();
    return () => window.removeEventListener('afterprint', done);
  }, [printing]);
  return { printing, print: () => setPrinting(true) };
}
