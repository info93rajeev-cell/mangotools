import type { ConstructionProject, ProjectRevision, SavedBar } from '@mangotools/runtime';
import { createContext } from 'preact';
import { useContext, useState } from 'preact/hooks';
import { Button } from '../../primitives/Button.tsx';
import css from './cutReview.module.css';
import { beamMain, cutReview, saveCheck, setStock, today } from './cutReview.ts';
import { type CutKey, cutText } from './cutStrings.ts';
import type { SiteLanguage } from './site/siteStrings.ts';

type Update = (fn: (current: ConstructionProject) => ConstructionProject) => Promise<void>;
export const CutUpdates = createContext<Update | undefined>(undefined);
interface Props {
  project?: ConstructionProject | null;
  revision?: ProjectRevision;
  lang: SiteLanguage;
}
function useSave({ project, revision, lang }: Props) {
  const update = useContext(CutUpdates);
  const [failed, fail] = useState(false);
  const [busy, wait] = useState(false);
  const save = async (fn: Parameters<Update>[0]) => {
    fail(false);
    wait(true);
    try {
      await update?.((current) => {
        if (
          current.id !== project?.id ||
          current.currentRevisionNumber !== revision?.revisionNumber ||
          current.stockLengthMm !== project.stockLengthMm
        )
          throw Error();
        return fn(current);
      });
    } catch {
      fail(true);
    } finally {
      wait(false);
    }
  };
  return {
    save,
    busy,
    error: failed && <p role="alert">{cutText('fail', lang)}</p>,
    editable: update && project?.currentRevisionNumber === revision?.revisionNumber,
  };
}
export function StockLength(props: Props) {
  const { project, lang } = props;
  const { save, busy, error, editable } = useSave(props);
  if (!editable)
    return project?.stockLengthMm ? (
      <p>
        {cutText('stockSaved', lang)} · {project.stockLengthMm / 1000} m
      </p>
    ) : null;
  return (
    <form
      class={css.review}
      onSubmit={(e) => {
        e.preventDefault();
        const mm = Number(new FormData(e.currentTarget).get('stock')) * 1000;
        void save((p) => setStock(p, mm));
      }}
    >
      <label>
        {cutText('stock', lang)}
        <input
          name="stock"
          required
          type="number"
          min="0.001"
          max="1000"
          step="0.001"
          defaultValue={String((project?.stockLengthMm ?? 12000) / 1000)}
        />
      </label>
      <Button type="submit" disabled={busy}>
        {cutText('save', lang)}
      </Button>
      {project?.stockLengthMm && (
        <strong role="status">
          {cutText('stockSaved', lang)} · {project.stockLengthMm / 1000} m
        </strong>
      )}
      <small>{cutText('advice', lang)}</small>
      {error}
    </form>
  );
}
type Row = Props & { item: SavedBar };
export function CutStatus({ item, project, revision, lang }: Row) {
  const review = cutReview(item, project, revision, lang);
  return (
    <strong class={review.state === 'no' ? css.blocked : undefined}>
      {[`${cutText('ask', lang)} ${review.label}`, review.detail].filter(Boolean).join(' · ')}
    </strong>
  );
}
export function CutConfirmation(props: Row) {
  const { item, project, revision, lang } = props;
  const { save, busy, error, editable } = useSave(props);
  const t = (key: CutKey) => cutText(key, lang);
  const review = cutReview(item, project, revision, lang);
  if (!editable || !revision || !project?.stockLengthMm || review.blocked) return null;
  if (review.state === 'confirmed')
    return (
      <div class={css.review}>
        <Button
          type="button"
          disabled={busy}
          onClick={() => void save((p) => saveCheck(p, revision, item))}
        >
          {t('undo')}
        </Button>
        {error}
      </div>
    );
  return (
    <form
      class={css.review}
      onSubmit={(e) => {
        e.preventDefault();
        const data = new FormData(e.currentTarget);
        if (!data.has('checked')) return;
        void save((p) =>
          saveCheck(p, revision, item, {
            name: String(data.get('name')),
            date: String(data.get('date')),
            checked: true,
            ...(beamMain(item)
              ? { startMm: Number(data.get('start')), endMm: Number(data.get('end')) }
              : {}),
          }),
        );
      }}
    >
      {beamMain(item) && (
        <>
          <small>{t('supports')}</small>
          {(['start', 'end'] as const).map((k) => (
            <label key={k}>
              {t(k)}
              <input type="number" required min="1" step="1" name={k} />
            </label>
          ))}
        </>
      )}
      <label>
        {t('name')}
        <input name="name" required maxLength={100} />
      </label>
      <label>
        {t('date')}
        <input name="date" required type="date" max={today()} />
      </label>
      <label>
        <input type="checkbox" name="checked" required />
        {t('tick')}
      </label>
      <Button type="submit" disabled={busy}>
        {t('confirm')}
      </Button>
      {error}
    </form>
  );
}
