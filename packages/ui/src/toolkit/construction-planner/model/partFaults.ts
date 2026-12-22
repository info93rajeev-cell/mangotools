import {
  BUILD_PART_STEPS,
  BUILD_PART_TRADE,
  type BuildModel,
  type BuildPart,
  type PartFault,
  type PartFaultEvent,
} from '@mangotools/runtime';
import type { SiteLanguage } from '../site/siteStrings.ts';
import { partFaultStrings as fs } from './partFaultStrings.ts';

function nextId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

const COVER_KINDS = new Set<BuildPart['kind']>(['wall', 'floor']);
const CONCEALED_TRADES = new Set(['plumbing', 'electrical']);

export function unresolvedFaults(faults: readonly PartFault[] | undefined): PartFault[] {
  return (faults ?? []).filter((f) => f.status !== 'closed');
}

export function faultsForPart(
  faults: readonly PartFault[] | undefined,
  partId: string,
): PartFault[] {
  return (faults ?? []).filter((f) => f.partId === partId);
}

export function hasOpenFault(faults: readonly PartFault[] | undefined, partId: string): boolean {
  return (faults ?? []).some((f) => f.partId === partId && f.status !== 'closed');
}

export function createPartFault(
  model: BuildModel,
  draft: {
    partId: string;
    roomId?: string;
    description: string;
    assignee?: string;
    dueDate?: string;
    photos?: string[];
    date: string;
    by?: string;
  },
): BuildModel {
  const description = draft.description.trim();
  if (!description) throw new Error('FAULT_DESCRIPTION_REQUIRED');
  const event: PartFaultEvent = {
    id: nextId('fe'),
    action: 'opened',
    date: draft.date,
    ...(draft.by?.trim() ? { by: draft.by.trim() } : {}),
  };
  const fault: PartFault = {
    id: nextId('flt'),
    partId: draft.partId,
    ...(draft.roomId ? { roomId: draft.roomId } : {}),
    description,
    ...(draft.assignee?.trim() ? { assignee: draft.assignee.trim() } : {}),
    ...(draft.dueDate ? { dueDate: draft.dueDate } : {}),
    ...(draft.photos?.length ? { photos: [...draft.photos] } : {}),
    status: 'open',
    history: [event],
  };
  return { ...model, faults: [...(model.faults ?? []), fault] };
}

function updateFault(
  model: BuildModel,
  faultId: string,
  fn: (fault: PartFault) => PartFault,
): BuildModel {
  const faults = model.faults ?? [];
  return { ...model, faults: faults.map((f) => (f.id === faultId ? fn(f) : f)) };
}

export function markFaultFixed(
  model: BuildModel,
  faultId: string,
  input: { date: string; by?: string; note?: string },
): BuildModel {
  return updateFault(model, faultId, (fault) => ({
    ...fault,
    status: 'fixed',
    history: [
      ...fault.history,
      {
        id: nextId('fe'),
        action: 'fixed',
        date: input.date,
        ...(input.by?.trim() ? { by: input.by.trim() } : {}),
        ...(input.note?.trim() ? { note: input.note.trim() } : {}),
      },
    ],
  }));
}

function lastFixedBy(fault: PartFault): string {
  for (let i = fault.history.length - 1; i >= 0; i -= 1) {
    const evt = fault.history[i];
    if (evt?.action === 'fixed') return (evt.by ?? '').trim().toLowerCase();
  }
  return '';
}

export function closePartFault(
  model: BuildModel,
  faultId: string,
  input: { date: string; by: string; note?: string },
): BuildModel {
  const checker = input.by.trim();
  if (!checker || !input.date) throw new Error('FAULT_CHECKER_REQUIRED');
  return updateFault(model, faultId, (fault) => {
    const fixer = lastFixedBy(fault);
    if (fixer && fixer === checker.toLowerCase()) throw new Error('FAULT_SAME_PERSON');
    return {
      ...fault,
      status: 'closed',
      history: [
        ...fault.history,
        {
          id: nextId('fe'),
          action: 'closed',
          date: input.date,
          by: checker,
          ...(input.note?.trim() ? { note: input.note.trim() } : {}),
        },
      ],
    };
  });
}

export function reopenPartFault(
  model: BuildModel,
  faultId: string,
  input: { date: string; by?: string; reason: string },
): BuildModel {
  const reason = input.reason.trim();
  if (!reason) throw new Error('FAULT_REASON_REQUIRED');
  return updateFault(model, faultId, (fault) => ({
    ...fault,
    status: 'open',
    history: [
      ...fault.history,
      {
        id: nextId('fe'),
        action: 'reopened',
        date: input.date,
        ...(input.by?.trim() ? { by: input.by.trim() } : {}),
        note: reason,
      },
    ],
  }));
}

export function activeFaultSummary(faults: readonly PartFault[] | undefined): {
  count: number;
  oldest: PartFault | null;
  oldestDate: string;
} {
  const open = unresolvedFaults(faults);
  if (!open.length) return { count: 0, oldest: null, oldestDate: '' };
  let oldest = open[0] as PartFault;
  let oldestDate = oldest.history[0]?.date ?? '';
  for (const fault of open.slice(1)) {
    const d = fault.history[0]?.date ?? '';
    if (d && (!oldestDate || d < oldestDate)) {
      oldest = fault;
      oldestDate = d;
    }
  }
  return { count: open.length, oldest, oldestDate };
}

function isCoverStep(part: BuildPart): boolean {
  if (!COVER_KINDS.has(part.kind)) return false;
  const step = BUILD_PART_STEPS[part.kind][part.log.length];
  return step === 'plaster' || step === 'paint' || step === 'tile';
}

export function openFaultGuardWarning(
  part: BuildPart,
  allParts: readonly BuildPart[],
  faults: readonly PartFault[] | undefined,
  lang: SiteLanguage,
): { blocked: boolean; message: string } {
  if (!part.confirmed || part.log.length >= BUILD_PART_STEPS[part.kind].length) {
    return { blocked: false, message: '' };
  }
  const open = unresolvedFaults(faults);
  if (!open.length) return { blocked: false, message: '' };

  const direct = open.find((f) => f.partId === part.id);
  if (direct) {
    return { blocked: true, message: `${fs.guardSelf[lang]} ${direct.description}` };
  }

  if (isCoverStep(part) && part.roomIds.length > 0) {
    const roomSet = new Set(part.roomIds);
    const covering = open.find((f) => {
      const target = allParts.find((p) => p.id === f.partId);
      if (!target || !CONCEALED_TRADES.has(BUILD_PART_TRADE[target.kind])) return false;
      return (f.roomId && roomSet.has(f.roomId)) || target.roomIds.some((rid) => roomSet.has(rid));
    });
    if (covering) {
      return { blocked: true, message: `${fs.guardCover[lang]} ${covering.description}` };
    }
  }

  return { blocked: false, message: '' };
}
