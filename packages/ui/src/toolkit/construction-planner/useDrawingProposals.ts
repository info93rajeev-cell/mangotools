import type { BuildPartKind, ConstructionProject } from '@mangotools/runtime';
import type { PDFDocumentProxy } from 'pdfjs-dist';
import { useEffect, useState } from 'preact/hooks';
import {
  acceptProposalsIntoModel,
  extractPdfTextItems,
  findProposedPartsFromText,
  type ProposedPart,
} from './drawingPartTags.ts';
import { partTagText, partTagStrings as ps } from './drawingPartTagsStrings.ts';
import type { SiteLanguage } from './site/siteStrings.ts';

export function useDrawingProposals(opts: {
  drawingId: string | undefined;
  page: number;
  pdf: PDFDocumentProxy | null;
  imageUrl: string | null;
  lang: SiteLanguage;
  onUpdateProject?: (updater: (p: ConstructionProject) => ConstructionProject) => Promise<void>;
}) {
  const { drawingId, page, pdf, imageUrl, lang, onUpdateProject } = opts;
  const [proposals, setProposals] = useState<ProposedPart[]>([]);
  const [statusMsg, setStatusMsg] = useState('');
  const [finding, setFinding] = useState(false);

  useEffect(() => {
    setProposals([]);
    setStatusMsg('');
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
      const res = findProposedPartsFromText(items, drawingId, page);
      setProposals(res.proposals);
      if (res.status === 'no-text') setStatusMsg(partTagText(ps.noTextScanNotice, lang));
      else if (res.status === 'none') setStatusMsg(partTagText(ps.noneFoundNotice, lang));
      else setStatusMsg('');
    } catch {
      setProposals([]);
      setStatusMsg(partTagText(ps.noTextScanNotice, lang));
    } finally {
      setFinding(false);
    }
  };

  const commitAccepted = async (batch: ProposedPart[]) => {
    if (!batch.length || !onUpdateProject) return;
    const ids = new Set(batch.map((p) => p.id));
    await onUpdateProject((curr) => ({
      ...curr,
      buildModel: acceptProposalsIntoModel(curr.buildModel, batch),
    }));
    setProposals((prev) => prev.filter((p) => !ids.has(p.id)));
    setStatusMsg(partTagText(ps.acceptedStatus, lang));
  };

  return {
    proposals,
    statusMsg,
    finding,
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
