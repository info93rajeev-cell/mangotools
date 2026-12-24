/**
 * Types and interfaces for Construction Project Planner storage, drawings,
 * revisions, and export/import lifecycle.
 */

import type {
  ConstructionMemberInput,
  ConstructionPlannerEngineOutput,
  ConstructionPlannerProvenance,
  ConstructionPlannerV2Input,
  ConstructionPlannerV2Output,
} from '@mangotools/engine-civil';
import type { BuildModel } from './build-part-types.ts';
import type { MemberSiteLink } from './member-link-types.ts';
import type { SiteManagement } from './site-types.ts';

export interface ProjectOverview {
  location: string;
  projectType: string;
  floors: string;
  sitePortion: string;
  unitSystem: string;
  concreteStandard: string;
  rebarStandard: string;
}

export interface DrawingReference {
  category?: 'unsorted' | 'architectural' | 'structural' | 'section-elevation' | 'member-details';
  sheetNumber?: string;
  title?: string;
  revision?: string;
  status?: 'Uploaded' | 'Pending' | 'Draft';
  id: string; // sheetId
  fileName: string;
  fileSizeBytes: number;
  mimeType: string;
  uploadedAt: string;
}

export interface DrawingAttachment extends DrawingReference {
  base64Data?: string; // used only inside the export bundle
}

export interface DrawingBinaryRecord {
  projectId: string;
  drawingId: string;
  data: Blob | ArrayBuffer;
}

type V2Member = ConstructionPlannerV2Input['members'][number];
export type SavedMember = ConstructionMemberInput & {
  mainBarsRunAlong?: 'length' | 'width';
  hangerEnds?: 'straight' | 'l-both' | 'u-both';
  laps?: V2Member['laps'];
  dowels?: Extract<V2Member, { memberType: 'column' }>['dowels'];
};
export type SavedBar = ConstructionPlannerEngineOutput['bbsItems'][number] &
  Partial<Pick<ConstructionPlannerV2Output['bbsItems'][number], 'group' | 'lap' | 'endCondition'>>;
export interface ProjectRevision {
  plannerVersion?: 2;
  scheduleSources?: import('./schemas.ts').ScheduleSource[];
  memberQueries?: Record<string, string>;
  revisionNumber: number;
  createdAt: string;
  comment: string;
  members: SavedMember[];
  calculationOutput?: ConstructionPlannerEngineOutput & { bbsItems: SavedBar[] };
  provenance?: ConstructionPlannerProvenance;
}

export interface ConstructionProject {
  /** Absent until the user starts site management. */
  site?: SiteManagement;
  /** Where each member is drawn, its stage and the pieces done. Kept outside revisions. */
  memberLinks?: MemberSiteLink[];
  stockLengthMm?: number;
  barChecks?: import('./schemas.ts').BarCheck[];
  sheetHeights?: import('./schemas.ts').SheetHeights;
  buildModel?: BuildModel;
  overview?: ProjectOverview;
  schemaVersion: number;
  version: number;
  id: string;
  name: string;
  createdAt: string;
  updatedAt: string;
  currentRevisionNumber: number;
  revisions: ProjectRevision[];
  drawings: DrawingReference[];
}

export interface ConstructionProjectSummary {
  id: string;
  name: string;
  createdAt: string;
  updatedAt: string;
  currentRevisionNumber: number;
  version: number;
  memberCount: number;
  drawingCount: number;
}

export interface ProjectExportBundle {
  schemaVersion: number;
  exportedAt: string;
  project: ConstructionProject & {
    drawings: DrawingAttachment[];
  };
}

export interface ExportProjectOptions {
  includeDrawings?: boolean;
  drawingBinaries?: Map<string, Blob | ArrayBuffer> | Record<string, Blob | ArrayBuffer>;
}

export interface ImportProjectOptions {
  existingProjectIds?: Iterable<string>;
  onConflict?: 'conflict' | 'replace' | 'copy';
}

export type ImportProjectResult =
  | {
      status: 'success';
      action: 'created' | 'replaced' | 'copied';
      project: ConstructionProject;
      drawingBinaries?: Map<string, ArrayBuffer>;
    }
  | {
      status: 'conflict';
      existingProjectId: string;
      existingProjectName: string;
      importedProject: ConstructionProject;
    };

export interface ProjectStore {
  readonly isAvailable: boolean;
  readonly unavailableReason?: string;
  getProject(id: string): Promise<ConstructionProject | null>;
  listProjects(): Promise<ConstructionProjectSummary[]>;
  saveProject(project: ConstructionProject, drawings?: Map<string, ArrayBuffer>): Promise<void>;
  deleteProject(id: string): Promise<boolean>;
  saveDrawing(projectId: string, drawingId: string, data: Blob | ArrayBuffer): Promise<void>;
  getDrawing(projectId: string, drawingId: string): Promise<Blob | ArrayBuffer | null>;
  deleteDrawing(projectId: string, drawingId: string): Promise<boolean>;
  restoreProject(
    project: ConstructionProject,
    drawings: Map<string, ArrayBuffer>,
    replace: boolean,
  ): Promise<void>;
  close(): void;
}
