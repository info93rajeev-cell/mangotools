import type { BuildPart, ConstructionProject } from '@mangotools/runtime';
import type { PDFDocumentProxy } from 'pdfjs-dist';
import { useState } from 'preact/hooks';
import { Button } from '../../primitives/Button.tsx';
import {
  applyPositions,
  type Fields,
  gapKey,
  type Layout,
  type Placement,
  readLayout,
  readPage,
  type TextPage,
} from './drawingPlacement.ts';
import { PlacementReview } from './PlacementReview.tsx';
import css from './placement.module.css';
import { placementText } from './placementStrings.ts';
import { SheetLevels } from './SheetLevels.tsx';
import { keys, placeFloors, savedHeights, storeHeights } from './sheetHeights.ts';
import type { SiteLanguage } from './site/siteStrings.ts';

interface Props {
  pdf: PDFDocumentProxy;
  page: number;
  level: number;
  lang: SiteLanguage;
  parts: BuildPart[];
  project: ConstructionProject;
  update: (fn: (p: ConstructionProject) => ConstructionProject) => Promise<void>;
}

function useLevelForm(p: Props, reset: () => void) {
  const [levels, setLevels] = useState([p.level]);
  const choices = [...new Set(p.parts.map((part) => part.level))].sort((a, b) => a - b);
  const parts = p.parts.filter((part) => levels.includes(part.level));
  const [values, setValues] = useState<Fields>(() => savedHeights(p.project.sheetHeights));
  function edit(key: string, value: string) {
    reset();
    setValues({ ...values, [key]: value });
  }
  function resetLevel(n: number) {
    reset();
    const next = { ...values };
    for (const k of keys) delete next[n + k];
    setValues(next);
  }
  function toggle(n: number) {
    reset();
    if (levels.includes(n)) resetLevelFromSaved(n);
    setLevels(
      levels.includes(n) ? levels.filter((l) => l !== n) : [...levels, n].sort((a, b) => a - b),
    );
  }
  function resetLevelFromSaved(n: number) {
    const next = { ...values };
    const saved = savedHeights(p.project.sheetHeights);
    for (const k of keys) {
      delete next[n + k];
      if (saved[n + k]) next[n + k] = saved[n + k];
    }
    setValues(next);
  }
  return {
    levels,
    choices,
    parts,
    toggle,
    resetLevel,
    values,
    edit,
  };
}
function usePlacement(p: Props) {
  const form = useLevelForm(p, reset);
  const { values, parts } = form;
  const [page, setPage] = useState<TextPage>();
  const [grid, setGrid] = useState<Layout>();
  const [review, setReview] = useState<{ snapshot: ConstructionProject; result: Placement }>();
  const [status, setStatus] = useState('');
  const [busy, setBusy] = useState(false);
  const [checked, confirm] = useState(false);
  function reset() {
    setReview(undefined);
    confirm(false);
    setStatus('');
  }
  async function run() {
    setBusy(true);
    reset();
    try {
      const text = page ?? (await readPage(p.pdf, p.page));
      const found = await readLayout(text, grid, values);
      setGrid(found);
      setPage(text);
      if (!grid || !found.ready) return;
      const result = await placeFloors(p.project, parts, found, values);
      setReview({ snapshot: p.project, result });
    } catch {
      setStatus('failed');
    } finally {
      setBusy(false);
    }
  }
  async function save() {
    if (!review || !checked || busy) return;
    setBusy(true);
    try {
      await p.update((current) => ({
        ...applyPositions(current, review.snapshot, review.result),
        sheetHeights: storeHeights(values),
      }));
      reset();
      setStatus('saved');
    } catch {
      reset();
      setStatus('failed');
    } finally {
      setBusy(false);
    }
  }
  return { ...form, grid, values, review, status, busy, checked, confirm, run, save };
}
type State = ReturnType<typeof usePlacement>;

function GridFields({ form, lang }: { form: State; lang: SiteLanguage }) {
  const { grid, values, edit } = form;
  if (!grid) return null;
  const t = (key: string) => placementText(key, lang);

  return (
    <>
      {(['x', 'y'] as const).map((axis) => (
        <div key={axis}>
          <strong>{axis.toUpperCase()} · </strong>
          {grid.lines
            .filter((l) => l.axis === axis)
            .map((l) => `${l.label} = ${l.positionMm ?? '?'}`)
            .join(' · ')}{' '}
          mm
        </div>
      ))}
      {grid.issues.map((issue, i) => (
        <div key={i} role="alert">
          {issue.axis.toUpperCase()} {issue.label} · {t(issue.reason)}
        </div>
      ))}
      <div class={css.inputs}>
        {grid.spacing.map((g) => (
          <label key={gapKey(g)}>
            {t('distances')} {g.from} – {g.to}
            <input
              required
              type="number"
              min="1"
              step="1"
              value={values[gapKey(g)] ?? g.distanceMm ?? ''}
              onInput={(e) => edit(gapKey(g), e.currentTarget.value)}
            />
          </label>
        ))}
      </div>
    </>
  );
}

export function DrawingPlacement(p: Props) {
  const form = usePlacement(p);
  const t = (key: string) => placementText(key, p.lang);
  const title = form.levels.map((l) => (l < 0 ? t('foundation') : `${t('level')} ${l}`)).join(', ');
  return (
    <details class={css.panel}>
      <summary>
        {t('start')} · {title} ({form.parts.length})
      </summary>
      <p>{t('help')}</p>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void form.run();
        }}
      >
        <fieldset disabled={form.busy}>
          <GridFields form={form} lang={p.lang} />
          {form.grid && <SheetLevels {...form} lang={p.lang} />}
          <Button type="submit" disabled={form.busy || !form.parts.length}>
            {t(form.grid ? 'review' : 'read')}
          </Button>
        </fieldset>
      </form>
      {form.review && (
        <PlacementReview lang={p.lang} parts={form.parts} result={form.review.result} />
      )}
      {!!form.review?.result.placed.length && (
        <>
          <label class={css.confirm}>
            <input
              type="checkbox"
              checked={form.checked}
              disabled={form.busy}
              onChange={(e) => form.confirm(e.currentTarget.checked)}
            />
            {t('confirm')}
          </label>
          <Button
            type="button"
            disabled={form.busy || !form.checked}
            onClick={() => void form.save()}
          >
            {t('save')}
          </Button>
        </>
      )}
      {form.status && <p role="status">{t(form.status)}</p>}
    </details>
  );
}
