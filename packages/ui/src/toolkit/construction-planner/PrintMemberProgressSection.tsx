import type { ConstructionProject } from '@mangotools/runtime';
import { useEffect, useState } from 'preact/hooks';
import {
  defaultStageForMember,
  memberProgressInfo,
  stageTitleForId,
} from './drawingLinkHelpers.ts';
import { type MemberProgressResult, runMemberProgress } from './memberProgressAdapter.ts';
import css from './printReport.module.css';
import { currentRevision } from './projectModel.ts';
import { ev4Strings } from './site/engineerStageStrings.ts';
import type { SiteLanguage } from './site/siteStrings.ts';

function sheetNumbersForMember(project: ConstructionProject, memberId: string): string {
  const link = (project.memberLinks ?? []).find((l) => l.memberId === memberId);
  if (!link?.marks.length) return '—';
  const ids = [...new Set(link.marks.map((m) => m.drawingId))];
  const names = ids.map((id) => project.drawings.find((d) => d.id === id)?.sheetNumber ?? id);
  return names.join(', ') || '—';
}

export function PrintMemberProgressSection({
  project,
  lang,
}: {
  project: ConstructionProject;
  lang: SiteLanguage;
}) {
  const [progress, setProgress] = useState<MemberProgressResult>({
    available: false,
    uncalculatedMemberIds: [],
  });

  useEffect(() => {
    let alive = true;
    void runMemberProgress(project).then((res) => {
      if (alive) setProgress(res);
    });
    return () => {
      alive = false;
    };
  }, [project]);

  const members = currentRevision(project)?.members ?? [];
  const stages = project.site?.stages ?? [];
  const links = project.memberLinks ?? [];
  if (members.length === 0) return null;

  return (
    <div
      class={css.paper}
      data-construction-report=""
      data-print-member-progress=""
      aria-hidden="true"
    >
      <h2>{ev4Strings.printMarksTitle[lang]}</h2>
      <table>
        <thead>
          <tr>
            {[
              ev4Strings.printMarksColMember[lang],
              ev4Strings.printMarksColSheets[lang],
              ev4Strings.printMarksColStage[lang],
              ev4Strings.printMarksColDone[lang],
              ev4Strings.printMarksColRem[lang],
            ].map((label) => (
              <th key={label}>{label}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {members.map((member) => {
            const link = links.find((l) => l.memberId === member.id);
            const stageId = link?.stageId ?? defaultStageForMember(member.memberType);
            const info = memberProgressInfo(member, link, progress);
            const calc = progress.available
              ? progress.output.members.find((m) => m.memberId === member.id)
              : undefined;
            const rem = calc ? `${calc.concreteRemainingM3} m³ / ${calc.steelRemainingKg} kg` : '—';
            return (
              <tr key={member.id}>
                <td>{member.label}</td>
                <td>{sheetNumbersForMember(project, member.id)}</td>
                <td>{stageTitleForId(stages, stageId, lang) ?? stageId}</td>
                <td>
                  {info.done}/{info.count}
                </td>
                <td>{rem}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
