import type { ConstructionProject } from '@mangotools/runtime';
import { Button } from '../../primitives/Button.tsx';
import evCss from './engineerMemberBbs.module.css';
import { currentRevision } from './projectModel.ts';
import { projectStrings as pt } from './site/projectStrings.ts';
import type { SiteLanguage } from './site/siteStrings.ts';

const CONCRETE_KINDS = ['footing', 'column', 'beam', 'slab'];

/** An empty list says how far the work is and has the button for the next step. */
export function EmptyMembers({
  project,
  text,
  lang,
  onOpenDrawings,
  onAddPart,
}: {
  project: ConstructionProject | null;
  text: string;
  lang: SiteLanguage;
  onOpenDrawings?: () => void;
  onAddPart?: () => void;
}) {
  const marked = (project?.buildModel?.parts ?? []).filter((part) =>
    CONCRETE_KINDS.includes(part.kind),
  ).length;
  const calculated = currentRevision(project)?.members.length ?? 0;
  return (
    <div class={evCss.cardPanel} data-empty-members="">
      <p class={evCss.mutedNote}>{text}</p>
      {marked > 0 && <p class={evCss.mutedNote}>{pt.markedFmt(marked, calculated, lang)}</p>}
      <div class={evCss.controlGroup}>
        {onOpenDrawings && (
          <Button variant="primary" onClick={onOpenDrawings}>
            {pt.fillFromSchedule[lang]}
          </Button>
        )}
        {onAddPart && <Button onClick={onAddPart}>{pt.addPart[lang]}</Button>}
      </div>
    </div>
  );
}
