import { useState } from 'preact/hooks';
import { Button } from '../../primitives/Button.tsx';
import { constructionPlannerStrings as t } from './constructionPlannerStrings.ts';
import { DrawingViewer } from './DrawingViewer.tsx';
import css from './drawingWorkspace.module.css';
import { MemberEditor } from './MemberEditor.tsx';
import type { useConstructionPlanner } from './useConstructionPlanner.ts';

export function DrawingMemberWorkspace({
  planner: p,
}: {
  planner: ReturnType<typeof useConstructionPlanner>;
}) {
  const [split, setSplit] = useState(false);
  return (
    <section
      class={`${css.workspace} no-print`}
      hidden={p.activeTab !== 'concrete-rebar'}
      data-split={split}
    >
      <div class={css.toggle}>
        <Button aria-pressed={split} onClick={() => setSplit(!split)}>
          {p.siteLang === 'hi'
            ? split
              ? 'ड्रॉइंग छुपाएँ'
              : 'ड्रॉइंग साथ दिखाएँ'
            : split
              ? t.hideDrawingSplit
              : t.showDrawingSplit}
        </Button>
      </div>
      <div class={css.columns}>
        {split && (
          <div class={css.drawing}>
            <DrawingViewer
              mode="embedded"
              project={p.project}
              store={p.store}
              onAttach={p.openDrawingUpload}
              onReattach={p.reattachDrawing}
            />
          </div>
        )}
        <MemberEditor
          key={`${p.project?.id}-${p.selectedMemberType}`}
          planner={p}
          initialType={p.selectedMemberType}
          lang={p.siteLang}
        />
      </div>
    </section>
  );
}
