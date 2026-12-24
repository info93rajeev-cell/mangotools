import type { MaterialMovement, SiteExpense, SiteStage } from '@mangotools/runtime';
import { Fragment } from 'preact';
import { Button } from '../../../primitives/Button.tsx';
import { Field } from '../../../primitives/Field.tsx';
import type { WorkspaceTab } from '../types.ts';
import { isPour } from './pourChecks.ts';
import { formatInr, formatSiteDate } from './siteFormat.ts';
import css from './sitePlanner.module.css';
import { siteStageStrings as st } from './siteStageStrings.ts';
import { type SiteLanguage, siteStrings as s } from './siteStrings.ts';
import { isTicked } from './stageChecks.ts';
import type { SiteStageRecord } from './stageDependencies.ts';
import type { StageCheckMeta } from './stageStrings.ts';
import { tradeStageStrings as tt } from './tradeStageStrings.ts';

const PROGRESS_PRESETS = [0, 25, 50, 75, 100] as const;

export function StageProgressBlock({
  stage,
  lang,
  busy,
  onPatchStage,
  onFinish,
}: {
  stage: SiteStageRecord;
  lang: SiteLanguage;
  busy: boolean;
  onPatchStage: (updater: (prev: SiteStageRecord) => SiteStageRecord) => void;
  onFinish: () => void;
}) {
  // The dates of a finished pour change only through the signed correction.
  const locked = isPour(stage) && Boolean(stage.actualFinish);
  return (
    <div class={css.stageSectionBlock}>
      <span class={css.stageMetaLabel}>{st.progressLabel[lang]}</span>
      <div class={css.progressButtons}>
        {PROGRESS_PRESETS.map((pct) => (
          <button
            key={pct}
            type="button"
            class={css.unitBtn}
            aria-pressed={stage.progressPercent === pct}
            disabled={busy || stage.status === 'done'}
            // 100% means finished, so it goes through the same checks as the finish button.
            onClick={() =>
              pct === 100 ? onFinish() : onPatchStage((prev) => ({ ...prev, progressPercent: pct }))
            }
          >
            {pct}%
          </button>
        ))}
      </div>
      <div class={css.stageInputsGrid}>
        <Field id={`start-${stage.id}`} label={st.actualStartLabel[lang]}>
          <input
            id={`start-${stage.id}`}
            type="date"
            class={css.dateInput}
            value={stage.actualStart ?? ''}
            disabled={locked}
            onInput={(e) => {
              const v = e.currentTarget.value;
              if (v) onPatchStage((prev) => ({ ...prev, actualStart: v }));
            }}
          />
        </Field>
        {/* Finishing goes through the checks; a finished stage's date can only be corrected. */}
        {stage.status === 'done' && !locked && (
          <Field id={`finish-${stage.id}`} label={st.actualFinishLabel[lang]}>
            <input
              id={`finish-${stage.id}`}
              type="date"
              class={css.dateInput}
              value={stage.actualFinish ?? ''}
              onInput={(e) => {
                const v = e.currentTarget.value;
                if (v) onPatchStage((prev) => ({ ...prev, actualFinish: v }));
              }}
            />
          </Field>
        )}
      </div>
    </div>
  );
}

export function StageChecksBlock({
  stage,
  checks,
  lang,
  disabled,
  notes = {},
  onToggleCheck,
}: {
  stage: SiteStage;
  checks: readonly StageCheckMeta[];
  lang: SiteLanguage;
  disabled: boolean;
  /** A fact from the records, shown under the check it belongs to. */
  notes?: Readonly<Record<string, string>>;
  onToggleCheck: (checkId: string) => void;
}) {
  if (checks.length === 0) return null;
  return (
    <div class={css.stageSectionBlock}>
      <h4 class={css.stageSubheading}>{st.checksHeading[lang]}</h4>
      <div class={css.checkList} data-stage-checks="">
        {checks.map((check, i) => (
          <Fragment key={check.id}>
            {check.group && check.group !== checks[i - 1]?.group && (
              <strong class={css.stageMetaLabel}>{tt[check.group][lang]}</strong>
            )}
            <label class={css.checkRow}>
              <input
                type="checkbox"
                checked={isTicked(stage.checksDone, check.id)}
                disabled={disabled}
                onChange={() => onToggleCheck(check.id)}
              />
              <span>
                {check[lang]}
                {notes[check.id] && <small class={css.checkNote}>{notes[check.id]}</small>}
              </span>
            </label>
          </Fragment>
        ))}
      </div>
    </div>
  );
}

export function StageLinkedRecords({
  stageId,
  materials,
  expenses,
  lang,
  onOpenTab,
}: {
  stageId: string;
  materials: MaterialMovement[];
  expenses: SiteExpense[];
  lang: SiteLanguage;
  onOpenTab: (tab: WorkspaceTab) => void;
}) {
  const stageMaterials = materials.filter((item) => item.stageId === stageId);
  const stageExpenses = expenses.filter((item) => item.stageId === stageId);
  return (
    <div class={css.stageSectionBlock}>
      <div class={css.stageLinkedHeader}>
        <h4 class={css.stageSubheading}>{st.linkedRecordsTitle[lang]}</h4>
        <div class={css.modeCluster}>
          <Button variant="ghost" onClick={() => onOpenTab('materials')}>
            {s.openMaterialsLink[lang]}
          </Button>
          <Button variant="ghost" onClick={() => onOpenTab('money')}>
            {st.openMoneyLink[lang]}
          </Button>
        </div>
      </div>
      <p class={css.stageMetaLabel}>{st.linkedMaterialsSub[lang]}</p>
      {stageMaterials.length === 0 ? (
        <p class={css.leadText}>{st.noLinkedMaterials[lang]}</p>
      ) : (
        <ul class={css.linkedList}>
          {stageMaterials.map((item) => (
            <li key={item.id}>
              {formatSiteDate(item.date, lang)} · {item.material}: {item.quantity} {item.unit}
              {item.amount ? ` (${formatInr(item.amount)})` : ''}
            </li>
          ))}
        </ul>
      )}
      <p class={css.stageMetaLabel}>{st.linkedExpensesSub[lang]}</p>
      {stageExpenses.length === 0 ? (
        <p class={css.leadText}>{st.noLinkedExpenses[lang]}</p>
      ) : (
        <ul class={css.linkedList}>
          {stageExpenses.map((exp) => (
            <li key={exp.id}>
              {formatSiteDate(exp.date, lang)} · {exp.description || exp.category}:{' '}
              {formatInr(exp.amount)}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
