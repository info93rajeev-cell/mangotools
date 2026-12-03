import { useEffect, useState } from 'preact/hooks';
import { saveMemberRevision } from './memberCalculation.ts';
import type { MemberDraft } from './memberDraft.ts';
import { editedMembers, nextMemberDraft } from './memberEditing.ts';
import { memberStrings as t } from './memberStrings.ts';
import {
  defaultSteelGrade,
  type MemberNotice,
  memberWarnings,
  validateMemberDraft,
} from './memberValidation.ts';
import { currentRevision } from './projectModel.ts';
import type { MemberType } from './types.ts';
import type { useConstructionPlanner } from './useConstructionPlanner.ts';

type Planner = ReturnType<typeof useConstructionPlanner>;

function useMemberDraft(p: Planner, type: MemberType) {
  const standard = p.project?.overview?.rebarStandard ?? '';
  const [draft, setDraft] = useState(() => nextMemberDraft(standard, undefined, type));
  useEffect(() => {
    setDraft(nextMemberDraft(standard, undefined, type));
  }, [p.project?.id, type]);
  useEffect(() => {
    setDraft((current) =>
      current.label
        ? current
        : {
            ...current,
            confirmed: false,
            values: { ...current.values, steelGrade: defaultSteelGrade(standard) },
          },
    );
  }, [standard]);
  const resetDraft = () => nextMemberDraft(standard, draft);
  return { draft, setDraft, resetDraft };
}

function checkFields(draft: MemberDraft, removeId?: string): MemberNotice[] {
  const invalid = removeId ? [] : validateMemberDraft(draft);
  if (invalid.length) document.getElementById(`member-${invalid[0].key}`)?.focus();
  return invalid;
}

function useMemberRun(p: Planner, form: ReturnType<typeof useMemberDraft>, type: MemberType) {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [errors, setErrors] = useState<MemberNotice[]>([]);
  const clear = () => {
    setMessage('');
    setErrors([]);
  };
  useEffect(clear, [p.project?.id, type]);
  const run = async (removeId?: string) => {
    const invalid = checkFields(form.draft, removeId);
    setErrors(invalid);
    if (invalid.length) return;
    setBusy(true);
    setMessage('');
    try {
      const existing = currentRevision(p.session.project)?.members ?? [];
      await saveMemberRevision(p.session, editedMembers(existing, form.draft, removeId));
      form.setDraft(form.resetDraft());
      setMessage(t.saved);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : t.failure);
    } finally {
      setBusy(false);
    }
  };
  return { busy, message, errors, clear, run };
}

export function useMemberForm(p: Planner, type: MemberType) {
  const form = useMemberDraft(p, type);
  const action = useMemberRun(p, form, type);
  const updateDraft = (next: MemberDraft) => {
    form.setDraft(next);
    action.clear();
  };
  return { ...form, ...action, updateDraft, warnings: memberWarnings(form.draft) };
}
