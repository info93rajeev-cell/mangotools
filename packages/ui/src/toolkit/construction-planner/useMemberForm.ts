import { useEffect, useRef, useState } from 'preact/hooks';
import { duplicateMark, queriesFor, withChoices } from './barInputs.ts';
import { barText } from './barStrings.ts';
import { addMarkToProjectLinks } from './drawingLinkHelpers.ts';
import { saveMemberRevision } from './memberCalculation.ts';
import { draftFromMember, type MemberDraft, type MemberInput } from './memberDraft.ts';
import { editedMembers, nextMemberDraft } from './memberEditing.ts';
import {
  defaultSteelGrade,
  type MemberNotice,
  memberWarnings,
  validateMemberDraft,
} from './memberValidation.ts';
import { currentRevision } from './projectModel.ts';
import { memberStr } from './site/engineerStudioStrings.ts';
import type { SiteLanguage } from './site/siteStrings.ts';
import { ensureDefaultStageLinks } from './stageProgressHelpers.ts';
import type { MemberType } from './types.ts';
import type { useConstructionPlanner } from './useConstructionPlanner.ts';

type Planner = ReturnType<typeof useConstructionPlanner>;

export function focusEditor() {
  requestAnimationFrame(() => {
    const field = document.getElementById('member-label');
    field?.focus({ preventScroll: true });
    field?.scrollIntoView({ block: 'center' });
  });
}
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

function checkFields(
  draft: MemberDraft,
  removeId: string | undefined,
  lang: SiteLanguage,
): MemberNotice[] {
  const invalid = removeId ? [] : validateMemberDraft(draft, lang);
  if (invalid.length) document.getElementById(`member-${invalid[0].key}`)?.focus();
  return invalid;
}

async function syncSavedMemberLinks(
  p: Planner,
  nextMembers: MemberInput[],
  draftId: string | undefined,
  existing: MemberInput[],
) {
  const savedId =
    draftId ||
    nextMembers.find((m) => !existing.some((e) => e.id === m.id))?.id ||
    nextMembers[nextMembers.length - 1]?.id;
  const seed = !draftId ? p.pendingNewMember : null;
  await p.updateProject((proj) => {
    const baseLinks =
      seed && savedId
        ? addMarkToProjectLinks(proj.memberLinks ?? [], savedId, seed.mark, seed.stageId)
        : (proj.memberLinks ?? []);
    return { ...proj, memberLinks: ensureDefaultStageLinks(baseLinks, nextMembers) };
  });
  if (seed) p.setPendingNewMember(null);
}

export function removeConfirmText(
  member: MemberInput,
  kg: string | undefined,
  lang: SiteLanguage,
): string {
  const count = member.count.value;
  const weight = kg ? `, ${kg} kg` : '';
  return lang === 'hi'
    ? `${member.label} (${count} नग${weight}) को मौजूदा सूची से हटाएँ?`
    : `Remove ${member.label} (${count} nos${weight}) from the current list?`;
}

function confirmMemberAction(
  rev: ReturnType<typeof currentRevision>,
  draft: MemberDraft,
  removeId: string | undefined,
  lang: SiteLanguage,
): boolean {
  const existing = rev?.members ?? [];
  if (removeId) {
    const target = existing.find((m) => m.id === removeId);
    if (!target) return false;
    const calcRow = rev?.calculationOutput?.members.find((c) => c.memberId === removeId);
    const kg = calcRow ? Number(calcRow.totalRebarWeightKg).toFixed(1) : undefined;
    return window.confirm(removeConfirmText(target, kg, lang));
  }
  return !duplicateMark(existing, draft) || window.confirm(barText('duplicate', lang));
}

function useMemberRun(p: Planner, form: ReturnType<typeof useMemberDraft>, type: MemberType) {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [errors, setErrors] = useState<MemberNotice[]>([]);
  const [undoSnap, setUndoSnap] = useState<{
    members: MemberInput[];
    queries: Record<string, string> | undefined;
  } | null>(null);
  const clear = () => {
    setMessage('');
    setErrors([]);
  };
  useEffect(() => {
    clear();
    setUndoSnap(null);
  }, [p.project?.id, type]);
  const undoRemove = async () => {
    if (!undoSnap) return;
    setBusy(true);
    try {
      await saveMemberRevision(p.session, undoSnap.members, undoSnap.queries);
      setUndoSnap(null);
      setMessage(memberStr('saved', p.siteLang));
    } catch (error) {
      setMessage(error instanceof Error ? error.message : memberStr('failure', p.siteLang));
    } finally {
      setBusy(false);
    }
  };
  const run = async (removeId?: string) => {
    const invalid = checkFields(form.draft, removeId, p.siteLang);
    setErrors(invalid);
    if (invalid.length) return;
    const rev = currentRevision(p.session.project);
    const existing = rev?.members ?? [];
    if (!confirmMemberAction(rev, form.draft, removeId, p.siteLang)) return;
    setBusy(true);
    setMessage('');
    try {
      const nextMembers = withChoices(
        editedMembers(existing, form.draft, removeId),
        form.draft,
        p.siteLang,
      );
      const queries = queriesFor(rev?.memberQueries, existing, nextMembers, form.draft, removeId);
      await saveMemberRevision(p.session, nextMembers, queries);
      if (removeId) {
        setUndoSnap({ members: existing, queries: rev?.memberQueries });
        if (form.draft.id === removeId) form.setDraft(form.resetDraft());
      } else {
        setUndoSnap(null);
        await syncSavedMemberLinks(p, nextMembers, form.draft.id, existing);
        form.setDraft(form.resetDraft());
      }
      setMessage(memberStr('saved', p.siteLang));
    } catch (error) {
      setMessage(error instanceof Error ? error.message : memberStr('failure', p.siteLang));
    } finally {
      setBusy(false);
    }
  };
  return { busy, message, errors, clear, run, canUndoRemove: Boolean(undoSnap), undoRemove };
}

export function useMemberForm(p: Planner, type: MemberType) {
  const form = useMemberDraft(p, type);
  const action = useMemberRun(p, form, type);
  const appliedSeedRef = useRef<typeof p.pendingNewMember>(null);
  const { setDraft, resetDraft } = form;
  const resetRef = useRef(resetDraft);
  resetRef.current = resetDraft;

  useEffect(() => {
    if (p.editingMember && p.editingMember.memberType === type) {
      setDraft({
        ...draftFromMember(p.editingMember),
        query: currentRevision(p.project)?.memberQueries?.[p.editingMember.id],
      });
      focusEditor();
      p.setEditingMember(null);
      return;
    }
    if (!p.pendingNewMember) {
      appliedSeedRef.current = null;
      return;
    }
    if (p.pendingNewMember.memberType === type && appliedSeedRef.current !== p.pendingNewMember) {
      const seed = p.pendingNewMember;
      appliedSeedRef.current = seed;
      const base = resetRef.current();
      setDraft({
        ...base,
        label: seed.label,
        values: { ...base.values, count: String(seed.count) },
      });
    }
  }, [p.editingMember, p.pendingNewMember, p.setEditingMember, setDraft, type]);

  const updateDraft = (next: MemberDraft) => {
    form.setDraft(
      next.id && next.query === undefined
        ? { ...next, query: currentRevision(p.project)?.memberQueries?.[next.id] ?? '' }
        : next,
    );
    action.clear();
  };
  return { ...form, ...action, updateDraft, warnings: memberWarnings(form.draft, p.siteLang) };
}
