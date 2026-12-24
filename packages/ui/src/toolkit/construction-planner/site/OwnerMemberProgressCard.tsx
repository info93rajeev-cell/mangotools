import { CardIcon } from '../CardIcon.tsx';
import type { MemberProgressResult } from '../memberProgressAdapter.ts';
import { formatQuantity, screenNumber } from '../quantityFormat.ts';
import { ev4Strings as ev4 } from './engineerStageStrings.ts';
import page from './ownerPage.module.css';
import css from './sitePlanner.module.css';
import type { SiteLanguage } from './siteStrings.ts';

export function OwnerMemberProgressCard({
  memberCount,
  progressResult,
  lang,
}: {
  memberCount: number;
  progressResult: MemberProgressResult;
  lang: SiteLanguage;
}) {
  if (memberCount === 0 && progressResult.uncalculatedMemberIds.length === 0) return null;

  if (!progressResult.available) {
    return (
      <section class={page.card} aria-labelledby="owner-member-progress-title">
        <h3 id="owner-member-progress-title">
          <CardIcon name="chart-column" />
          {ev4.ownerProgressTitle[lang]}
        </h3>
        <p class={page.muted}>{ev4.ownerUncalcNote[lang]}</p>
      </section>
    );
  }

  const o = progressResult.output.overall;
  // The owner reads whole percent and whole kg.
  const concDone = screenNumber(o.concreteDoneM3);
  const concRem = screenNumber(o.concreteRemainingM3);
  const steelDone = screenNumber(o.steelDoneKg, 0);
  const steelRem = screenNumber(o.steelRemainingKg, 0);
  const percent = formatQuantity(o.percent, 0);

  return (
    <section class={page.card} aria-labelledby="owner-member-progress-title">
      <h3 id="owner-member-progress-title">
        <CardIcon name="chart-column" />
        {ev4.ownerProgressTitle[lang]}
      </h3>
      <p>{ev4.ownerProgressLine(o.done, o.count, o.remaining, percent, lang)}</p>
      <div class={css.progressTrack} aria-hidden="true">
        <div
          class={css.progressFill}
          style={{ width: `${Math.min(100, Math.max(0, Number(o.percent) || 0))}%` }}
        />
      </div>
      <p class={page.muted}>
        {ev4.ownerMaterialsLine(concDone, concRem, steelDone, steelRem, lang)}
      </p>
      {progressResult.uncalculatedMemberIds.length > 0 && (
        <p class={page.muted}>{ev4.ownerUncalcNote[lang]}</p>
      )}
    </section>
  );
}
