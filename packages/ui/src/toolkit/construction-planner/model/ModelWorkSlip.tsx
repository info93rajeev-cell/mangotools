import { useState } from 'preact/hooks';
import type { SiteLanguage } from '../site/siteStrings.ts';
import { usePlannerDialog } from '../usePlannerDialog.ts';
import { formatIsoDate } from './modelActions.ts';
import { modelText } from './modelStrings.ts';
import { SlipFaults, SlipTable, TradeChips } from './SlipLists.tsx';
import css from './workSlip.module.css';
import {
  hasElectricWork,
  type SlipChoice,
  type SlipTrade,
  slipFor,
  type WorkSlipData,
} from './workSlip.ts';
import { shareWorkSlip, type WorkSlipShareStatus } from './workSlipShare.ts';
import { workSlipStrings as ws } from './workSlipStrings.ts';

function shareStatusText(status: WorkSlipShareStatus, lang: SiteLanguage): string {
  if (status === 'shared') return modelText(ws.statusShared, lang);
  if (status === 'downloaded-copied') return modelText(ws.statusDownloadedCopied, lang);
  if (status === 'copied') return modelText(ws.statusCopied, lang);
  return modelText(ws.statusShareFailed, lang);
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
  /** Trade filter of the 3D page. */
  startTrade?: string;
  imageDataUrl: string | null;
  lang: SiteLanguage;
  onClose: () => void;
}

/** Whose slip it is and which step of that trade. Both can be left as they are. */
function SlipPicker(props: {
  slip: WorkSlipData;
  workers: readonly string[];
  choice: SlipChoice;
  lang: SiteLanguage;
  onChoice: (choice: SlipChoice) => void;
}) {
  const { slip, workers, lang, choice, onChoice } = props;
  const all = slipFor(slip, { ...choice, stepKey: '', withNotStarted: true });
  // Two kinds can share a step with different words, so every wording is named once.
  const steps = new Map<string, Set<string>>();
  for (const item of [...all.tomorrow, ...all.running, ...all.notStarted])
    steps.set(item.stepKey, (steps.get(item.stepKey) ?? new Set()).add(item.nextStep));
  const shown = slipFor(slip, choice).notStarted.length > 0;
  return (
    <div class={`${css.metaGrid} ${css.noPrint}`}>
      <label class={css.metaItem}>
        <span class={css.metaLabel}>{modelText(ws.workerPick, lang)}</span>
        <input
          class={css.input}
          list="work-slip-workers"
          value={choice.worker}
          maxLength={160}
          onInput={(e) => onChoice({ ...choice, worker: e.currentTarget.value })}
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
          value={choice.stepKey}
          onChange={(e) => onChoice({ ...choice, stepKey: e.currentTarget.value })}
        >
          <option value="">{modelText(ws.allSteps, lang)}</option>
          {[...steps].map(([key, words]) => (
            <option key={key} value={key}>
              {[...words].join(' / ')}
            </option>
          ))}
        </select>
      </label>
      <label class={css.checkRow}>
        <input
          type="checkbox"
          checked={shown}
          onChange={(e) => onChoice({ ...choice, withNotStarted: e.currentTarget.checked })}
        />
        {modelText(ws.withNotStarted, lang)}
      </label>
    </div>
  );
}

/** Opened from a trade filter, the slip starts on that trade. */
const START: Partial<Record<string, SlipTrade>> = {
  electrical: 'electric',
  plumbing: 'water',
  openings: 'doors',
};

export function ModelWorkSlip(props: ModelWorkSlipProps) {
  const { imageDataUrl, lang, onClose } = props;
  const [choice, setChoice] = useState<SlipChoice>(() => ({
    trade: START[props.startTrade ?? ''] ?? '',
    stepKey: '',
    worker: '',
  }));
  const picked = slipFor(props.slip, choice);
  const named = choice.trade && choice.trade !== 'all' && choice.trade !== 'frame';
  const slip = named
    ? { ...picked, trade: modelText(ws[choice.trade as Exclude<SlipTrade, 'frame'>], lang) }
    : picked;
  const [statusMsg, setStatusMsg] = useState('');
  const [sharing, setSharing] = useState(false);
  const dialogRef = usePlannerDialog(true, onClose);
  const ready = choice.trade !== '';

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
          <SlipActions
            lang={lang}
            ready={ready}
            sharing={sharing}
            onShare={() => void handleShare()}
            onClose={onClose}
          />
        </div>
        <TradeChips
          slip={props.slip}
          value={choice.trade}
          lang={lang}
          onPick={(trade) => setChoice({ ...choice, trade, stepKey: '' })}
        />
        {(statusMsg || !ready) && (
          <p role="status" class={`${css.status} ${css.noPrint}`}>
            {statusMsg || modelText(ws.tradeFirst, lang)}
          </p>
        )}
        <SlipPicker
          slip={props.slip}
          workers={props.workers ?? []}
          choice={choice}
          lang={lang}
          onChoice={setChoice}
        />
        <SlipMetaGrid slip={slip} lang={lang} />
        {hasElectricWork(slip) && <p class={css.blocked}>⚠ {modelText(ws.powerOff, lang)}</p>}
        <SlipPicture imageDataUrl={imageDataUrl} lang={lang} />
        <SlipTable slip={slip} lang={lang} />
        <SlipFaults slip={slip} lang={lang} />
        <p class={css.status}>
          {modelText(ws.doneHeading, lang)}: {slip.done.length}
        </p>
        <p class={css.footerNote}>{modelText(ws.footerNote, lang)}</p>
      </div>
    </div>
  );
}

function SlipPicture({ imageDataUrl, lang }: Pick<ModelWorkSlipProps, 'imageDataUrl' | 'lang'>) {
  if (!imageDataUrl) return <p class={css.status}>{modelText(ws.noWebglNote, lang)}</p>;
  return (
    <div class={css.snapshotWrap}>
      <img src={imageDataUrl} alt={modelText(ws.imageAlt, lang)} class={css.snapshotImg} />
    </div>
  );
}

function SlipActions(props: {
  lang: SiteLanguage;
  ready: boolean;
  sharing: boolean;
  onShare: () => void;
  onClose: () => void;
}) {
  const { lang, ready, sharing } = props;
  return (
    <div class={`${css.actions} ${css.noPrint}`}>
      <button
        type="button"
        class={`${css.btn} ${css.btnPrimary}`}
        disabled={sharing || !ready}
        onClick={props.onShare}
      >
        {modelText(ws.shareBtn, lang)}
      </button>
      <button type="button" class={css.btn} disabled={!ready} onClick={() => window.print()}>
        {modelText(ws.printBtn, lang)}
      </button>
      <button type="button" class={css.btn} onClick={props.onClose}>
        {modelText(ws.closeBtn, lang)}
      </button>
    </div>
  );
}
