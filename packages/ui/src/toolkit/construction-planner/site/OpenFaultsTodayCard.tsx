import type { ConstructionProject } from '@mangotools/runtime';
import { Button } from '../../../primitives/Button.tsx';
import { InlineAlert } from '../../../primitives/feedback.tsx';
import { formatIsoDate } from '../model/modelActions.ts';
import { partFaultStrings as fs } from '../model/partFaultStrings.ts';
import { activeFaultSummary } from '../model/partFaults.ts';
import type { WorkspaceTab } from '../types.ts';
import type { SiteLanguage } from './siteStrings.ts';

export function OpenFaultsTodayCard({
  project,
  lang,
  onOpenTab,
}: {
  project: ConstructionProject;
  lang: SiteLanguage;
  onOpenTab: (tab: WorkspaceTab) => void;
}) {
  const summary = activeFaultSummary(project.buildModel?.faults);
  if (summary.count === 0 || !summary.oldest) return null;
  const part = project.buildModel?.parts.find((p) => p.id === summary.oldest?.partId);
  return (
    <InlineAlert tone="danger" title={`⚠ ${fs.todayHeading[lang]}: ${summary.count}`} role="status">
      <p>
        <strong>{fs.todayOldest[lang]}:</strong> {part ? `${part.mark} · ` : ''}
        {summary.oldest.description}
        {summary.oldestDate ? ` (${formatIsoDate(summary.oldestDate)})` : ''}
      </p>
      <div>
        <Button variant="secondary" onClick={() => onOpenTab('model-3d')}>
          {fs.openModelBtn[lang]}
        </Button>
      </div>
    </InlineAlert>
  );
}
