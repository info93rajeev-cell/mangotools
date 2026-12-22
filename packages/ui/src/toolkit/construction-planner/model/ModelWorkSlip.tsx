import { useState } from 'preact/hooks';
import type { SiteLanguage } from '../site/siteStrings.ts';
import { usePlannerDialog } from '../usePlannerDialog.ts';
import { formatIsoDate } from './modelActions.ts';
import { modelText } from './modelStrings.ts';
import { partFaultStrings as fs } from './partFaultStrings.ts';
import css from './workSlip.module.css';
import {
  shareWorkSlip,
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
  slip: WorkSlipData;
  imageDataUrl: string | null;
  lang: SiteLanguage;
  onClose: () => void;
}

export function ModelWorkSlip({ slip, imageDataUrl, lang, onClose }: ModelWorkSlipProps) {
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
            heading={modelText(ws.doneHeading, lang)}
            items={slip.done}
            lang={lang}
          />
          <SlipListSection
            heading={modelText(ws.runningHeading, lang)}
            items={slip.running}
            lang={lang}
          />
          <SlipListSection
            heading={modelText(ws.tomorrowHeading, lang)}
            items={slip.tomorrow}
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
        <p class={css.footerNote}>{modelText(ws.footerNote, lang)}</p>
      </div>
    </div>
  );
}
