import type { ConstructionProject } from '@mangotools/runtime';
import { useEffect, useRef, useState } from 'preact/hooks';
import { Icon } from '../../primitives/Icon.tsx';
import { barText } from './barStrings.ts';
import { CardIcon } from './CardIcon.tsx';
import { memberDimensionSummary, memberTypeLabel } from './drawingLinkHelpers.ts';
import evCss from './engineerMemberBbs.module.css';
import { draftFromMember, type MemberDraft, type MemberInput } from './memberDraft.ts';
import { drawingLinksForMember } from './memberPreviewHelper.ts';
import { screenNumber } from './quantityFormat.ts';
import css from './savedParts.module.css';
import { ev3Ui, memberStr, studioText } from './site/engineerStudioStrings.ts';
import type { SiteLanguage } from './site/siteStrings.ts';

type Revision = ConstructionProject['revisions'][number];
type CalcRow = NonNullable<Revision['calculationOutput']>['members'][number];

interface Actions {
  busy: boolean;
  lang: SiteLanguage;
  onSelectMember: (next: MemberDraft) => void;
  onRemoveMember: (memberId: string) => void;
  onOpenDrawing: (drawingId: string, memberId: string) => void;
}

/** Three rows of the menu and the bottom bar of a phone. */
const MENU_ROOM_PX = 210;

/** Closes on a press outside and on Escape, and when the page moves under it. */
function useCloseOnOutside(open: boolean, close: () => void) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const press = (e: PointerEvent) => {
      if (!box.current?.contains(e.target as Node)) close();
    };
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close();
    };
    document.addEventListener('pointerdown', press);
    document.addEventListener('keydown', key);
    window.addEventListener('scroll', close, { capture: true, passive: true });
    window.addEventListener('resize', close);
    return () => {
      document.removeEventListener('pointerdown', press);
      document.removeEventListener('keydown', key);
      window.removeEventListener('scroll', close, { capture: true });
      window.removeEventListener('resize', close);
    };
  }, [open, close]);
  return box;
}

function RowMenu({ member, ...a }: { member: MemberInput } & Actions) {
  const [open, setOpen] = useState(false);
  const [place, setPlace] = useState<Record<string, string>>({});
  const box = useCloseOnOutside(open, () => setOpen(false));
  const toggle = () => {
    if (!open && box.current) {
      const rect = box.current.getBoundingClientRect();
      // Fixed to the window, because the table around it cuts off what hangs out.
      const right = `${document.documentElement.clientWidth - rect.right}px`;
      setPlace(
        window.innerHeight - rect.bottom < MENU_ROOM_PX
          ? { right, bottom: `${window.innerHeight - rect.top + 4}px` }
          : { right, top: `${rect.bottom + 4}px` },
      );
    }
    setOpen(!open);
  };
  const items = [
    { word: memberStr('edit', a.lang), run: () => a.onSelectMember(draftFromMember(member)) },
    {
      word: barText('copy', a.lang),
      run: () => a.onSelectMember({ ...draftFromMember(member), id: '', label: '' }),
    },
    { word: memberStr('remove', a.lang), run: () => a.onRemoveMember(member.id) },
  ];
  return (
    <div class={css.menu} ref={box}>
      <button
        type="button"
        class={css.menuToggle}
        aria-expanded={open}
        aria-label={`${studioText(ev3Ui.partActions, a.lang)} ${member.label}`}
        onClick={toggle}
      >
        <span aria-hidden="true">⋮</span>
      </button>
      {open && (
        <div class={css.menuList} style={place}>
          {items.map((item) => (
            <button
              key={item.word}
              type="button"
              disabled={a.busy}
              aria-label={`${item.word} ${member.label}`}
              onClick={() => {
                setOpen(false);
                item.run();
              }}
            >
              {item.word}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function PartRow({
  project,
  member,
  calcRow,
  ...a
}: { project: ConstructionProject | null; member: MemberInput; calcRow?: CalcRow } & Actions) {
  const sheets = drawingLinksForMember(project, member.id);
  return (
    <tr>
      <td class={css.name}>
        <strong>{member.label}</strong>
        <span>
          {memberTypeLabel(member.memberType, a.lang)} ({member.count.value})
        </span>
        {member.memberType === 'slab' && !member.mainBarsRunAlong && (
          <strong>{barText('confirm', a.lang)}</strong>
        )}
      </td>
      <td class={css.size}>{memberDimensionSummary(member).size}</td>
      <td class={css.number} data-unit="m³">
        {calcRow ? screenNumber(calcRow.totalConcreteVolumeM3, 3) : '–'}
      </td>
      <td class={css.number} data-unit="kg">
        {calcRow ? screenNumber(calcRow.totalRebarWeightKg) : '–'}
      </td>
      <td class={css.sheets}>
        {sheets.map((s) => (
          <button
            key={s.drawingId}
            type="button"
            class={evCss.chipBtn}
            onClick={() => a.onOpenDrawing(s.drawingId, member.id)}
          >
            <Icon name="file-text" />
            <span>{s.sheetNumber}</span>
          </button>
        ))}
      </td>
      <td class={css.actions}>
        <RowMenu member={member} {...a} />
      </td>
    </tr>
  );
}

export function SavedParts({
  project,
  revision,
  ...a
}: { project: ConstructionProject | null; revision: Revision | undefined } & Actions) {
  const members = revision?.members ?? [];
  const calc = new Map((revision?.calculationOutput?.members ?? []).map((c) => [c.memberId, c]));
  const title = memberStr('savedMembers', a.lang);
  return (
    <section class={evCss.cardPanel} aria-label={title}>
      <h3 class={evCss.panelHeading}>
        <CardIcon name="database" />
        {title}
      </h3>
      {!members.length ? (
        <p class={evCss.mutedNote}>{memberStr('noMembers', a.lang)}</p>
      ) : (
        <table class={css.table}>
          <thead>
            <tr>
              <th scope="col">{studioText(ev3Ui.partCol, a.lang)}</th>
              <th scope="col">{studioText(ev3Ui.sizeCol, a.lang)}</th>
              <th scope="col" class={css.number}>
                m³
              </th>
              <th scope="col" class={css.number}>
                kg
              </th>
              <th scope="col">{studioText(ev3Ui.openDrawingCol, a.lang)}</th>
              <th scope="col">
                <span class={css.srOnly}>{studioText(ev3Ui.partActions, a.lang)}</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {members.map((member) => (
              <PartRow
                key={member.id}
                project={project}
                member={member}
                calcRow={calc.get(member.id)}
                {...a}
              />
            ))}
          </tbody>
        </table>
      )}
      <p class={evCss.mutedNote}>{memberStr('review', a.lang)}</p>
    </section>
  );
}
