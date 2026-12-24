import type { ConstructionProject, SiteStage } from '@mangotools/runtime';
import { describe, expect, it } from 'vitest';
import { createEmptyProject } from '../projectModel.ts';
import { cubeMistake } from './PourRecords.tsx';
import { gradedStages, gradeFromParts } from './pourGrade.ts';
import { addCalendarDays, localTodayIso } from './siteFormat.ts';

const member = (memberType: string, grade: string) => ({
  id: `${memberType}-${grade}`,
  memberType,
  concreteGrade: { value: grade, origin: 'typed', confirmedByUser: true },
});
const slab = { id: 'slab-concrete@0', templateId: 'slab-concrete', status: 'done' } as SiteStage;

function projectWith(members: unknown[]): ConstructionProject {
  const base = createEmptyProject('p');
  return {
    ...base,
    currentRevisionNumber: 1,
    revisions: [{ revisionNumber: 1, createdAt: '2026-01-01', comment: '', members }],
    site: { stages: [slab] },
  } as unknown as ConstructionProject;
}

describe('grade of a pour', () => {
  it('takes the highest grade of the parts in that pour, and none when there is none', () => {
    const project = projectWith([
      member('beam', 'M25'),
      member('slab', 'M20'),
      member('column', 'M40'),
    ]);
    expect(gradeFromParts(project, slab)).toBe('M25');
    expect(gradedStages(project)[0]?.concreteGrade).toBe('M25');
    expect(gradedStages(projectWith([]))[0]?.concreteGrade).toBeUndefined();
  });

  it('refuses a strength no lab gives, and a result before its day', () => {
    const cast = (days: number) => ({ actualFinish: addCalendarDays(localTodayIso(), -days) });
    expect(cubeMistake(cast(40), 'day28', '250', 'en')).toContain('lab report');
    expect(cubeMistake(cast(10), 'day28', '25', 'en')).toContain('28-day');
    expect(cubeMistake(cast(10), 'day7', '18', 'en')).toBe('');
    expect(cubeMistake(cast(28), 'day28', '25', 'en')).toBe('');
  });
});
