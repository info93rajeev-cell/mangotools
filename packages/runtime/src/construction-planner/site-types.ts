/**
 * Site-management records saved inside a construction project: role, plan inputs, stages, labour,
 * attendance, materials and money. Amounts and quantities are decimal strings, never numbers.
 * Dates are local calendar dates (YYYY-MM-DD). Totals are never stored; engines derive them.
 */

export type SiteRole = 'owner' | 'engineer';

export interface HomePlanInput {
  builtUpAreaSqFtPerFloor: string;
  /** Storeys including the ground floor: G = 1, G+1 = 2. */
  storeys: number;
  startDate: string;
  totalBudget?: string;
}

export type SiteStageStatus = 'not-started' | 'in-progress' | 'blocked' | 'done';

export interface SiteStage {
  /** Template stage id plus floor where repeated, e.g. "slab-concrete@1". */
  id: string;
  templateId: string;
  floor?: number;
  /** Set only when the user renames or adds a stage; otherwise the UI shows the template name. */
  customName?: string;
  status: SiteStageStatus;
  progressPercent: number;
  /** User override of the template duration, in days. */
  durationDays?: number;
  /** Days to wait after the previous stages, when the engineer changes the template wait. */
  waitDays?: number;
  actualStart?: string;
  actualFinish?: string;
  checksDone: string[];
  /** Name of the engineer who confirmed a hold point. Never filled automatically. */
  holdPointConfirmedBy?: string;
  note?: string;
}

export interface SiteWorker {
  id: string;
  name: string;
  trade: string;
  dailyWage: string;
  phone?: string;
  active: boolean;
}

export type AttendanceStatus = 'present' | 'half' | 'absent';

export interface AttendanceMark {
  status: AttendanceStatus;
  overtimeHours?: string;
  /** Wage rate on that day. A later wage change must not rewrite past wages. */
  dailyWage: string;
  overtimeRatePerHour?: string;
}

/** date -> worker id -> mark */
export type AttendanceBook = Record<string, Record<string, AttendanceMark>>;

export interface WorkerPayment {
  id: string;
  workerId: string;
  date: string;
  amount: string;
  kind: 'wage' | 'advance';
  paidVia?: PaidVia;
  note?: string;
}

export type PaidVia = 'cash' | 'upi' | 'bank' | 'cheque';

/** Proof kept with a payment: how it was paid, who took it and the UPI, bank or receipt number. */
export interface PaymentProof {
  paidVia?: PaidVia;
  receivedBy?: string;
  reference?: string;
}

/** Money paid on a bill after the day it was recorded. */
export interface PartPayment extends PaymentProof {
  id: string;
  date: string;
  amount: string;
}

export interface SiteChoice {
  id: string;
  kind: 'tiles' | 'taps' | 'paint' | 'doors';
  detail?: string;
  decideBy?: string;
  stageId?: string;
  daysBefore?: number;
  chosen: boolean;
}
export interface MaterialMovement {
  brand?: string;
  grade?: string;
  photos?: string[];
  manufactureWeek?: number;
  manufactureYear?: number;
  id: string;
  date: string;
  /** Known material id (cement, steel…) or a user-entered name. */
  material: string;
  unit: string;
  kind: 'received' | 'used' | 'returned' | 'wasted';
  quantity: string;
  /** Total bill amount. Only on "received". */
  amount?: string;
  paidAmount?: string;
  payments?: PartPayment[];
  supplier?: string;
  stageId?: string;
  note?: string;
}

export interface ContractStage {
  id: string;
  name: string;
  amountPaise: string;
  stageIds: string[];
  partIds?: string[];
}
export interface SiteExpense extends PaymentProof {
  contractStageId?: string;
  /** Set when the money pays for approved extra work. */
  extraWorkId?: string;
  earlyReason?: string;
  id: string;
  date: string;
  category: 'contractor' | 'professional' | 'approval' | 'equipment' | 'transport' | 'other';
  description: string;
  amount: string;
  paidAmount?: string;
  payments?: PartPayment[];
  stageId?: string;
}

export interface ExtraWork {
  id: string;
  change: string;
  why: string;
  pricePaise: string;
  extraDays: number;
  askedBy: string;
  date: string;
  status: 'proposed' | 'approved' | 'refused';
  decidedBy?: string;
  decidedOn?: string;
}
export interface SiteManagement {
  extraWork?: ExtraWork[];
  role: SiteRole;
  plan?: HomePlanInput;
  stages: SiteStage[];
  workers: SiteWorker[];
  attendance: AttendanceBook;
  workerPayments: WorkerPayment[];
  choices?: SiteChoice[];
  materials: MaterialMovement[];
  expenses: SiteExpense[];
  contractStages?: ContractStage[];
}

export function createEmptySite(role: SiteRole): SiteManagement {
  return {
    role,
    stages: [],
    workers: [],
    attendance: {},
    workerPayments: [],
    materials: [],
    expenses: [],
  };
}
