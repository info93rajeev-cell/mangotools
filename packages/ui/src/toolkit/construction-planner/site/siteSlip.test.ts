import { createEmptySite, type SiteIssue } from '@mangotools/runtime';
import { describe, expect, it } from 'vitest';
import { sheetText } from './pictureShare.ts';
import { setIssueTrade } from './siteIssues.ts';
import { issueSlip, slipIssues, stageSlip } from './siteSlip.ts';
import { createSiteStages } from './stageBuilder.ts';

const issue = (id: string, extra: Partial<SiteIssue>): SiteIssue => ({
  id,
  date: '2026-12-20',
  description: id,
  ...extra,
});
const site = {
  ...createEmptySite('owner'),
  stages: createSiteStages(1),
  issues: [
    issue('leak', { trade: 'plumber', stageId: 'services@0' }),
    issue('switch', { trade: 'electrician', stageId: 'services@0' }),
    issue('crack', { stageId: 'services@0' }),
  ],
};
const stage = site.stages.find((item) => item.id === 'services@0');

describe('slip of a stage without a 3D model', () => {
  it('holds the place, the days, the open checks and only this trade’s faults', () => {
    if (!stage) throw new Error('No stage');
    const text = sheetText(
      stageSlip({
        projectName: 'Verma House',
        site,
        stage: { ...stage, checksDone: ['photos'] },
        flow: { stages: site.stages, todayIso: '2026-12-23' },
        dates: { start: '2027-01-01', finish: '2027-01-10' },
        trade: 'plumber',
        worker: 'Raju',
        today: '2026-12-23',
        lang: 'en',
      }),
    );
    expect(text).toContain('Ground floor');
    expect(text).toContain('Raju · Plumber');
    expect(text).toContain('1 January 2027 – 10 January 2027');
    expect(text).toContain('leak');
    expect(text).toContain('crack');
    expect(text).not.toContain('switch (');
    expect(text).not.toContain('₹');
  });

  it('sends one fault with its trade', () => {
    const [leak] = site.issues;
    if (!leak) throw new Error('No issue');
    expect(sheetText(issueSlip('Verma House', site, leak, 'hi'))).toContain('प्लंबर');
    expect(slipIssues(site, 'services@0', '')).toHaveLength(3);
    const cleared = setIssueTrade(site, 'leak', '');
    expect(cleared.issues?.[0]).not.toHaveProperty('trade');
  });
});
