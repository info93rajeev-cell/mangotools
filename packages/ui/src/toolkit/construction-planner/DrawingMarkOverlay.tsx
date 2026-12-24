import type { DrawingMark } from '@mangotools/runtime';
import { Icon } from '../../primitives/Icon.tsx';
import type { MarkProgressState } from './drawingLinkHelpers.ts';
import wsCss from './drawingWorkspaceLayout.module.css';
import { dwgStrings as ds, dwgText } from './site/drawingWorkspaceStrings.ts';
import type { SiteLanguage } from './site/siteStrings.ts';

export interface RenderedMarkItem {
  key: string;
  memberId: string;
  shortLabel: string;
  fullLabel: string;
  mark: DrawingMark;
  state: MarkProgressState;
}

interface DrawingMarkOverlayProps {
  marks: RenderedMarkItem[];
  selectedMemberId: string | null;
  draftBox: Pick<DrawingMark, 'x' | 'y' | 'width' | 'height'> | null;
  firstCorner: { x: number; y: number } | null;
  markingMode?: boolean;
  lang: SiteLanguage;
  onSelectMember: (memberId: string) => void;
}

function stateIconName(state: MarkProgressState): string {
  if (state === 'done') return 'check';
  if (state === 'in-progress') return 'clock';
  return 'box';
}

function stateClass(state: MarkProgressState): string {
  if (state === 'done') return wsCss.markState_done;
  if (state === 'in-progress') return wsCss.markState_in_progress ?? wsCss['markState_in-progress'];
  return '';
}

function stateLabel(state: MarkProgressState, lang: SiteLanguage): string {
  if (state === 'done') return dwgText(ds.stateDone, lang);
  if (state === 'in-progress') return dwgText(ds.stateActive, lang);
  return dwgText(ds.stateRemaining, lang);
}

export function DrawingMarkOverlay({
  marks,
  selectedMemberId,
  draftBox,
  firstCorner,
  markingMode = false,
  lang,
  onSelectMember,
}: DrawingMarkOverlayProps) {
  return (
    <div class={wsCss.marksLayer}>
      {marks.map((item) => {
        const selected = item.memberId === selectedMemberId;
        const stLabel = stateLabel(item.state, lang);
        return (
          <button
            key={item.key}
            type="button"
            class={`${wsCss.markBoxBtn} ${stateClass(item.state)} ${selected ? wsCss.markBoxSelected : ''}`}
            style={{
              left: `${item.mark.x * 100}%`,
              top: `${item.mark.y * 100}%`,
              width: `${item.mark.width * 100}%`,
              height: `${item.mark.height * 100}%`,
              pointerEvents: markingMode ? 'none' : undefined,
            }}
            aria-label={`${item.fullLabel} (${stLabel})`}
            aria-pressed={selected}
            onPointerDown={(e) => e.stopPropagation()}
            onClick={(e) => {
              e.stopPropagation();
              onSelectMember(item.memberId);
            }}
          >
            <span class={wsCss.markTag}>
              <Icon name={stateIconName(item.state)} />
              <span>{item.shortLabel}</span>
            </span>
          </button>
        );
      })}
      {draftBox && (
        <div
          class={wsCss.draftBox}
          style={{
            left: `${draftBox.x * 100}%`,
            top: `${draftBox.y * 100}%`,
            width: `${draftBox.width * 100}%`,
            height: `${draftBox.height * 100}%`,
          }}
        />
      )}
      {firstCorner && (
        <div
          class={wsCss.firstCornerPin}
          style={{ left: `${firstCorner.x * 100}%`, top: `${firstCorner.y * 100}%` }}
        />
      )}
    </div>
  );
}
