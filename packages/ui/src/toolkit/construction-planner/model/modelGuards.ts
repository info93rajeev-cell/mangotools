/** Local order-guard rules (CP-17). Swaps to Codex's estimate.site.part-guards@1 later. */
import { BUILD_PART_TRADE, type BuildPart, type SiteStage } from '@mangotools/runtime';
import type { SiteLanguage } from '../site/siteStrings.ts';

export interface PartGuardResult {
  blocked: boolean;
  message: string;
  /** True when even an engineer cannot override (slab prop removal, #473). */
  hardLock: boolean;
}

const CLEAR: PartGuardResult = { blocked: false, message: '', hardLock: false };

function sharesRoom(a: BuildPart, b: BuildPart): boolean {
  return a.level === b.level && a.roomIds.some((r) => b.roomIds.includes(r));
}

function formatMarks(parts: BuildPart[], lang: SiteLanguage): string {
  const head = parts
    .slice(0, 3)
    .map((p) => p.mark)
    .join(', ');
  if (parts.length <= 3) return head;
  const more = parts.length - 3;
  return lang === 'hi' ? `${head} और ${more}` : `${head} +${more} more`;
}

function guardWallMasonry(part: BuildPart, all: BuildPart[], lang: SiteLanguage): PartGuardResult {
  const pendingSlab = all.filter(
    (q) => q.kind === 'slab' && sharesRoom(part, q) && q.log.length < 4,
  );
  if (!pendingSlab.length) return CLEAR;
  return {
    blocked: true,
    hardLock: false,
    message:
      lang === 'hi'
        ? 'चिनाई से पहले छत की ढलाई और बल्ली खुलना बाकी है'
        : 'Wait until the slab above is cast and deshuttered before masonry.',
  };
}

function guardWallPlaster(part: BuildPart, all: BuildPart[], lang: SiteLanguage): PartGuardResult {
  const pending = all.filter((q) => {
    if (!sharesRoom(part, q)) return false;
    const trade = BUILD_PART_TRADE[q.kind];
    if (trade === 'electrical') return q.log.length < 1;
    if (trade === 'plumbing') return q.log.length < 2;
    return false;
  });
  if (!pending.length) return CLEAR;
  const list = formatMarks(pending, lang);
  return {
    blocked: true,
    hardLock: false,
    message:
      lang === 'hi'
        ? `प्लास्टर से पहले बाकी: ${list}`
        : `Finish conduits and pipe tests before plaster: ${list}`,
  };
}

function guardFloorBase(part: BuildPart, all: BuildPart[], lang: SiteLanguage): PartGuardResult {
  const pending = all.filter(
    (q) => BUILD_PART_TRADE[q.kind] === 'plumbing' && sharesRoom(part, q) && q.log.length < 2,
  );
  if (!pending.length) return CLEAR;
  const list = formatMarks(pending, lang);
  return {
    blocked: true,
    hardLock: false,
    message:
      lang === 'hi'
        ? `फ़र्श से पहले पाइप का प्रेशर टेस्ट बाकी: ${list}`
        : `Complete plumbing pressure tests before floor base: ${list}`,
  };
}

function guardStructureAboveCols(
  part: BuildPart,
  all: BuildPart[],
  lang: SiteLanguage,
): PartGuardResult {
  const pending = all.filter((q) => q.kind === 'column' && sharesRoom(part, q) && q.log.length < 2);
  if (!pending.length) return CLEAR;
  const list = formatMarks(pending, lang);
  return {
    blocked: true,
    hardLock: false,
    message: lang === 'hi' ? `पहले कॉलम ढलने बाकी हैं: ${list}` : `Columns must be cast first: ${list}`,
  };
}

/** Props come down only through the site stage, which checks the wait, the slab above and the name. */
function guardPropRemoval(
  part: BuildPart,
  siteStages: readonly SiteStage[],
  lang: SiteLanguage,
): PartGuardResult {
  const stage = siteStages.find((item) => item.id === `prop-removal@${part.level}`);
  if (stage?.status === 'done') return CLEAR;
  return {
    blocked: true,
    hardLock: true,
    message:
      lang === 'hi'
        ? 'पहले “काम” में इस मंज़िल का “छत की बल्ली खोलना” चरण इंजीनियर की जाँच के साथ पूरा करें'
        : 'First finish this floor’s prop removal stage under Work, with the engineer’s check',
  };
}

export function evaluatePartGuard(
  part: BuildPart,
  allParts: BuildPart[],
  lang: SiteLanguage,
  siteStages: readonly SiteStage[] = [],
): PartGuardResult {
  const nextStep = part.log.length;
  if (part.kind === 'slab' && nextStep === 3) {
    return guardPropRemoval(part, siteStages, lang);
  }
  if (part.kind === 'wall' && nextStep === 0) return guardWallMasonry(part, allParts, lang);
  if (part.kind === 'wall' && nextStep === 1) return guardWallPlaster(part, allParts, lang);
  if (part.kind === 'floor' && nextStep === 0) return guardFloorBase(part, allParts, lang);
  if ((part.kind === 'beam' || part.kind === 'slab') && nextStep === 0) {
    return guardStructureAboveCols(part, allParts, lang);
  }
  return CLEAR;
}
