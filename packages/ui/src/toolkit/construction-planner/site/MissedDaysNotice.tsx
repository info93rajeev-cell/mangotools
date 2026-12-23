import type { SiteManagement } from '@mangotools/runtime';
import { Button } from '../../../primitives/Button.tsx';
import { markNoWork, missedDays } from './missedDays.ts';
import page from './ownerPage.module.css';
import { formatSiteDate } from './siteFormat.ts';
import type { SiteLanguage } from './siteStrings.ts';
import css from './stageFlow.module.css';
import { stageFlowStrings as fl } from './stageFlowStrings.ts';

/** A forgotten day makes the weekly wages too low, so each one is named. */
export function MissedDaysNotice({
  site,
  today,
  lang,
  busy,
  onMarkDay,
  onUpdateSite,
}: {
  site: SiteManagement;
  today: string;
  lang: SiteLanguage;
  busy: boolean;
  onMarkDay: (day: string) => void;
  onUpdateSite: (updater: (site: SiteManagement) => SiteManagement) => Promise<void>;
}) {
  const days = missedDays(site, today);
  if (!days.length) return null;
  return (
    <div class={page.stack} data-missed-days="">
      <strong class={css.floorHead}>{fl.missedTitle[lang]}</strong>
      <ul class={css.firstList}>
        {days.map((day) => {
          const date = formatSiteDate(day, lang);
          return (
            <li key={day}>
              <span>{date}</span>
              <span class={page.actions}>
                <Button
                  size="sm"
                  aria-label={`${date}: ${fl.markNow[lang]}`}
                  onClick={() => onMarkDay(day)}
                >
                  {fl.markNow[lang]}
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  disabled={busy}
                  aria-label={`${date}: ${fl.noWork[lang]}`}
                  onClick={() => void onUpdateSite((prev) => markNoWork(prev, day))}
                >
                  {fl.noWork[lang]}
                </Button>
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
