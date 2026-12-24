import type { BuildPartKind, ConstructionProject } from '@mangotools/runtime';
import type { PDFDocumentProxy } from 'pdfjs-dist';
import { useEffect, useState } from 'preact/hooks';
import {
  acceptProposalsIntoModel,
  extractPdfTextItems,
  findProposedParts,
  type ProposedPart,
} from './drawingPartTags.ts';
import { partTagText, partTagStrings as ps } from './drawingPartTagsStrings.ts';
import { fillSheet, sheetInfo } from './sheetSources.ts';
import type { SiteLanguage } from './site/siteStrings.ts';

export function useDrawingProposals(opts: {
  drawingId: string | undefined;
  sheetNumber: string | undefined;
  page: number;
  pdf: PDFDocumentProxy | null;
  imageUrl: string | null;
  lang: SiteLanguage;
  onUpdateProject?: (updater: (p: ConstructionProject) => ConstructionProject) => Promise<void>;
}) {
  const { drawingId, sheetNumber, page, pdf, imageUrl, lang, onUpdateProject } = opts;
  const [proposals, setProposals] = useState<ProposedPart[]>([]);
  const [statusMsg, setStatusMsg] = useState('');
  const [info, setInfo] = useState<ReturnType<typeof sheetInfo>>();
  const [finding, setFinding] = useState(false);
  const [level, setLevel] = useState<number[]>([]);

  useEffect(() => {
    setProposals([]);
    setStatusMsg('');
    setLevel([]);
  }, [drawingId, page]);

  const findParts = async () => {
    if (!drawingId) return;
    if (imageUrl && !pdf) {
      setProposals([]);
      setStatusMsg(partTagText(ps.noTextScanNotice, lang));
      return;
    }
    if (!pdf) return;
    setFinding(true);
    setStatusMsg(partTagText(ps.findingStatus, lang));
    try {
      const items = await extractPdfTextItems(pdf, page);
      setInfo(sheetInfo(items));
      const view = (await pdf.getPage(page)).getViewport({ scale: 1 });
      const res = await findProposedParts(items, drawingId, page, view, sheetNumber);
      setProposals(res.proposals);
      if (res.status === 'no-text') setStatusMsg(partTagText(ps.noTextScanNotice, lang));
      else if (res.status === 'none') setStatusMsg(partTagText(ps.noneFoundNotice, lang));
      else setStatusMsg('');
    } catch {
      setProposals([]);
      setStatusMsg(partTagText(ps.failedNotice, lang));
    } finally {
      setFinding(false);
    }
  };

  const commitAccepted = async (batch: ProposedPart[]) => {
    const floor = level.length ? level : batch.every((p) => p.kind === 'footing') ? -1 : null;
    if (floor === null) return setStatusMsg(partTagText(ps.chooseFloorFirst, lang));
    if (!batch.length || !onUpdateProject) return;
    const ids = new Set(batch.map((p) => p.id));
    try {
      await onUpdateProject((curr) => ({
        ...curr,
        drawings: fillSheet(curr, drawingId, info?.revision, info?.sheetNumber),
        buildModel: acceptProposalsIntoModel(curr.buildModel, batch, floor),
      }));
    } catch (error) {
      setStatusMsg(partTagText(error instanceof RangeError ? ps.tooMany : ps.saveFailed, lang));
      return;
    }
    setProposals((prev) => prev.filter((p) => !ids.has(p.id)));
    setStatusMsg(partTagText(ps.acceptedStatus, lang));
  };

  return {
    proposals,
    statusMsg,
    finding,
    level,
    setLevel,
    findParts,
    acceptOne: (prop: ProposedPart) => void commitAccepted([prop]),
    acceptKind: (kind: BuildPartKind) =>
      void commitAccepted(proposals.filter((p) => p.kind === kind)),
    removeOne: (id: string) => setProposals((prev) => prev.filter((p) => p.id !== id)),
    clearAll: () => {
      setProposals([]);
      setStatusMsg('');
    },
  };
}
