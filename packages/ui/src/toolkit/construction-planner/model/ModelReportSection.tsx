import {
  BUILD_PART_STEPS,
  type BuildPart,
  type BuildRoom,
  type SiteRole,
} from '@mangotools/runtime';
import { useState } from 'preact/hooks';
import type { SiteLanguage } from '../site/siteStrings.ts';
import {
  buildScopeLabel,
  buildSectionReportText,
  computeTradeProgress,
  formatIsoDate,
  getPartDisplayName,
  getPlannedWork,
  getRecentWork,
} from './modelActions.ts';
import { describePartGuard, type PartGuards } from './modelGuards.ts';
import css from './modelProgress.module.css';
import {
  MODEL_TRADE_LABELS,
  type ModelZone,
  modelStepLabel,
  modelText,
  modelStrings as ms,
} from './modelStrings.ts';

interface ModelReportSectionProps {
  visibleParts: BuildPart[];
  allParts: BuildPart[];
  rooms: BuildRoom[];
  zone: ModelZone;
  roomId: string;
  lang: SiteLanguage;
  role: SiteRole;
  isSample: boolean;
  guards: PartGuards;
}

export function ModelReportSection(props: ModelReportSectionProps) {
  const { visibleParts, allParts, rooms, zone, roomId, lang, role, isSample } = props;
  const [statusMsg, setStatusMsg] = useState('');

  const scope = buildScopeLabel(zone, roomId, rooms, lang, allParts);
  const progress = computeTradeProgress(visibleParts);
  const recent = getRecentWork(visibleParts);
  const tomorrow = getPlannedWork(visibleParts);

  const handleCopy = async () => {
    const text = buildSectionReportText({ parts: visibleParts, rooms, zone, roomId, lang, role });
    try {
      await navigator.clipboard.writeText(text);
      setStatusMsg(modelText(ms.reportCopied, lang));
    } catch {
      setStatusMsg(text);
    }
  };

  return (
    <section class={css.reportSection}>
      <div class={css.headerRow}>
        <h2 class={css.panelTitle}>
          {modelText(ms.reportHeadingPrefix, lang)}
          {scope}
        </h2>
        <button type="button" class={css.pillBtn} onClick={() => void handleCopy()}>
          {modelText(ms.copyReport, lang)}
        </button>
      </div>
      {statusMsg && (
        <p role="status" class={css.soft}>
          {statusMsg}
        </p>
      )}
      <div class={css.reportCols}>
        <div>
          <h3>{modelText(ms.progressCol, lang)}</h3>
          {progress.map((row) => (
            <div key={row.trade} class={css.progressRow}>
              <span>{modelText(MODEL_TRADE_LABELS[row.trade], lang).split(' ')[0]}</span>
              <div class={css.progressTrack}>
                <i class={css.progressFill} style={{ width: `${row.percent}%` }} />
              </div>
              <strong>{row.percent}%</strong>
            </div>
          ))}
        </div>
        <div>
          <h3>{modelText(ms.recentCol, lang)}</h3>
          <ul class={css.reportList}>
            {recent.length === 0 ? (
              <li class={css.soft}>{modelText(ms.nothingRecent, lang)}</li>
            ) : (
              recent.map((item) => (
                <li key={`${item.part.id}-${item.stepKey}-${item.date}`}>
                  <b>{formatIsoDate(item.date, lang)}</b>{' '}
                  {getPartDisplayName(item.part, rooms, lang)} ({item.part.mark}):{' '}
                  {modelStepLabel(item.stepKey, role, lang)}
                </li>
              ))
            )}
          </ul>
        </div>
        <div>
          <h3>{modelText(ms.tomorrowCol, lang)}</h3>
          <ul class={css.reportList}>
            {tomorrow.length === 0 ? (
              <li class={css.soft}>{modelText(ms.nothingTomorrow, lang)}</li>
            ) : (
              tomorrow.map((p) => {
                const guard = describePartGuard(p, allParts, rooms, props.guards, lang);
                const nextStep = BUILD_PART_STEPS[p.kind][p.log.length] ?? '';
                return (
                  <li key={p.id}>
                    {getPartDisplayName(p, rooms, lang)} ({p.mark}):{' '}
                    <b>{modelStepLabel(nextStep, role, lang)}</b>
                    {guard.message ? <div class={css.guardAlert}>{guard.message}</div> : null}
                  </li>
                );
              })
            )}
          </ul>
        </div>
      </div>
      {isSample && <p class={css.soft}>{modelText(ms.sampleNotice, lang)}</p>}
    </section>
  );
}
