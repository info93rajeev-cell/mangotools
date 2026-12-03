import { Button } from '../../primitives/Button.tsx';
import { MemberInputs } from './MemberInputs.tsx';
import { draftFromMember } from './memberDraft.ts';
import styles from './memberEditor.module.css';
import { memberStrings as t } from './memberStrings.ts';
import controls from './plannerControls.module.css';
import { currentRevision } from './projectModel.ts';
import { QuantityValue } from './QuantityValue.tsx';
import type { MemberType } from './types.ts';
import type { useConstructionPlanner } from './useConstructionPlanner.ts';
import { useMemberForm } from './useMemberForm.ts';

type Planner = ReturnType<typeof useConstructionPlanner>;
export function MemberEditor({
  planner: p,
  initialType = 'footing',
}: {
  planner: Planner;
  initialType?: MemberType;
}) {
  const { draft, busy, message, errors, warnings, resetDraft, updateDraft, run, setDraft } =
    useMemberForm(p, initialType);
  const revision = currentRevision(p.project);
  return (
    <section class={`${styles.editor} ${controls.form} no-print`} aria-label={t.title}>
      <h2>{t.title}</h2>
      <p>{t.notice}</p>
      <p>{t.unsupported}</p>
      <p>{t.draftNotice}</p>
      {!p.project ? (
        <p>{t.noProject}</p>
      ) : (
        <>
          {draft.id && (
            <h3>
              {t.editing} {draft.label}
            </h3>
          )}
          <form
            noValidate
            onSubmit={(e) => {
              e.preventDefault();
              void run();
            }}
          >
            <MemberInputs
              draft={draft}
              setDraft={updateDraft}
              disabled={busy}
              errors={errors}
              warnings={warnings}
            />
            <label class={styles.confirm}>
              <input
                type="checkbox"
                checked={draft.confirmed}
                disabled={busy}
                onChange={(e) => setDraft({ ...draft, confirmed: e.currentTarget.checked })}
              />
              {t.confirm}
            </label>
            {warnings.length > 0 && (
              <section aria-label={t.warningSummary}>
                <p>{t.warningSummary}</p>
                <ul>
                  {warnings.map((warning) => (
                    <li key={warning.key}>
                      {t[warning.key as keyof typeof t]}: {warning.message}
                    </li>
                  ))}
                </ul>
              </section>
            )}
            <div class={styles.actions}>
              <Button variant="primary" type="submit" disabled={busy || !draft.confirmed}>
                {busy ? t.calculating : t.calculate}
              </Button>
              <Button type="button" disabled={busy} onClick={() => updateDraft(resetDraft())}>
                {t.newMember}
              </Button>
            </div>
          </form>
          <p role="status">{message}</p>
          <h3>{t.savedMembers}</h3>
          {!revision?.members.length && <p>{t.noMembers}</p>}
          <ul>
            {revision?.members.map((member) => (
              <li key={member.id}>
                {member.label} · {t[member.memberType]}
                <Button
                  type="button"
                  disabled={busy}
                  onClick={() => updateDraft(draftFromMember(member))}
                >
                  {t.edit} {member.label}
                </Button>
                <Button type="button" disabled={busy} onClick={() => void run(member.id)}>
                  {t.remove} {member.label}
                </Button>
              </li>
            ))}
          </ul>
          {revision?.calculationOutput && (
            <dl>
              <dt>{t.revision}</dt>
              <dd>{revision.revisionNumber}</dd>
              <dt>{t.volume}</dt>
              <dd>
                <QuantityValue value={revision.calculationOutput.totalConcreteVolumeM3} />
              </dd>
              <dt>{t.steel}</dt>
              <dd>
                <QuantityValue value={revision.calculationOutput.totalRebarWeightKg} />
              </dd>
            </dl>
          )}
          <p>{t.review}</p>
        </>
      )}
    </section>
  );
}
