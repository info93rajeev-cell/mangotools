import type { BuildPart, ConstructionProject } from '@mangotools/runtime';
import type { PDFDocumentProxy } from 'pdfjs-dist';
import { useState } from 'preact/hooks';
import { Button } from '../../primitives/Button.tsx';
import {
  applyPositions,
  checkPositions,
  type Fields,
  gapKey,
  type Layout,
  modelInput,
  type Placement,
  readLayout,
  readPage,
  type TextPage,
} from './drawingPlacement.ts';
import { PlacementReview } from './PlacementReview.tsx';
import css from './placement.module.css';
import { placementText } from './placementStrings.ts';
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
function usePlacement(p: Props) {
  const [page, setPage] = useState<TextPage>();
  const [grid, setGrid] = useState<Layout>();
  const [values, setValues] = useState<Fields>({});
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
      const input = modelInput(p.project, p.parts, p.level, found, values);
      const result = await checkPositions(input);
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
      await p.update((current) => applyPositions(current, review.snapshot, review.result));
      reset();
      setStatus('saved');
    } catch {
      reset();
      setStatus('failed');
    } finally {
      setBusy(false);
    }
  }
  function edit(key: string, value: string) {
    reset();
    setValues({ ...values, [key]: value });
  }
  return { grid, values, review, status, busy, checked, confirm, run, save, edit };
}
type State = ReturnType<typeof usePlacement>;

function GridFields({ form, level, lang }: { form: State; level: number; lang: SiteLanguage }) {
  const { grid, values, edit } = form;
  if (!grid) return null;
  const t = (key: string) => placementText(key, lang);
  const keys = level === -1 ? ['foundationDepthMm'] : ['floorTopMm', 'storeyHeightMm', 'beamTopMm'];
  return (
    <>
      {(['x', 'y'] as const).map((axis) => (
        <div key={axis}>
          <strong>{axis.toUpperCase()} · </strong>
          {grid.lines
            .filter((l) => l.axis === axis)
            .map((l) => l.label + ' = ' + (l.positionMm ?? '?'))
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
        {keys.map((k) => (
          <label key={k}>
            {t(k)}
            <input
              required
              type="number"
              min={k === 'floorTopMm' ? 0 : 1}
              max="1000000"
              step="1"
              value={values[k] ?? ''}
              onInput={(e) => edit(k, e.currentTarget.value)}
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
  const title = p.level < 0 ? t('foundation') : t('level') + ' ' + p.level;
  return (
    <details class={css.panel}>
      <summary>
        {t('start')} · {title} ({p.parts.length})
      </summary>
      <p>{t('help')}</p>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void form.run();
        }}
      >
        <fieldset disabled={form.busy}>
          <GridFields form={form} level={p.level} lang={p.lang} />
          <Button type="submit" disabled={form.busy}>
            {t(form.grid ? 'review' : 'read')}
          </Button>
        </fieldset>
      </form>
      {form.review && <PlacementReview lang={p.lang} parts={p.parts} result={form.review.result} />}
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
