import { useEffect, useState } from 'preact/hooks';

export interface FieldProblem<F extends string> {
  field: F;
  text: string;
}

/** An error shown under its own box, with that box focused. Box ids are `${prefix}-${field}`. */
export function useFieldError<F extends string>(prefix: string) {
  const [problem, setProblem] = useState<FieldProblem<F> | null>(null);
  useEffect(() => {
    if (!problem) return;
    const box = document.getElementById(`${prefix}-${problem.field}`);
    const target = box?.matches('input,select,textarea,button')
      ? box
      : box?.querySelector<HTMLElement>('input,select,button');
    target?.focus();
    target?.scrollIntoView({ block: 'center' });
  }, [problem, prefix]);
  return {
    of: (field: F) => (problem?.field === field ? problem.text : null),
    fail: (field: F, text: string) => setProblem({ field, text }),
    clear: () => setProblem(null),
  };
}
