import type { ConstructionProject } from './types.ts';
/** Stage copied file bytes before any project mutation. */
export function drawingWrites(project: ConstructionProject, drawings?: Map<string, ArrayBuffer>) {
  return Array.from(drawings ?? [], ([id, bytes]): [string, ArrayBuffer] => {
    if (!project.drawings.some((drawing) => drawing.id === id))
      throw new Error('Cannot save drawing bytes without a matching project drawing reference.');
    return [id, bytes.slice(0)];
  });
}
