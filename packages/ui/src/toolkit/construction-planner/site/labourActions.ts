import type {
  AttendanceMark,
  AttendanceStatus,
  SiteManagement,
  SiteWorker,
  WorkerPayment,
} from '@mangotools/runtime';
import { plainNumber } from './moneyInput.ts';
import { addCalendarDays } from './siteFormat.ts';

const MONEY_RE = /^\d{1,12}(\.\d{1,2})?$/;
const QTY_RE = /^\d{1,12}(\.\d{1,4})?$/;

export function isValidMoney(raw: string): boolean {
  const s = plainNumber(raw);
  return MONEY_RE.test(s) && Number(s) > 0;
}

export function isValidNonNegativeMoney(raw: string): boolean {
  return MONEY_RE.test(plainNumber(raw));
}

export function isValidQuantity(raw: string): boolean {
  const s = plainNumber(raw);
  return QTY_RE.test(s) && Number(s) > 0;
}

export function hasWorkerRecords(site: SiteManagement, workerId: string): boolean {
  if (site.workerPayments.some((p) => p.workerId === workerId)) return true;
  return Object.values(site.attendance).some((dayMap) => Boolean(dayMap[workerId]));
}

/** Used only when the old wage was typed wrong. A real raise leaves past days alone. */
function rewage(book: SiteManagement['attendance'], workerId: string, dailyWage: string) {
  return Object.fromEntries(
    Object.entries(book).map(([date, day]) => {
      const mark = day[workerId];
      return [date, mark ? { ...day, [workerId]: { ...mark, dailyWage } } : day];
    }),
  );
}

export function addOrUpdateWorker(
  site: SiteManagement,
  input: {
    id?: string;
    name: string;
    trade: string;
    dailyWage: string;
    phone?: string;
    fixPastDays?: boolean;
  },
): SiteManagement {
  const cleanName = input.name.trim().slice(0, 500);
  const cleanTrade = input.trade.trim().slice(0, 500);
  const cleanWage = plainNumber(input.dailyWage);
  const cleanPhone = input.phone?.trim().slice(0, 30);

  if (input.id) {
    return {
      ...site,
      ...(input.fixPastDays && { attendance: rewage(site.attendance, input.id, cleanWage) }),
      workers: site.workers.map((w) =>
        w.id === input.id
          ? {
              ...w,
              name: cleanName,
              trade: cleanTrade,
              dailyWage: cleanWage,
              ...(cleanPhone ? { phone: cleanPhone } : {}),
            }
          : w,
      ),
    };
  }
  const worker: SiteWorker = {
    id: `w-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    name: cleanName,
    trade: cleanTrade,
    dailyWage: cleanWage,
    ...(cleanPhone ? { phone: cleanPhone } : {}),
    active: true,
  };
  return { ...site, workers: [...site.workers, worker] };
}

export function removeOrDeactivateWorker(site: SiteManagement, workerId: string): SiteManagement {
  if (hasWorkerRecords(site, workerId)) {
    return {
      ...site,
      workers: site.workers.map((w) => (w.id === workerId ? { ...w, active: false } : w)),
    };
  }
  return { ...site, workers: site.workers.filter((w) => w.id !== workerId) };
}

export function setWorkerActive(
  site: SiteManagement,
  workerId: string,
  active: boolean,
): SiteManagement {
  return {
    ...site,
    workers: site.workers.map((w) => (w.id === workerId ? { ...w, active } : w)),
  };
}

export function setWorkerAttendanceStatus(
  site: SiteManagement,
  dateIso: string,
  worker: SiteWorker,
  status: AttendanceStatus,
): SiteManagement {
  const dayBook = { ...(site.attendance[dateIso] ?? {}) };
  const prev = dayBook[worker.id];
  // An absent day earns nothing, so its overtime goes too.
  const { overtimeHours, overtimeRatePerHour, ...plain } = prev ?? {};
  const overtime = status === 'absent' ? {} : { overtimeHours, overtimeRatePerHour };
  const nextMark: AttendanceMark = {
    ...plain,
    ...(overtime.overtimeHours && { overtimeHours: overtime.overtimeHours }),
    ...(overtime.overtimeRatePerHour && { overtimeRatePerHour: overtime.overtimeRatePerHour }),
    status,
    // Copy current dailyWage into the mark on save; keep existing mark wage if already edited or active.
    dailyWage: prev?.dailyWage ?? worker.dailyWage,
  };
  dayBook[worker.id] = nextMark;
  return {
    ...site,
    attendance: { ...site.attendance, [dateIso]: dayBook },
  };
}

export function markAllUnmarkedPresent(site: SiteManagement, dateIso: string): SiteManagement {
  const dayBook = { ...(site.attendance[dateIso] ?? {}) };
  let changed = false;
  for (const worker of site.workers) {
    if (!worker.active || dayBook[worker.id]) continue;
    dayBook[worker.id] = { status: 'present', dailyWage: worker.dailyWage };
    changed = true;
  }
  if (!changed) return site;
  return { ...site, attendance: { ...site.attendance, [dateIso]: dayBook } };
}

export function clearWorkerMark(
  site: SiteManagement,
  dateIso: string,
  workerId: string,
): SiteManagement {
  const { [workerId]: _, ...rest } = site.attendance[dateIso] ?? {};
  const { [dateIso]: __, ...others } = site.attendance;
  return {
    ...site,
    attendance: Object.keys(rest).length ? { ...others, [dateIso]: rest } : others,
  };
}

export type OvertimeProblem = 'mark' | 'hours' | 'rate';

/** An empty box and 0 both mean that there was no overtime. */
const noHours = (raw: string) => /^0*(\.0*)?$/.test(plainNumber(raw));

/** Empty hours take the overtime off. Otherwise both boxes must hold a usable number. */
export function overtimeProblem(
  mark: AttendanceMark | undefined,
  hoursRaw: string,
  rateRaw: string,
): OvertimeProblem | null {
  if (!mark || mark.status === 'absent') return 'mark';
  if (noHours(hoursRaw)) return null;
  if (!isValidQuantity(hoursRaw) || Number(plainNumber(hoursRaw)) > 16) return 'hours';
  return isValidMoney(rateRaw) ? null : 'rate';
}

export function updateWorkerOvertime(
  site: SiteManagement,
  dateIso: string,
  worker: SiteWorker,
  hoursRaw: string,
  rateRaw: string,
): SiteManagement {
  const dayBook = site.attendance[dateIso] ?? {};
  const prev = dayBook[worker.id];
  if (!prev || overtimeProblem(prev, hoursRaw, rateRaw)) return site;
  const next: AttendanceMark = { status: prev.status, dailyWage: prev.dailyWage };
  if (!noHours(hoursRaw)) {
    next.overtimeHours = plainNumber(hoursRaw);
    next.overtimeRatePerHour = plainNumber(rateRaw);
  }
  return {
    ...site,
    attendance: { ...site.attendance, [dateIso]: { ...dayBook, [worker.id]: next } },
  };
}

export function addWorkerPaymentEntry(
  site: SiteManagement,
  draft: Omit<WorkerPayment, 'id'>,
): SiteManagement {
  const entry: WorkerPayment = {
    id: `pay-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    workerId: draft.workerId,
    date: draft.date,
    amount: plainNumber(draft.amount),
    kind: draft.kind,
    ...(draft.paidVia ? { paidVia: draft.paidVia } : {}),
    ...(draft.note?.trim() ? { note: draft.note.trim().slice(0, 500) } : {}),
  };
  return { ...site, workerPayments: [...site.workerPayments, entry] };
}

export function removeWorkerPaymentEntry(site: SiteManagement, paymentId: string): SiteManagement {
  return {
    ...site,
    workerPayments: site.workerPayments.filter((p) => p.id !== paymentId),
  };
}

export function workersVisibleOnDate(
  workers: SiteWorker[],
  dayBook: Record<string, AttendanceMark>,
): SiteWorker[] {
  return workers.filter((w) => w.active || Boolean(dayBook[w.id]));
}

export function weekBoundsForDate(isoDate: string): { from: string; to: string } {
  const [y, m, d] = isoDate.split('-').map(Number) as [number, number, number];
  const dt = new Date(Date.UTC(y, m - 1, d));
  const dayOfWeek = dt.getUTCDay(); // 0=Sun..6=Sat
  const offsetToMonday = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
  const from = addCalendarDays(isoDate, offsetToMonday);
  return { from, to: addCalendarDays(from, 6) };
}
