/** Living model: every buildable part of the house, where it is, and its dated history (CP-17). */
import type { DrawingMark } from './member-link-types.ts';

/** Steps of each part kind, in the only order they can be recorded. */
export const BUILD_PART_STEPS = {
  footing: ['bars-formwork', 'cast', 'cured'],
  column: ['bars-formwork', 'cast', 'cured'],
  beam: ['bars-formwork', 'cast', 'cured'],
  slab: ['formwork', 'bars', 'cast', 'deshuttered'],
  wall: ['masonry', 'plaster', 'paint'],
  floor: ['base', 'tile'],
  door: ['frame', 'shutter'],
  window: ['frame', 'shutter'],
  'light-circuit': ['conduit', 'wire', 'fittings-test'],
  'power-circuit': ['conduit', 'wire', 'fittings-test'],
  'ac-circuit': ['conduit', 'wire', 'fittings-test'],
  'distribution-board': ['conduit', 'wire', 'fittings-test'],
  earthing: ['pit', 'connected', 'fittings-test'],
  'cold-water': ['pipe', 'pressure-test', 'fixtures'],
  'hot-water': ['pipe', 'pressure-test', 'fixtures'],
  waste: ['pipe', 'pressure-test', 'fixtures'],
  soil: ['pipe', 'pressure-test', 'fixtures'],
  vent: ['pipe', 'pressure-test'],
  rainwater: ['pipe', 'pressure-test'],
  tank: ['base', 'placed', 'connected'],
  sump: ['base', 'placed', 'connected'],
  pump: ['placed', 'connected'],
  chamber: ['base', 'pressure-test'],
  'sewer-line': ['pipe', 'pressure-test'],
  'septic-tank': ['base', 'pressure-test', 'connected'],
} as const;

export type BuildPartKind = keyof typeof BUILD_PART_STEPS;

export type BuildTrade = 'structure' | 'finishes' | 'openings' | 'electrical' | 'plumbing';

export const BUILD_PART_TRADE: Readonly<Record<BuildPartKind, BuildTrade>> = {
  footing: 'structure',
  column: 'structure',
  beam: 'structure',
  slab: 'structure',
  wall: 'finishes',
  floor: 'finishes',
  door: 'openings',
  window: 'openings',
  'light-circuit': 'electrical',
  'power-circuit': 'electrical',
  'ac-circuit': 'electrical',
  'distribution-board': 'electrical',
  earthing: 'electrical',
  'cold-water': 'plumbing',
  'hot-water': 'plumbing',
  waste: 'plumbing',
  soil: 'plumbing',
  vent: 'plumbing',
  rainwater: 'plumbing',
  tank: 'plumbing',
  sump: 'plumbing',
  pump: 'plumbing',
  chamber: 'plumbing',
  'sewer-line': 'plumbing',
  'septic-tank': 'plumbing',
};

/** Whole millimetres from the plan's grid origin; z is height above plinth level. */
export interface BuildBox {
  x: number;
  y: number;
  z: number;
  dx: number;
  dy: number;
  dz: number;
}

export interface BuildRoom {
  nameHi?: string;
  id: string;
  name: string;
  /** -1 foundation, 0 ground, 1 first floor and so on. */
  level: number;
  box?: BuildBox;
}

/** What a passed leak or electrical test read. A failed test is saved as a fault, never as a step. */
export interface PartTestResult {
  /** kg/cm², from the pipe maker's sheet or the engineer. */
  pressure?: string;
  minutes?: string;
  /** Insulation resistance in MΩ. */
  insulation?: string;
  /** Earth resistance in Ω. */
  earthOhm?: string;
  earthJoined?: true;
  rccbTripped?: true;
}

export interface BuildPartLogEntry {
  /** Set on leak and electrical test steps recorded since tests ask for a result. */
  test?: PartTestResult;
  /** Local JPEG pixels only. Omit from backups without attachments. */
  photos?: string[];
  id: string;
  /** Index into the kind's steps. Entries are stored in step order with no gaps. */
  step: number;
  date: string;
  by?: string;
  note?: string;
  /** Set when the engineer allowed this step although an order guard was open. */
  allowedBy?: { name: string; reason: string };
}

export interface BuildPart {
  dxfDrawingId?: string;
  id: string;
  /** Mark on the drawing, for example "B2", or a short name for parts without one. */
  mark: string;
  kind: BuildPartKind;
  level: number;
  roomIds: string[];
  /** Calculated member with the same mark: sizes, bars and quantities come from there. */
  memberId?: string;
  source?: DrawingMark;
  /** Empty until positions are known; the part then shows in lists and on the drawing only. */
  /** Display only. Never measure or estimate from these boxes. */
  schematic?: true;
  boxes: BuildBox[];
  /** False for anything proposed by software until a person accepts it. */
  confirmed: boolean;
  /** Entered facts, for example { wire: "2.5 mm²", breaker: "16 A" }. */
  facts?: Record<string, string>;
  /** Next step is planned for this date ("do tomorrow"). */
  plannedFor?: string;
  log: BuildPartLogEntry[];
}

export type PartFaultStatus = 'open' | 'fixed' | 'closed';
export type PartFaultAction = 'opened' | 'fixed' | 'closed' | 'reopened';

export interface PartFaultEvent {
  id: string;
  action: PartFaultAction;
  date: string;
  by?: string;
  note?: string;
}

export interface PartFault {
  id: string;
  partId: string;
  roomId?: string;
  description: string;
  assignee?: string;
  dueDate?: string;
  /** Local JPEG pixels only. Omit from backups without attachments. */
  photos?: string[];
  status: PartFaultStatus;
  history: PartFaultEvent[];
}

export interface BuildModel {
  rooms: BuildRoom[];
  parts: BuildPart[];
  /** True for a house without columns, where the walls are built before the slab. */
  wallsCarrySlab?: boolean;
  /** Where the pipes come down in the picture: front left, front right, back left, back right. */
  pipeCorner?: 0 | 1 | 2 | 3;
  /** Optional so older projects and backups without faults continue to open. */
  faults?: PartFault[];
}
