/**
 * Zod validation schemas for Construction Project Planner storage and export files.
 */

import { constructionPlannerProvenance } from '@mangotools/engine-civil';
import { z } from 'zod';
import { buildModelSchema } from './build-part-schemas.ts';
import { memberLinksSchema } from './member-link-schemas.ts';
import { siteManagementSchema } from './site-schemas.ts';

export const CURRENT_SCHEMA_VERSION = 3;

export const projectOverviewSchema = z.object({
  location: z.string(),
  projectType: z.string(),
  floors: z.string(),
  sitePortion: z.string(),
  unitSystem: z.string(),
  concreteStandard: z.string(),
  rebarStandard: z.string(),
});

export const drawingReferenceSchema = z.object({
  category: z
    .enum(['unsorted', 'architectural', 'structural', 'section-elevation', 'member-details'])
    .optional(),
  sheetNumber: z.string().optional(),
  title: z.string().optional(),
  revision: z.string().optional(),
  status: z.enum(['Uploaded', 'Pending', 'Draft']).optional(),
  id: z.string(),
  fileName: z.string(),
  fileSizeBytes: z.number().nonnegative(),
  mimeType: z.string(),
  uploadedAt: z.string(),
});

export const drawingAttachmentSchema = drawingReferenceSchema.extend({
  base64Data: z.string().optional(),
});

const barCheck = z.strictObject({
  revisionNumber: z.int().positive(),
  memberId: z.string(),
  barMark: z.string(),
  name: z.string().trim().min(1).max(100),
  date: z.iso.date(),
  checked: z.literal(true),
  startMm: z.int().positive().optional(),
  endMm: z.int().positive().optional(),
});
const scheduleSource = z.strictObject({
  memberId: z.string(),
  drawingId: z.string(),
  page: z.int().positive(),
  sheetNumber: z.string(),
  revision: z.string().optional(),
  count: z.int().positive(),
  mark: z.string(),
});
export type BarCheck = z.infer<typeof barCheck>;
export type ScheduleSource = z.infer<typeof scheduleSource>;
export const projectRevisionSchema = z.object({
  plannerVersion: z.literal(2).optional(),
  scheduleSources: z.array(scheduleSource).optional(),
  memberQueries: z.record(z.string(), z.string().max(500)).optional(),
  revisionNumber: z.number().int().positive(),
  createdAt: z.string(),
  comment: z.string(),
  members: z.array(z.record(z.string(), z.unknown())),
  calculationOutput: z.record(z.string(), z.unknown()).optional(),
  provenance: constructionPlannerProvenance.optional(),
});

const sizeMm = z.int().positive().max(1000000);
const elevation = z.int().min(0).max(1000000);
const overrides = z.strictObject({
  floorTopMm: elevation.optional(),
  storeyHeightMm: sizeMm.optional(),
  beamTopMm: sizeMm.optional(),
});
export const sheetHeightsSchema = z
  .strictObject({
    plinthMm: elevation,
    typicalMm: sizeMm,
    depthMm: sizeMm,
    floors: z.record(z.string().regex(/^(?:[0-9]|[1-5][0-9]|60)$/), overrides),
  })
  .refine((h) => h.plinthMm + h.depthMm <= 1000000);
export type SheetHeights = z.infer<typeof sheetHeightsSchema>;

export const constructionProjectSchema = z.object({
  barChecks: z.array(barCheck).optional(),
  stockLengthMm: sizeMm.optional(),
  sheetHeights: sheetHeightsSchema.optional(),
  site: siteManagementSchema.optional(),
  memberLinks: memberLinksSchema.optional(),
  buildModel: buildModelSchema.optional(),
  overview: projectOverviewSchema.optional(),
  schemaVersion: z.number().int().positive(),
  version: z.number().int().positive().default(1),
  id: z.string(),
  name: z.string(),
  createdAt: z.string(),
  updatedAt: z.string(),
  currentRevisionNumber: z.number().int().positive(),
  revisions: z.array(projectRevisionSchema),
  drawings: z.array(drawingReferenceSchema),
});

export const projectExportBundleSchema = z.object({
  schemaVersion: z.number().int().positive(),
  exportedAt: z.string(),
  project: constructionProjectSchema.extend({
    drawings: z.array(drawingAttachmentSchema),
  }),
});
