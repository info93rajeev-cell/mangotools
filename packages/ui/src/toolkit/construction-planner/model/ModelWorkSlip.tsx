import { useState } from 'preact/hooks';
import type { SiteLanguage } from '../site/siteStrings.ts';
import { usePlannerDialog } from '../usePlannerDialog.ts';
import { formatIsoDate } from './modelActions.ts';
import { modelText } from './modelStrings.ts';
import { partFaultStrings as fs } from './partFaultStrings.ts';
import css from './workSlip.module.css';
import {
  shareWorkSlip,
  slipFor,
  type WorkSlipData,
  type WorkSlipItem,
  type WorkSlipShareStatus,
} from './workSlip.ts';
import { workSlipStrings as ws } from './workSlipStrings.ts';

function shareStatusText(status: WorkSlipShareStatus, lang: SiteLanguage): string {
  if (status === 'shared') return modelText(ws.statusShared, lang);
  if (status === 'downloaded-copied') return modelText(ws.statusDownloadedCopied, lang);
  if (status === 'copied') return modelText(ws.statusCopied, lang);
  return modelText(ws.statusShareFailed, lang);
}

function SlipListSection({
  heading,
  items,
  lang,
}: {
  heading: string;
  items: readonly WorkSlipItem[];
  lang: SiteLanguage;
}) {
  return (
    <section>
      <h3 class={css.sectionHeading}>
        {heading} ({items.length})
      </h3>
      {items.length === 0 ? (
        <p class={css.status}>{modelText(ws.emptyList, lang)}</p>
      ) : (
        <ul class={css.list}>
          {items.map((item) => (
            <li key={item.id} class={css.item}>
              {item.planned && <strong class={css.planned}>{item.planned}</strong>}
              <div class={css.itemTitle}>
                {item.name} ({item.mark})
              </div>
              <p class={css.itemMeta}>
                {modelText(ws.nextStepLabel, lang)}: {item.nextStep}
              </p>
              {item.blockedBy && (
                <p class={css.blocked}>
                  {modelText(ws.mustFinishFirstLabel, lang)}: {item.blockedBy}
                </p>
              )}
              <div class={css.noteLine}>{modelText(ws.noteLineLabel, lang)}:</div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function SlipMetaGrid({ slip, lang }: { slip: WorkSlipData; lang: SiteLanguage }) {
  const cells: [string, string][] = [
    [modelText(ws.projectLabel, lang), slip.projectName],
    [modelText(ws.floorLabel, lang), slip.floor],
    [modelText(ws.roomLabel, lang), slip.room],
    [modelText(ws.tradeLabel, lang), slip.trade],
    [modelText(ws.dateLabel, lang), formatIsoDate(slip.date)],
    ...(slip.worker ? [[modelText(ws.workerLabel, lang), slip.worker] as [string, string]] : []),
  ];
  return (
    <div class={css.metaGrid}>
      {cells.map(([label, value]) => (
        <div key={label} class={css.metaItem}>
          <span class={css.metaLabel}>{label}</span>
          <strong>{value}</strong>
        </div>
      ))}
    </div>
  );
}

export interface ModelWorkSlipProps {
  workers?: readonly string[];
  slip: WorkSlipData;
  imageDataUrl: string | null;
  lang: SiteLanguage;
  onClose: () => void;
}

/** Whose slip it is and which work. A mason does not need the painter's list. */
function SlipPicker(props: {
  slip: WorkSlipData;
  workers: readonly string[];
  stepKey: string;
  worker: string;
  lang: SiteLanguage;
  onStep: (v: string) => void;
  onWorker: (v: string) => void;
}) {
  const { slip, workers, lang } = props;
  const steps = new Map(
    [...slip.tomorrow, ...slip.running].map((item) => [item.stepKey, item.nextStep]),
  );
  return (
    <div class={`${css.metaGrid} ${css.noPrint}`}>
      <label class={css.metaItem}>
        <span class={css.metaLabel}>{modelText(ws.workerPick, lang)}</span>
        <input
          class={css.input}
          list="work-slip-workers"
          value={props.worker}
          maxLength={160}
          onInput={(e) => props.onWorker(e.currentTarget.value)}
        />
        <datalist id="work-slip-workers">
          {workers.map((name) => (
            <option key={name} value={name} />
          ))}
        </datalist>
      </label>
      <label class={css.metaItem}>
        <span class={css.metaLabel}>{modelText(ws.stepPick, lang)}</span>
        <select
          class={css.input}
          value={props.stepKey}
          onChange={(e) => props.onStep(e.currentTarget.value)}
        >
          <option value="">{modelText(ws.allSteps, lang)}</option>
          {[...steps].map(([key, text]) => (
            <option key={key} value={key}>
              {text}
            </option>
          ))}
        </select>
      </label>
    </div>
  );
}

export function ModelWorkSlip(props: ModelWorkSlipProps) {
  const { imageDataUrl, lang, onClose } = props;
  const [stepKey, setStepKey] = useState('');
  const [worker, setWorker] = useState('');
  const slip = slipFor(props.slip, stepKey, worker);
  const [statusMsg, setStatusMsg] = useState('');
  const [sharing, setSharing] = useState(false);
  const dialogRef = usePlannerDialog(true, onClose);

  const handleShare = async () => {
    setSharing(true);
    try {
      const outcome = await shareWorkSlip(slip, imageDataUrl, lang);
      setStatusMsg(shareStatusText(outcome, lang));
    } finally {
      setSharing(false);
    }
  };

  return (
    <div
      ref={dialogRef}
      class={css.backdrop}
      role="dialog"
      data-print-alone=""
      aria-modal="true"
      aria-labelledby="work-slip-heading"
    >
      <div class={css.dialog}>
        <div class={css.headerRow}>
          <h2 id="work-slip-heading" class={css.title}>
            {modelText(ws.title, lang)}
          </h2>
          <div class={`${css.actions} ${css.noPrint}`}>
            <button
              type="button"
              class={`${css.btn} ${css.btnPrimary}`}
              disabled={sharing}
              onClick={() => void handleShare()}
            >
              {modelText(ws.shareBtn, lang)}
            </button>
            <button type="button" class={css.btn} onClick={() => window.print()}>
              {modelText(ws.printBtn, lang)}
            </button>
            <button type="button" class={css.btn} onClick={onClose}>
              {modelText(ws.closeBtn, lang)}
            </button>
          </div>
        </div>
        {statusMsg && (
          <p role="status" class={css.status}>
            {statusMsg}
          </p>
        )}
        <SlipPicker
          slip={props.slip}
          workers={props.workers ?? []}
          stepKey={stepKey}
          worker={worker}
          lang={lang}
          onStep={setStepKey}
          onWorker={setWorker}
        />
        <SlipMetaGrid slip={slip} lang={lang} />
        {imageDataUrl ? (
          <div class={css.snapshotWrap}>
            <img src={imageDataUrl} alt={modelText(ws.imageAlt, lang)} class={css.snapshotImg} />
          </div>
        ) : (
          <p class={css.status}>{modelText(ws.noWebglNote, lang)}</p>
        )}
        <div class={css.listsGrid}>
          <SlipListSection
            heading={modelText(ws.tomorrowHeading, lang)}
            items={slip.tomorrow}
            lang={lang}
          />
          <SlipListSection
            heading={modelText(ws.runningHeading, lang)}
            items={slip.running}
            lang={lang}
          />
          {slip.openFaults.length > 0 && (
            <section>
              <h3 class={css.sectionHeading}>
                ⚠ {fs.workSlipHeading[lang]} ({slip.openFaults.length})
              </h3>
              <ul class={css.list}>
                {slip.openFaults.map((f) => (
                  <li key={f.id} class={css.item}>
                    <div class={css.itemTitle}>
                      {f.mark ? `${f.mark}: ` : ''}
                      {f.description}
                    </div>
                    <p class={css.blocked}>
                      {f.status}
                      {f.dueDate ? ` · ${fs.duePrefix[lang]}${formatIsoDate(f.dueDate)}` : ''}
                    </p>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
        <p class={css.status}>
          {modelText(ws.doneHeading, lang)}: {slip.done.length}
        </p>
        <p class={css.footerNote}>{modelText(ws.footerNote, lang)}</p>
      </div>
    </div>
  );
}
