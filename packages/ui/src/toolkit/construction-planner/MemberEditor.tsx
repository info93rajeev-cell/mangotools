import { useEffect, useState } from 'preact/hooks';
import { MemberInputs } from './MemberInputs.tsx';
import { saveMemberRevision } from './memberCalculation.ts';
import { draftFromMember, emptyMember, memberFromDraft } from './memberDraft.ts';
import styles from './memberEditor.module.css';
import { memberStrings as t } from './memberStrings.ts';
import { currentRevision } from './projectModel.ts';
import { QuantityValue } from './QuantityValue.tsx';
import type { MemberType } from './types.ts';
import type { useConstructionPlanner } from './useConstructionPlanner.ts';

type Planner = ReturnType<typeof useConstructionPlanner>;
export function MemberEditor({
  planner: p,
  initialType = 'footing',
}: {
  planner: Planner;
  initialType?: MemberType;
}) {
  const [draft, setDraft] = useState(emptyMember(initialType));
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const revision = currentRevision(p.project);
  useEffect(() => {
    setDraft(emptyMember(initialType));
    setMessage('');
  }, [p.project?.id, initialType]);
  const run = async (removeId?: string) => {
    setBusy(true);
    setMessage('');
    try {
      const existing = currentRevision(p.session.project)?.members ?? [];
      const member = removeId ? null : memberFromDraft(draft, crypto.randomUUID());
      const members = existing.filter((item) => item.id !== (removeId ?? member?.id));
      await saveMemberRevision(p.session, member ? [...members, member] : members);
      setDraft(emptyMember());
      setMessage(t.saved);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : t.failure);
    } finally {
      setBusy(false);
    }
  };
  return (
    <section class={`${styles.editor} no-print`} aria-label={t.title}>
      <h2>{t.title}</h2>
      <p>{t.notice}</p>
      <p>{t.unsupported}</p>
      <p>{t.draftNotice}</p>
      {!p.project ? (
        <p>{t.noProject}</p>
      ) : (
        <>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void run();
            }}
          >
            <MemberInputs draft={draft} setDraft={setDraft} disabled={busy} />
            <label class={styles.confirm}>
              <input
                type="checkbox"
                checked={draft.confirmed}
                disabled={busy}
                onChange={(e) => setDraft({ ...draft, confirmed: e.currentTarget.checked })}
              />
              {t.confirm}
            </label>
            <div class={styles.actions}>
              <button type="submit" disabled={busy || !draft.confirmed}>
                {busy ? t.calculating : t.calculate}
              </button>
              <button type="button" disabled={busy} onClick={() => setDraft(emptyMember())}>
                {t.newMember}
              </button>
            </div>
          </form>
          <p role="status">{message}</p>
          <h3>{t.savedMembers}</h3>
          {!revision?.members.length && <p>{t.noMembers}</p>}
          <ul>
            {revision?.members.map((member) => (
              <li key={member.id}>
                {member.label} · {t[member.memberType]}
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => setDraft(draftFromMember(member))}
                >
                  {t.edit} {member.label}
                </button>
                <button type="button" disabled={busy} onClick={() => void run(member.id)}>
                  {t.remove} {member.label}
                </button>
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
