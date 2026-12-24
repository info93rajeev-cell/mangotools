import type { ConstructionProject, DrawingReference } from '@mangotools/runtime';
import { useState } from 'preact/hooks';
import { Button } from '../../primitives/Button.tsx';
import { Icon } from '../../primitives/Icon.tsx';
import { CardIcon } from './CardIcon.tsx';
import { markCountForSheet } from './drawingLinkHelpers.ts';
import wsCss from './drawingWorkspaceLayout.module.css';
import { dwgStrings as ds, dwgText } from './site/drawingWorkspaceStrings.ts';
import { engineerText, engineerStrings as es } from './site/engineerStrings.ts';
import type { SiteLanguage } from './site/siteStrings.ts';
import type { DrawingCategory } from './types.ts';

interface SheetListSidebarProps {
  project: ConstructionProject | null;
  selectedId: string;
  lang: SiteLanguage;
  attachedIds: Set<string>;
  onSelect: (id: string) => void;
  onAttach: () => void;
}

const CATEGORY_ORDER: Array<{ id: DrawingCategory; labelKey: keyof typeof es }> = [
  { id: 'unsorted', labelKey: 'unsortedLabel' },
  { id: 'architectural', labelKey: 'archPlanLabel' },
  { id: 'structural', labelKey: 'structPlanLabel' },
  { id: 'section-elevation', labelKey: 'secElevLabel' },
  { id: 'member-details', labelKey: 'memberDetailsLabel' },
];

function SheetRowItem({
  sheet,
  project,
  selectedId,
  attachedIds,
  lang,
  onSelect,
}: {
  sheet: DrawingReference;
  project: ConstructionProject | null;
  selectedId: string;
  attachedIds: Set<string>;
  lang: SiteLanguage;
  onSelect: (id: string) => void;
}) {
  const count = markCountForSheet(project, sheet.id);
  const uploaded = attachedIds.has(sheet.id) || sheet.status === 'Uploaded';
  const countWord = dwgText(count === 1 ? ds.markSingular : ds.marksCountWord, lang);
  return (
    <button
      type="button"
      class={wsCss.sheetRowBtn}
      aria-current={sheet.id === selectedId ? 'true' : undefined}
      onClick={() => onSelect(sheet.id)}
    >
      <Icon name={uploaded ? 'circle-check' : 'file-minus'} />
      <span class={wsCss.sheetMeta}>
        <span class={wsCss.sheetTitleLine}>
          {sheet.sheetNumber ? `${sheet.sheetNumber} · ` : ''}
          {sheet.title ?? sheet.fileName}
        </span>
        <span class={wsCss.sheetSubLine}>
          {sheet.revision || '—'}
          {count > 0 ? ` · ${count} ${countWord}` : ''}
        </span>
      </span>
    </button>
  );
}

export function SheetListSidebar({
  project,
  selectedId,
  lang,
  attachedIds,
  onSelect,
  onAttach,
}: SheetListSidebarProps) {
  const drawings = project?.drawings ?? [];
  // A phone has the sheet list in the select above the drawing, so the groups start closed.
  const [wide] = useState(() => globalThis.matchMedia?.('(min-width: 768px)').matches ?? true);
  if (!drawings.length) return null;

  return (
    <aside
      class={`${wsCss.cardPanel} ${wsCss.sheetListOrder}`}
      aria-label={dwgText(ds.sheetsHeading, lang)}
    >
      <div class={wsCss.cardHeaderRow}>
        <div class={wsCss.cardHeaderLead}>
          <h3 class={wsCss.panelHeading}>
            <CardIcon name="files" />
            {dwgText(ds.sheetsHeading, lang)}
          </h3>
        </div>
        <span class={wsCss.countPill}>{drawings.length}</span>
      </div>

      {CATEGORY_ORDER.map((cat) => {
        const items = drawings.filter((d) => (d.category ?? 'structural') === cat.id);
        if (!items.length) return null;
        return (
          <details key={cat.id} open={wide}>
            <summary class={wsCss.sheetGroupTitle}>
              {engineerText(es[cat.labelKey], lang)} ({items.length})
            </summary>
            <div class={wsCss.sheetListStack}>
              {items.map((sheet) => (
                <SheetRowItem
                  key={sheet.id}
                  sheet={sheet}
                  project={project}
                  selectedId={selectedId}
                  attachedIds={attachedIds}
                  lang={lang}
                  onSelect={onSelect}
                />
              ))}
            </div>
          </details>
        );
      })}

      <div class={wsCss.uploadBox}>
        <Button variant="secondary" icon="file-plus" disabled={!project} onClick={onAttach}>
          {dwgText(ds.uploadBtn, lang)}
        </Button>
        <p class={wsCss.uploadCaption}>{dwgText(ds.uploadHint, lang)}</p>
      </div>
    </aside>
  );
}
