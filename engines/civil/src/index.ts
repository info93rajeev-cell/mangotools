import type { EngineModule } from '@mangotools/core';
import { messages } from './errors.ts';
import { brickworkQuantity } from './operations/brickwork-quantity/operation.ts';
import { brickworkQuantityV2 } from './operations/brickwork-quantity-v2/operation.ts';
import { buildingPartBoxes } from './operations/building-part-boxes/operation.ts';
import { concreteQuantity } from './operations/concrete-quantity/operation.ts';
import { concreteQuantityV2 } from './operations/concrete-quantity-v2/operation.ts';
import { constructionPlanner } from './operations/construction-planner/operation.ts';
import { constructionPlannerV2 } from './operations/construction-planner-v2/operation.ts';
import { drawingGridLayout } from './operations/drawing-grid-layout/operation.ts';
import { drawingPartTags } from './operations/drawing-part-tags/operation.ts';
import { drawingRooms } from './operations/drawing-rooms/operation.ts';
import { drawingSchedule } from './operations/drawing-schedule/operation.ts';
import { dxfEntities } from './operations/dxf-entities/operation.ts';
import { dxfPlan } from './operations/dxf-plan/operation.ts';
import { excavationVolume } from './operations/excavation-volume/operation.ts';
import { excavationVolumeV2 } from './operations/excavation-volume-v2/operation.ts';
import { paintQuantity } from './operations/paint-quantity/operation.ts';
import { paintQuantityV2 } from './operations/paint-quantity-v2/operation.ts';
import { plasterQuantity } from './operations/plaster-quantity/operation.ts';
import { plasterQuantityV2 } from './operations/plaster-quantity-v2/operation.ts';
import { roomParts } from './operations/room-parts/operation.ts';
import { tileQuantity } from './operations/tile-quantity/operation.ts';
import { tileQuantityV2 } from './operations/tile-quantity-v2/operation.ts';

export const engine: EngineModule = {
  engineId: 'civil',
  operations: [
    drawingGridLayout,
    buildingPartBoxes,
    drawingSchedule,
    drawingRooms,
    roomParts,
    dxfEntities,
    dxfPlan,
    drawingPartTags,
    concreteQuantity,
    concreteQuantityV2,
    constructionPlanner,
    constructionPlannerV2,
    excavationVolume,
    excavationVolumeV2,
    brickworkQuantity,
    brickworkQuantityV2,
    plasterQuantity,
    plasterQuantityV2,
    tileQuantity,
    tileQuantityV2,
    paintQuantity,
    paintQuantityV2,
  ],
  messages,
};

export * from './operations/construction-planner/project-diff.ts';

export {
  type ConstructionPlannerProvenance,
  constructionPlannerProvenance,
} from './operations/construction-planner/schema.ts';
export * from './operations/construction-planner/types.ts';
export type {
  Input as ConstructionPlannerV2Input,
  Output as ConstructionPlannerV2Output,
} from './operations/construction-planner-v2/schema.ts';
export {
  brickworkQuantity,
  brickworkQuantityV2,
  buildingPartBoxes,
  concreteQuantity,
  concreteQuantityV2,
  constructionPlanner,
  constructionPlannerV2,
  drawingGridLayout,
  drawingPartTags,
  drawingRooms,
  drawingSchedule,
  dxfEntities,
  dxfPlan,
  excavationVolume,
  excavationVolumeV2,
  paintQuantity,
  paintQuantityV2,
  plasterQuantity,
  plasterQuantityV2,
  roomParts,
  tileQuantity,
  tileQuantityV2,
};
