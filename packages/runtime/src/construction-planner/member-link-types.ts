/** Links one calculated member to its place on a drawing, its build stage and the work done on site. */

/** Marked area as fractions (0–1) of the page, so it survives zoom and screen size. */
export interface DrawingMark {
  drawingId: string;
  page: number;
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface MemberDoneEntry {
  id: string;
  date: string;
  /** Pieces finished on that date, out of the member's identical count. */
  count: number;
}

export interface MemberSiteLink {
  /** Member id, stable across revisions. */
  memberId: string;
  /** More than one when a member appears on a plan and on a detail sheet. */
  marks: DrawingMark[];
  /** Site stage id, for example "columns@0". */
  stageId?: string;
  /** Totals are never stored; the engine adds these entries. */
  done: MemberDoneEntry[];
}
