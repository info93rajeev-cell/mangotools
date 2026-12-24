import type { ConstructionProject } from '@mangotools/runtime';
import { useEffect, useState } from 'preact/hooks';
import { usePlannerDialog } from '../usePlannerDialog.ts';
import { sharePicture } from './pictureShare.ts';
import { runSiteLedger } from './siteEngineAdapter.ts';
import type { SiteLedgerOutput, SiteScheduleOutput } from './siteEngineSchemas.ts';
import { addCalendarDays, formatSiteDate, localTodayIso } from './siteFormat.ts';
import type { SiteLanguage } from './siteStrings.ts';
import { stageFlowStrings as fl } from './stageFlowStrings.ts';
import css from './weeklyReport.module.css';
import {
  buildWeeklyReportData,
  buildWeeklyReportText,
  collectReportPhotos,
  type ReportPhotoChoice,
  type WeeklyReportData,
  weeklyReportRows,
  weeklyReportSheet,
  weekStartMonday,
} from './weeklyReport.ts';
import { weeklyReportStrings as wr } from './weeklyReportStrings.ts';

function ReportCards({ report, lang }: { report: WeeklyReportData; lang: SiteLanguage }) {
  const cells = weeklyReportRows(report, lang);
  return (
    <div class={css.grid}>
      {cells.map(([title, value]) => (
        <div key={title} class={css.card}>
          <p class={css.cardTitle}>{title}</p>
          <p
            class={css.cardValue}
            style={{
              whiteSpace: 'pre-line',
              ...(title === fl.cubeLowShort[lang] ? { color: 'var(--color-danger)' } : {}),
            }}
          >
            {value}
          </p>
        </div>
      ))}
    </div>
  );
}

function ReportPhotoPicker({
  choices,
  selected,
  lang,
  onToggle,
}: {
  choices: ReportPhotoChoice[];
  selected: string[];
  lang: SiteLanguage;
  onToggle: (id: string) => void;
}) {
  return (
    <section>
      <h3 class={css.cardTitle}>{wr.photosHeading[lang]}</h3>
      {choices.length === 0 ? (
        <p class={css.note}>{wr.noPhotos[lang]}</p>
      ) : (
        <div class={css.photoGrid}>
          {choices.map((photo) => {
            const active = selected.includes(photo.id);
            return (
              <button
                key={photo.id}
                type="button"
                class={css.photoPick}
                aria-pressed={active}
                onClick={() => onToggle(photo.id)}
              >
                <img src={`data:image/jpeg;base64,${photo.base64}`} alt={photo.label} />
                <span>{photo.label}</span>
              </button>
            );
          })}
        </div>
      )}
    </section>
  );
}

function ReportControls(props: {
  weekStart: string;
  audience: 'owner' | 'crew';
  includeMoney: boolean;
  lang: SiteLanguage;
  onWeek: (v: string) => void;
  onAudience: (v: 'owner' | 'crew') => void;
  onMoney: (v: boolean) => void;
}) {
  const { weekStart, audience, includeMoney, lang, onWeek, onAudience, onMoney } = props;
  return (
    <div class={`${css.controls} ${css.noPrint}`}>
      <label class={css.field}>
        {wr.weekLabel[lang]}
        <input
          type="date"
          class={css.input}
          value={weekStart}
          onInput={(e) => onWeek(weekStartMonday(e.currentTarget.value))}
        />
      </label>
      <label class={css.field}>
        {wr.audienceLabel[lang]}
        <select
          class={css.input}
          value={audience}
          onChange={(e) => onAudience(e.currentTarget.value as 'owner' | 'crew')}
        >
          <option value="owner">{wr.audienceOwner[lang]}</option>
          <option value="crew">{wr.audienceCrew[lang]}</option>
        </select>
      </label>
      <label class={css.checkRow}>
        <input
          type="checkbox"
          checked={includeMoney}
          onChange={(e) => onMoney(e.currentTarget.checked)}
        />
        <span>{wr.includeMoneyLabel[lang]}</span>
      </label>
    </div>
  );
}

function ReportHeader(props: {
  projectName: string;
  weekStart: string;
  weekEnd: string;
  lang: SiteLanguage;
  onShare: () => void;
  onCopy: () => void;
  onClose: () => void;
}) {
  const { projectName, weekStart, weekEnd, lang, onShare, onCopy, onClose } = props;
  return (
    <div class={css.header}>
      <div>
        <h2 id="weekly-report-heading" class={css.title}>
          {wr.title[lang]} · {projectName}
        </h2>
        <p class={css.note}>
          {formatSiteDate(weekStart, lang)} – {formatSiteDate(weekEnd, lang)}
        </p>
      </div>
      <div class={`${css.actions} ${css.noPrint}`}>
        <button type="button" class={`${css.btn} ${css.btnPrimary}`} onClick={onShare}>
          {wr.shareBtn[lang]}
        </button>
        <button type="button" class={css.btn} onClick={onCopy}>
          {wr.copyTextBtn[lang]}
        </button>
        <button type="button" class={css.btn} onClick={() => window.print()}>
          {wr.printBtn[lang]}
        </button>
        <button type="button" class={css.btn} onClick={onClose}>
          {wr.closeBtn[lang]}
        </button>
      </div>
    </div>
  );
}

/** What was paid in the chosen week. Null while it is worked out, so an old week never shows. */
function useWeekLedger(project: ConstructionProject, weekStart: string) {
  const [found, setFound] = useState<{ week: string; ledger: SiteLedgerOutput } | null>(null);
  const site = project.site;
  useEffect(() => {
    if (!site) return;
    let active = true;
    void runSiteLedger(site, { from: weekStart, to: addCalendarDays(weekStart, 6) }).then((res) => {
      if (active && res.ok) setFound({ week: weekStart, ledger: res.output });
    });
    return () => {
      active = false;
    };
  }, [site, weekStart]);
  return found?.week === weekStart ? found.ledger : null;
}

function useWeeklyReportModalState(
  project: ConstructionProject,
  schedule: SiteScheduleOutput | null,
  ledger: SiteLedgerOutput | null,
  lang: SiteLanguage,
) {
  const [weekStart, setWeekStart] = useState(() => weekStartMonday(localTodayIso()));
  const [audience, setAudience] = useState<'owner' | 'crew'>('owner');
  const [includeMoney, setIncludeMoney] = useState(true);
  const [selectedPhotos, setSelectedPhotos] = useState<string[]>([]);
  const [status, setStatus] = useState('');
  const weekLedger = useWeekLedger(project, weekStart);
  const report = buildWeeklyReportData({
    project,
    weekStart,
    includeMoney,
    schedule,
    ledger,
    weekLedger,
    lang,
  });
  const togglePhoto = (id: string) =>
    setSelectedPhotos((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : prev.length < 4 ? [...prev, id] : prev,
    );
  const handleAudience = (next: 'owner' | 'crew') => {
    setAudience(next);
    setIncludeMoney(next === 'owner');
  };
  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(buildWeeklyReportText(report, lang));
      setStatus(wr.statusCopied[lang]);
    } catch {
      setStatus(wr.statusFailed[lang]);
    }
  };
  const handleShare = async () => {
    const photos = collectReportPhotos(project, lang)
      .filter((photo) => selectedPhotos.includes(photo.id))
      .map((photo) => photo.base64);
    const out = await sharePicture(
      weeklyReportSheet(report, photos, lang),
      `weekly-report-${report.weekStart}.jpg`,
    );
    if (out === 'cancelled') return;
    const map = {
      shared: wr.statusShared,
      downloaded: wr.statusDownloaded,
      failed: wr.statusFailed,
    } as const;
    setStatus(map[out][lang]);
  };
  return {
    weekStart,
    setWeekStart,
    audience,
    includeMoney,
    setIncludeMoney,
    selectedPhotos,
    togglePhoto,
    status,
    report,
    handleAudience,
    handleCopy,
    handleShare,
  };
}

export function WeeklyReportModal({
  project,
  schedule,
  ledger,
  lang,
  onClose,
}: {
  project: ConstructionProject;
  schedule: SiteScheduleOutput | null;
  ledger: SiteLedgerOutput | null;
  lang: SiteLanguage;
  onClose: () => void;
}) {
  const s = useWeeklyReportModalState(project, schedule, ledger, lang);
  const dialogRef = usePlannerDialog(true, onClose);
  const photoChoices = collectReportPhotos(project, lang);
  return (
    <div
      ref={dialogRef}
      class={css.backdrop}
      role="dialog"
      data-print-alone=""
      aria-modal="true"
      aria-labelledby="weekly-report-heading"
    >
      <div class={css.dialog}>
        <ReportHeader
          projectName={project.name}
          weekStart={s.report.weekStart}
          weekEnd={s.report.weekEnd}
          lang={lang}
          onShare={() => void s.handleShare()}
          onCopy={() => void s.handleCopy()}
          onClose={onClose}
        />
        {s.status && (
          <p class={css.note} role="status">
            {s.status}
          </p>
        )}
        <ReportControls
          weekStart={s.weekStart}
          audience={s.audience}
          includeMoney={s.includeMoney}
          lang={lang}
          onWeek={s.setWeekStart}
          onAudience={s.handleAudience}
          onMoney={s.setIncludeMoney}
        />
        <ReportCards report={s.report} lang={lang} />
        <ReportPhotoPicker
          choices={photoChoices}
          selected={s.selectedPhotos}
          lang={lang}
          onToggle={s.togglePhoto}
        />
        <p class={css.note}>{wr.localNote[lang]}</p>
      </div>
    </div>
  );
}
