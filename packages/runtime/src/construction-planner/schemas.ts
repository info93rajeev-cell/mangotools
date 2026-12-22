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

export const projectRevisionSchema = z.object({
  plannerVersion: z.literal(2).optional(),
  memberQueries: z.record(z.string(), z.string().max(500)).optional(),
  revisionNumber: z.number().int().positive(),
  createdAt: z.string(),
  comment: z.string(),
  members: z.array(z.record(z.string(), z.unknown())),
  calculationOutput: z.record(z.string(), z.unknown()).optional(),
  provenance: constructionPlannerProvenance.optional(),
});

export const constructionProjectSchema = z.object({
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
