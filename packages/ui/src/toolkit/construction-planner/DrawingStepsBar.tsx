import type { BuildPart, ConstructionProject } from '@mangotools/runtime';
import css from './drawingStepsBar.module.css';
import type { BiText, SiteLanguage } from './site/siteStrings.ts';

export type DrawingStepId = 'find' | 'sizes' | 'place' | 'rooms';
export type DrawingStepState = 'done' | 'next' | 'pending';

export interface DrawingStepItem {
  id: DrawingStepId;
  label: BiText;
  state: DrawingStepState;
}

const STEP_LABELS: Readonly<Record<DrawingStepId, BiText>> = {
  find: { hi: 'हिस्से ढूँढें', en: 'Find parts' },
  sizes: { hi: 'तालिका से माप पढ़ें', en: 'Read sizes' },
  place: { hi: '3D में रखें', en: 'Place in 3D' },
  rooms: { hi: 'कमरे और दीवारें', en: 'Rooms and walls' },
};

const BAR_LABEL: BiText = {
  hi: 'ड्रॉइंग के अगले कदम',
  en: 'Drawing next steps',
};

export function computeDrawingSteps(
  project: ConstructionProject | null,
  sheetParts: readonly BuildPart[],
): DrawingStepItem[] {
  const doneFlags: Record<DrawingStepId, boolean> = {
    find: sheetParts.length > 0,
    sizes: sheetParts.some((part) => Object.keys(part.facts ?? {}).length > 0),
    place: sheetParts.some((part) => part.boxes.length > 0),
    rooms: (project?.buildModel?.rooms?.length ?? 0) > 0,
  };
  const order: DrawingStepId[] = ['find', 'sizes', 'place', 'rooms'];
  let nextAssigned = false;
  return order.map((id) => {
    if (doneFlags[id]) return { id, label: STEP_LABELS[id], state: 'done' };
    if (!nextAssigned) {
      nextAssigned = true;
      return { id, label: STEP_LABELS[id], state: 'next' };
    }
    return { id, label: STEP_LABELS[id], state: 'pending' };
  });
}

export function DrawingStepsBar({
  project,
  sheetParts,
  lang,
}: {
  project: ConstructionProject | null;
  sheetParts: readonly BuildPart[];
  lang: SiteLanguage;
}) {
  const steps = computeDrawingSteps(project, sheetParts);
  return (
    <ol class={css.bar} aria-label={BAR_LABEL[lang]}>
      {steps.map((step, index) => (
        <li
          key={step.id}
          class={`${css.step} ${
            step.state === 'done' ? css.done : step.state === 'next' ? css.next : css.pending
          }`}
          aria-current={step.state === 'next' ? 'step' : undefined}
        >
          <span class={css.badge} aria-hidden="true">
            {step.state === 'done' ? '✓' : index + 1}
          </span>
          <span class={css.label}>{step.label[lang]}</span>
        </li>
      ))}
    </ol>
  );
}
