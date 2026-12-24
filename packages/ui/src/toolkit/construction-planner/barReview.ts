import type { ConstructionProject, ProjectRevision, SavedBar } from '@mangotools/runtime';
import { barText, descriptionGroups, dimsHindi, groupsHindi } from './barStrings.ts';
import { cutText } from './cutStrings.ts';
import { memberDimensionSummary } from './drawingLinkHelpers.ts';
import { formatBbsValue } from './quantityFormat.ts';
import { cuttingMethodName, shapeDimensionLabel } from './reportLabels.ts';
import { reportStrings } from './reportStrings.ts';
import { sourceNotes } from './sheetSources.ts';
import { memberStr, reportStr } from './site/engineerStudioStrings.ts';
import type { SiteLanguage } from './site/siteStrings.ts';

export type Shape = SavedBar['shapeDetails']['shapeType'];
export function displayedShape({ shapeType, dimensionsMm: d }: SavedBar['shapeDetails']): Shape {
  if (shapeType === 'straight' && Number(d.bendAllowanceB) > 0) return 'l-shape';
  return shapeType;
}

export function legs(shape: Shape, d: Record<string, string>, end?: SavedBar['endCondition']) {
  const span = d.span ?? d.length;
  if (shape === 'closed-tie')
    return { a: d.A_inside ?? d.b_out, b: d.E_inside ?? d.a_out, c: d.hook };
  if (shape === 'straight') return { a: span };
  if (end === 'u') return { a: span, b: d.leg };
  if (shape === 'l-shape') return { a: span, b: d.extension ?? d.leg };
  return { a: d.leg, b: span, c: d.leg };
}

/** Geometry only. Cutting status always comes from cutReview. */
export function faceSpanOnly(item: SavedBar): boolean {
  if (item.memberType !== 'beam' && item.memberType !== 'column') return false;
  if (item.lap || item.shapeDetails.shapeType === 'closed-tie') return false;
  const { leg, extension } = item.shapeDetails.dimensionsMm;
  return !(Number(leg ?? extension) > 0);
}

export function rowNotes(item: SavedBar, lang: SiteLanguage = 'en') {
  const d = item.shapeDetails.dimensionsMm;
  const notes: string[] = [];
  if (item.endCondition === 'l-both' || item.endCondition === 'u-both')
    notes.push(barText(item.endCondition, lang));
  if (item.shapeDetails.shapeType === 'closed-tie')
    return Number(d.hook) > 0 ? barText('legCheck', lang) : cutText('hook', lang);
  if (item.lap)
    notes.push(`${barText('lapCount', lang)} ${item.lap.count} × ${item.lap.lengthMm} mm`);
  else if (item.memberType === 'beam' || item.memberType === 'column') {
    notes.push(barText(faceSpanOnly(item) ? 'excluded' : 'noLap', lang));
  }
  if (d.bendAllowanceB || d.A_inside) notes.push(barText('legCheck', lang));
  return notes.join(' · ');
}

export function memberNotes(
  project: ConstructionProject,
  rev: ProjectRevision,
  id: string,
  lang: SiteLanguage = 'en',
) {
  const m = rev.members.find((x) => x.id === id);
  if (!m) return '';
  const labels = [
    memberDimensionSummary(m).size,
    `${memberStr('clearCoverMm', lang)} ${m.clearCoverMm.value}`,
  ];
  if (m.memberType === 'slab')
    labels.push(
      m.mainBarsRunAlong
        ? `${barText('direction', lang)} ${barText(m.mainBarsRunAlong, lang)}`
        : barText('confirm', lang),
    );
  if (m.memberType === 'beam' || m.memberType === 'column') {
    const angle = m.memberType === 'beam' ? m.stirrupHookAngle : m.tieHookAngle;
    labels.push(`${barText('hookAngle', lang)} ${angle.value}°`);
    if (m.cuttingMethod.value === 'is2502-method-a') labels.push(barText('hook', lang));
  }
  labels.push(sourceNotes(project, rev, id, lang) || barText('noDrawing', lang));
  const query = rev.memberQueries?.[id];
  if (query) labels.push(`${barText('query', lang)} — ${query}`);
  return labels.join(' · ');
}

export function header(label: string, lang: SiteLanguage) {
  const key = Object.keys(reportStrings).find(
    (k) => reportStrings[k as keyof typeof reportStrings] === label,
  );
  return key ? reportStr(key as Parameters<typeof reportStr>[0], lang) : label;
}
export function fieldValue(item: SavedBar, key: keyof SavedBar, lang: SiteLanguage) {
  const value = String(item[key]);
  if (key === 'cuttingMethodLabel')
    return lang === 'hi'
      ? cuttingMethodName(value).replace('Site Practice Deductions', barText('methodB', lang))
      : cuttingMethodName(value);
  if (lang === 'hi' && key === 'memberType') return memberStr(item.memberType, lang);
  const group = item.group ?? descriptionGroups[item.description];
  if (lang === 'hi' && key === 'description' && Object.hasOwn(groupsHindi, group))
    return groupsHindi[group];
  return formatBbsValue(key, value);
}
export function dimLabel(key: string, lang: SiteLanguage) {
  return lang === 'hi' && Object.hasOwn(dimsHindi, key)
    ? `${dimsHindi[key]} (mm)`
    : shapeDimensionLabel(key);
}
