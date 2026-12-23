import type { ConstructionProject, ProjectRevision, SavedBar } from '@mangotools/runtime';
import { barText, dimsHindi, groupsHindi } from './barStrings.ts';
import { memberDimensionSummary } from './drawingLinkHelpers.ts';
import { drawingLinksForMember } from './memberPreviewHelper.ts';
import { formatBbsValue } from './quantityFormat.ts';
import { cuttingMethodName, shapeDimensionLabel } from './reportLabels.ts';
import { reportStrings } from './reportStrings.ts';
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

/**
 * A straight beam or column bar with no end extension and no lap is measured between faces only.
 * Cut to that length it cannot pass into the support, so it is never offered as ready to cut.
 */
export function notForCutting(item: SavedBar): boolean {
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
  if (notForCutting(item)) notes.push(barText('notForCutting', lang));
  if (item.lap)
    notes.push(
      barText('lapCount', lang) + ' ' + item.lap.count + ' × ' + item.lap.lengthMm + ' mm',
    );
  else if (item.memberType === 'beam' || item.memberType === 'column') {
    const extension = Number(d.leg ?? d.extension) > 0;
    notes.push(barText(extension ? 'noLap' : 'excluded', lang));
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
    memberStr('clearCoverMm', lang) + ' ' + m.clearCoverMm.value,
  ];
  if (m.memberType === 'slab')
    labels.push(
      m.mainBarsRunAlong
        ? barText('direction', lang) + ' ' + barText(m.mainBarsRunAlong, lang)
        : barText('confirm', lang),
    );
  if (m.memberType === 'beam' || m.memberType === 'column') {
    const angle = m.memberType === 'beam' ? m.stirrupHookAngle : m.tieHookAngle;
    labels.push(barText('hookAngle', lang) + ' ' + angle.value + '°');
    if (m.cuttingMethod.value === 'is2502-method-a') labels.push(barText('hook', lang));
  }
  const sheets = drawingLinksForMember(project, id).map((s) => {
    const rev = project.drawings.find((d) => d.id === s.drawingId)?.revision;
    return s.sheetNumber + ' / ' + (rev || barText('noRevision', lang));
  });
  labels.push(sheets.join(', ') || barText('noDrawing', lang));
  const query = rev.memberQueries?.[id];
  if (query) labels.push(barText('query', lang) + ' — ' + query);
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
  if (
    lang === 'hi' &&
    key === 'description' &&
    item.group &&
    Object.hasOwn(groupsHindi, item.group)
  )
    return groupsHindi[item.group];
  return formatBbsValue(key, value);
}
export function dimLabel(key: string, lang: SiteLanguage) {
  return lang === 'hi' && Object.hasOwn(dimsHindi, key)
    ? dimsHindi[key] + ' (mm)'
    : shapeDimensionLabel(key);
}
