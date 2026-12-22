import type { ConstructionProject } from '@mangotools/runtime';
import { useState } from 'preact/hooks';
import { usePlannerDialog } from '../usePlannerDialog.ts';
import type { SiteLedgerOutput, SiteScheduleOutput } from './siteEngineSchemas.ts';
import { formatSiteDate, localTodayIso } from './siteFormat.ts';
import type { SiteLanguage } from './siteStrings.ts';
import css from './weeklyReport.module.css';
import {
  buildWeeklyReportData,
  buildWeeklyReportText,
  collectReportPhotos,
  type ReportPhotoChoice,
  shareWeeklyReport,
  type WeeklyReportData,
  weekStartMonday,
} from './weeklyReport.ts';
import { weeklyReportStrings as wr } from './weeklyReportStrings.ts';

function ReportCards({ report, lang }: { report: WeeklyReportData; lang: SiteLanguage }) {
  const cells: [string, string][] = [
    [wr.workDone[lang], report.workDone.length ? report.workDone.join(', ') : wr.emptyDone[lang]],
    [
      wr.workRunning[lang],
      report.workRunning.length ? report.workRunning.join(', ') : wr.emptyRunning[lang],
    ],
    [
      wr.lateWork[lang],
      report.lateItems.length
        ? report.lateItems
            .map((i) => `${i.label} (${i.daysLate} ${wr.daysLateSuffix[lang]})`)
            .join(', ')
        : wr.emptyLate[lang],
    ],
    [wr.workerDays[lang], report.workerDaysText],
    [
      wr.materialsReceived[lang],
      report.materials.length ? report.materials.join(', ') : wr.notRecorded[lang],
    ],
    [wr.openFaults[lang], report.openFaults.length ? report.openFaults.join(', ') : wr.none[lang]],
    [
      wr.nextWeekPlan[lang],
      report.nextWeekPlan.length ? report.nextWeekPlan.join(', ') : wr.emptyPlan[lang],
    ],
  ];
  if (report.includeMoney) {
    cells.push([wr.moneyPaid[lang], report.moneyPaidText ?? wr.notRecorded[lang]]);
    cells.push([wr.moneyDue[lang], report.moneyDueText ?? wr.notRecorded[lang]]);
  }
  return (
    <div class={css.grid}>
      {cells.map(([title, value]) => (
        <div key={title} class={css.card}>
          <p class={css.cardTitle}>{title}</p>
          <p class={css.cardValue}>{value}</p>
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
  const report = buildWeeklyReportData({
    project,
    weekStart,
    includeMoney,
    schedule,
    ledger,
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
    const out = await shareWeeklyReport(report, lang);
    const map = {
      shared: wr.statusShared,
      'downloaded-copied': wr.statusDownloadedCopied,
      copied: wr.statusCopied,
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
  const photoChoices = collectReportPhotos(project);
  return (
    <div
      ref={dialogRef}
      class={css.backdrop}
      role="dialog"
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
