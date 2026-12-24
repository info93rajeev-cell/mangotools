import {
  type AttendanceMark,
  createEmptySite,
  type MaterialMovement,
  type SiteManagement,
  type SiteStage,
} from '@mangotools/runtime';
import { addCalendarDays, localTodayIso, parseCalendarDate } from './siteFormat.ts';
import { createSiteStages } from './stageBuilder.ts';
import { stageTemplateById } from './stageStrings.ts';

/** First and last day of each finished work, counted back from today. */
const DONE: Record<string, readonly [start: number, finish: number]> = {
  design: [-81, -69],
  approvals: [-68, -58],
  'site-setup': [-57, -54],
  layout: [-53, -52],
  excavation: [-51, -46],
  pcc: [-45, -44],
  footing: [-42, -36],
  plinth: [-34, -30],
  backfill: [-29, -27],
  'columns@0': [-26, -24],
  'slab-steel@0': [-23, -21],
  'slab-concrete@0': [-20, -20],
  'prop-removal@0': [-5, -5],
  'brickwork@0': [-4, -1],
};
const RUNNING: Record<string, readonly [start: number, percent: number]> = {
  'columns@1': [-3, 65],
  'services@0': [0, 30],
};
const ENGINEER = 'आर. कुमार (उदाहरण)';

/** The work of the sample house up to the ground-floor walls, matching its 3D. */
export function createSampleStages(today = localTodayIso()): SiteStage[] {
  const day = (offset: number) => addCalendarDays(today, offset);
  return createSiteStages(4).map((stage) => {
    const running = RUNNING[stage.id];
    if (running)
      return {
        ...stage,
        status: 'in-progress',
        progressPercent: running[1],
        actualStart: day(running[0]),
      };
    const dates = DONE[stage.id];
    if (!dates) return stage;
    const template = stageTemplateById(stage.templateId);
    return {
      ...stage,
      status: 'done',
      progressPercent: 100,
      actualStart: day(dates[0]),
      actualFinish: day(dates[1]),
      checksDone: template?.checks.map((check) => check.id) ?? [],
      ...(template?.hold ? { holdPointConfirmedBy: ENGINEER } : {}),
      ...(stage.id === 'footing'
        ? { concreteGrade: 'M25', cubeResults: { day7: '18.5', day28: '29' } }
        : {}),
    };
  });
}

const WORKERS = [
  { id: 'sample-w1', name: 'रामू', trade: 'राजमिस्त्री', dailyWage: '900', active: true },
  { id: 'sample-w2', name: 'सलीम', trade: 'सरिया कारीगर', dailyWage: '850', active: true },
  { id: 'sample-w3', name: 'गीता', trade: 'मज़दूर / हेल्पर', dailyWage: '600', active: true },
];

const isSunday = (iso: string) => {
  const at = parseCalendarDate(iso);
  return at ? new Date(Date.UTC(at.year, at.month - 1, at.day)).getUTCDay() === 0 : false;
};

/** The last seven days, so only today is left to mark. Nobody works on Sunday. */
function sampleWeek(today: string) {
  const attendance: SiteManagement['attendance'] = {};
  const noWorkDays: string[] = [];
  for (let back = 7; back >= 1; back -= 1) {
    const day = addCalendarDays(today, -back);
    if (isSunday(day)) {
      noWorkDays.push(day);
      continue;
    }
    attendance[day] = Object.fromEntries(
      WORKERS.map((worker, i): [string, AttendanceMark] => {
        const absent = i === 1 && back === 3;
        const half = i === 2 && back === 5;
        const status = absent ? 'absent' : half ? 'half' : 'present';
        return [worker.id, { status, dailyWage: worker.dailyWage }];
      }),
    );
  }
  return { attendance, noWorkDays };
}

function sampleMaterials(day: (offset: number) => string): MaterialMovement[] {
  const received = { kind: 'received' as const };
  return [
    {
      ...received,
      id: 'sample-m1',
      date: day(-43),
      material: 'cement',
      unit: 'bag',
      quantity: '100',
      amount: '38000',
      paidAmount: '38000',
      supplier: 'शर्मा सीमेंट',
      stageId: 'footing',
    },
    {
      id: 'sample-m2',
      date: day(-37),
      material: 'cement',
      unit: 'bag',
      kind: 'used',
      quantity: '70',
      stageId: 'footing',
    },
    {
      ...received,
      id: 'sample-m3',
      date: day(-26),
      material: 'steel',
      unit: 'kg',
      quantity: '900',
      amount: '58500',
      paidAmount: '58500',
      supplier: 'गुप्ता स्टील',
      stageId: 'columns@0',
    },
    {
      ...received,
      id: 'sample-m4',
      date: day(-4),
      material: 'sand',
      unit: 'cft',
      quantity: '300',
      amount: '18000',
      paidAmount: '0',
      supplier: 'वर्मा रेत वाले',
      stageId: 'columns@1',
    },
  ];
}

/**
 * Daily entries of the sample: three workers, a week of attendance, three bills of which one is
 * not paid, and some payments. They belong to the work that is finished or running.
 */
export function createSampleSite(today = localTodayIso()): SiteManagement {
  const day = (offset: number) => addCalendarDays(today, offset);
  return {
    ...createEmptySite('engineer'),
    plan: {
      builtUpAreaSqFtPerFloor: '1450',
      storeys: 4,
      startDate: day(-81),
      totalBudget: '4500000',
    },
    stages: createSampleStages(today),
    workers: WORKERS,
    ...sampleWeek(today),
    workerPayments: [
      { id: 'sample-p1', workerId: 'sample-w1', date: day(-2), amount: '3000', kind: 'wage' },
      { id: 'sample-p2', workerId: 'sample-w2', date: day(-2), amount: '2000', kind: 'wage' },
      { id: 'sample-p3', workerId: 'sample-w3', date: day(-1), amount: '500', kind: 'wage' },
    ],
    materials: sampleMaterials(day),
    expenses: [
      {
        id: 'sample-e1',
        date: day(-42),
        category: 'equipment',
        description: 'JCB से खुदाई',
        amount: '14000',
        paidAmount: '14000',
        stageId: 'excavation',
      },
    ],
  };
}
