import type { ConstructionProject, ProjectRevision } from '@mangotools/runtime';
import { currentRevision } from './projectModel.ts';
import { scheduleText } from './scheduleStrings.ts';
import type { SiteLanguage } from './site/siteStrings.ts';

export type Source = NonNullable<ProjectRevision['scheduleSources']>[number];
export function sheetInfo(items: { text: string }[]) {
  const unique = (pattern: RegExp) => {
    const hits = new Set(items.map((i) => pattern.exec(i.text.trim())?.[1]).filter(Boolean));
    return hits.size === 1 ? [...hits][0] : undefined;
  };
  return {
    revision: unique(/^rev(?:ision)?[.\s:-]+([a-z0-9.-]{1,16})$/i),
    sheetNumber: unique(/^(S-\d{1,4}[a-z]?)$/i),
  };
}
export function fillSheet(
  project: ConstructionProject,
  id?: string,
  revision?: string,
  sheetNumber?: string,
) {
  return project.drawings.map((d) =>
    d.id === id
      ? { ...d, revision: d.revision || revision, sheetNumber: d.sheetNumber || sheetNumber }
      : d,
  );
}
const normal = (label: string) => label.trim().toUpperCase().replace(/[ -]/g, '');
function modelMarks(project: ConstructionProject, rev: ProjectRevision, id: string) {
  const member = rev.members.find((m) => m.id === id);
  if (!member) return [];
  const unique = rev.members.filter((m) => normal(m.label) === normal(member.label)).length === 1;
  return (project.buildModel?.parts ?? []).flatMap((p) => {
    if (!p.confirmed || !p.source) return [];
    if (p.memberId) return p.memberId === id ? [p.source] : [];
    if (!unique || member.memberType !== p.kind || normal(member.label) !== normal(p.mark))
      return [];
    const other = rev.scheduleSources?.some(
      (s) =>
        s.drawingId === p.source?.drawingId &&
        s.page === p.source?.page &&
        normal(s.mark) === normal(p.mark) &&
        s.memberId !== id,
    );
    return other ? [] : [p.source];
  });
}
export function memberSheets(project: ConstructionProject, rev: ProjectRevision, id: string) {
  const saved = rev.scheduleSources?.filter((s) => s.memberId === id) ?? [];
  const marks = [
    ...(project.memberLinks?.find((l) => l.memberId === id)?.marks ?? []),
    ...modelMarks(project, rev, id),
  ];
  const pages = new Map<
    string,
    { drawingId: string; page: number; count?: number; sheetNumber?: string; revision?: string }
  >();
  for (const s of [...marks, ...saved]) pages.set(`${s.drawingId}/${s.page}`, s);
  return [...pages.values()].map((s) => {
    const d = project.drawings.find((d) => d.id === s.drawingId);
    return {
      ...s,
      sheetNumber: s.sheetNumber || d?.sheetNumber || s.drawingId,
      revision: s.count ? s.revision : d?.revision,
    };
  });
}
export function sourceNotes(
  project: ConstructionProject,
  rev: ProjectRevision,
  id: string,
  lang: SiteLanguage,
) {
  const t = (k: string) => scheduleText(k, lang);
  const kind = rev.members.find((m) => m.id === id)?.memberType;
  return memberSheets(project, rev, id)
    .map((s) => {
      if (!s.count)
        return `${[s.sheetNumber, s.revision || t('noRev')].join(' / ')} · ${t('page')} ${s.page}`;
      const label = [
        s.sheetNumber,
        s.revision ? `Rev ${s.revision}` : t('noRev'),
        `${t('page')} ${s.page}`,
      ];
      if (s.count && kind) label.push(`${t(kind)} ${t('schedule')} × ${s.count}`);
      return label.join(', ');
    })
    .join(' · ');
}
export function extraMarks(project: ConstructionProject, drawingId: string) {
  const rev = currentRevision(project);
  const markers = new Set<string>();
  for (const s of rev?.scheduleSources ?? [])
    if (s.drawingId === drawingId) markers.add(`${s.page}/${normal(s.mark)}`);
  for (const p of project.buildModel?.parts ?? [])
    if (p.confirmed && p.source?.drawingId === drawingId)
      markers.add(`${p.source.page}/${normal(p.mark)}`);
  return markers.size;
}
