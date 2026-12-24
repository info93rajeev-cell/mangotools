import type { ConstructionProject } from '@mangotools/runtime';
import type { PDFDocumentProxy } from 'pdfjs-dist';
import { useEffect, useState } from 'preact/hooks';
import { type Fields, readPage } from './drawingPlacement.ts';
import {
  floorChoice,
  type Row,
  reviewRow,
  scheduleRevision,
  scheduleRows,
} from './drawingSchedule.ts';
import { currentRevision } from './projectModel.ts';
import { assignChoices } from './ScheduleChoices.tsx';
import { scheduleText } from './scheduleStrings.ts';
import type { SiteLanguage } from './site/siteStrings.ts';

export interface Props {
  drawingId: string;
  project: ConstructionProject;
  pdf: PDFDocumentProxy;
  page: number;
  lang: SiteLanguage;
  openTick?: number;
  onViewBbs?: () => void;
  update: (fn: (p: ConstructionProject) => ConstructionProject) => Promise<void>;
}
function usePlan(
  p: Props,
  fields: Fields,
  rows: Row[],
  message: (v: string) => void,
  change: (patch: Fields) => void,
) {
  const rev = currentRevision(p.project);
  const members = rev?.members ?? [];
  const sheet = { drawingId: p.drawingId, page: p.page };
  const [preview, setPreview] = useState<{
    apply: Awaited<ReturnType<typeof scheduleRevision>>;
    summary: string;
    project: ConstructionProject;
  }>();

  function choice(row: Row) {
    const { existing } = reviewRow(row, members);
    if (existing)
      return { existing, ...floorChoice(row, existing, fields, rev?.scheduleSources ?? [], sheet) };
  }
  const selected = rows.filter((_, i) => fields[`row${i}`]);
  useEffect(() => {
    if (!fields.confirm) return;
    let cancelled = false;
    async function prepare() {
      try {
        const apply = await scheduleRevision(
          p.project,
          selected,
          assignChoices(fields, selected, choice),
          sheet,
        );
        if (!cancelled)
          setPreview({
            apply,
            project: p.project,
            summary: totals(p, p.project, apply(p.project)),
          });
      } catch {
        if (!cancelled) message('failed');
      }
    }
    void prepare();
    return () => {
      cancelled = true;
    };
  }, [fields, p.project]);
  function all() {
    const patch: Fields = {};
    rows.forEach((r, i) => {
      const check = reviewRow(r, members);
      if (
        !check.blocked &&
        (!check.existing || (r.scope === 'this-floor' && !choice(r)?.duplicate))
      )
        patch[`row${i}`] = 'yes';
    });
    change(patch);
  }
  return { choice, selected, preview, setPreview, all, members };
}
export function useSchedule(p: Props) {
  const [rows, setRows] = useState<Row[]>([]);
  const [fields, setFields] = useState<Fields>({});
  const [status, message] = useState('');
  const [busy, wait] = useState(false);
  const [saved, setSaved] = useState('');
  const { choice, selected, preview, setPreview, all, members } = usePlan(
    p,
    fields,
    rows,
    message,
    change,
  );
  function change(patch: Fields) {
    setPreview(undefined);
    message('');
    setFields({ ...fields, confirm: '', ...patch });
  }
  async function run(save: boolean) {
    wait(true);
    try {
      if (save) {
        if (!preview || preview.project !== p.project) throw Error();
        // A project update may render before the save resolves. Retire the preview first
        // so the new revision cannot be reviewed as a second import of the same page.
        change({ confirm: '' });
        await p.update(preview.apply);
        setSaved(preview.summary);
        setFields({});
        setRows([]);
        message('saved');
      } else {
        const found = await scheduleRows(await readPage(p.pdf, p.page));
        setRows(found);
        const d = p.project.drawings.find((s) => s.id === p.drawingId);
        setFields({
          sheetNumber: found[0]?.sheetNumber || d?.sheetNumber || d?.fileName || p.drawingId,
          revision: found[0]?.revision || d?.revision || '',
        });
        message(found.length ? '' : 'empty');
      }
      setPreview(undefined);
    } catch {
      message('failed');
    } finally {
      wait(false);
    }
  }
  return {
    rows,
    choice,
    preview: preview?.project === p.project ? preview : undefined,
    saved,
    fields,
    status,
    busy,
    members,
    selected,
    change,
    all,
    run,
    t: (key: string) => scheduleText(key, p.lang),
  };
}
function totals(p: Props, before: ConstructionProject, after: ConstructionProject) {
  const t = (key: string) => scheduleText(key, p.lang);
  const line = (project: ConstructionProject) => {
    const out = currentRevision(project)?.calculationOutput;
    return `${t('concrete')} ${Number(out?.totalConcreteVolumeM3 ?? 0).toFixed(3)} m³ · ${t('steel')} ${Number(out?.totalRebarWeightKg ?? 0).toFixed(1)} kg`;
  };
  return `${t('before')} ${line(before)} → ${t('after')} ${line(after)}`;
}
export type Form = ReturnType<typeof useSchedule>;
