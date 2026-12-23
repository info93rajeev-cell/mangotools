import type { SiteManagement } from '@mangotools/runtime';
import { useState } from 'preact/hooks';
import { Button } from '../../../primitives/Button.tsx';
import { Field } from '../../../primitives/Field.tsx';
import { TextInput } from '../../../primitives/inputs.tsx';
import { usePlannerDialog } from '../usePlannerDialog.ts';
import { type PictureSheet, type ShareResult, sharePicture, sheetText } from './pictureShare.ts';
import { localTodayIso } from './siteFormat.ts';
import { stageSlip, stageTrade } from './siteSlip.ts';
import { siteSlipStrings as sl } from './siteSlipStrings.ts';
import type { SiteLanguage } from './siteStrings.ts';
import type { SiteStageRecord } from './stageDependencies.ts';
import type { FlowSite } from './stageOrder.ts';
import { TradeChips } from './TradeChips.tsx';
import css from './weeklyReport.module.css';
import { weeklyReportStrings as wr } from './weeklyReportStrings.ts';

export function shareText(result: ShareResult, lang: SiteLanguage): string {
  if (result === 'cancelled') return '';
  const text = { shared: sl.sent, downloaded: sl.downloaded, failed: sl.failed }[result];
  return text[lang];
}

function SlipPreview({ sheet }: { sheet: PictureSheet }) {
  return (
    <div class={css.grid} data-slip-preview="">
      {sheet.rows.map(([title, value]) => (
        <div key={title} class={css.card}>
          <p class={css.cardTitle}>{title}</p>
          <p class={css.cardValue} style={{ whiteSpace: 'pre-line' }}>
            {value}
          </p>
        </div>
      ))}
    </div>
  );
}

/** The work of one stage for one worker. It needs no drawing and no 3D model. */
export function StageSlipModal(props: {
  projectName: string;
  site: SiteManagement;
  stage: SiteStageRecord;
  flow: FlowSite;
  dates: { start: string; finish: string } | null;
  lang: SiteLanguage;
  onClose: () => void;
}) {
  const { site, stage, lang, onClose } = props;
  const [trade, setTrade] = useState<string>(stageTrade(stage.templateId));
  const [worker, setWorker] = useState('');
  const [status, setStatus] = useState('');
  const dialog = usePlannerDialog(true, onClose);
  const today = localTodayIso();
  const sheet = stageSlip({ ...props, trade, worker, today });
  const share = async () =>
    setStatus(shareText(await sharePicture(sheet, `work-slip-${today}.jpg`), lang));
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(sheetText(sheet));
      setStatus(sl.copied[lang]);
    } catch {
      setStatus(sl.failed[lang]);
    }
  };
  return (
    <div
      ref={dialog}
      class={css.backdrop}
      role="dialog"
      data-print-alone=""
      aria-modal="true"
      aria-labelledby="stage-slip-heading"
    >
      <div class={css.dialog}>
        <div>
          <h2 id="stage-slip-heading" class={css.title}>
            {sheet.title}
          </h2>
          <p class={css.note}>{sheet.sub}</p>
        </div>
        <div class={css.noPrint}>
          <TradeChips value={trade} lang={lang} onPick={setTrade} />
        </div>
        <div class={css.noPrint}>
          <Field id="cp-slip-worker" label={sl.worker[lang]}>
            <TextInput
              id="cp-slip-worker"
              list="cp-slip-workers"
              value={worker}
              maxLength={160}
              onValue={setWorker}
            />
          </Field>
          <datalist id="cp-slip-workers">
            {site.workers
              .filter((item) => item.active)
              .map((item) => (
                <option key={item.id} value={item.name} />
              ))}
          </datalist>
        </div>
        <SlipPreview sheet={sheet} />
        <p class={`${css.note} ${css.noPrint}`}>{sl.noMoney[lang]}</p>
        {status && (
          <p class={css.note} role="status">
            {status}
          </p>
        )}
        <div class={`${css.actions} ${css.noPrint}`}>
          <Button variant="primary" icon="share-2" onClick={() => void share()}>
            {sl.shareBtn[lang]}
          </Button>
          <Button onClick={() => void copy()}>{sl.copyBtn[lang]}</Button>
          <Button onClick={() => window.print()}>{wr.printBtn[lang]}</Button>
          <Button variant="ghost" onClick={onClose}>
            {wr.closeBtn[lang]}
          </Button>
        </div>
      </div>
    </div>
  );
}
