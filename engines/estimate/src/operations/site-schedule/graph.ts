import type { Item } from './schema.ts';
import { type Dependency, stages } from './template.ts';

interface Edge {
  id: string;
  wait: number;
}
export interface Node {
  item: Item;
  edges: Edge[];
  days: number;
}

function ids({ stage, at }: Dependency, floor: number, storeys: number): string[] {
  switch (at) {
    case 'once':
      return [stage];
    case 'below':
      return floor === 0 ? [] : [`${stage}@${floor - 1}`];
    case 'all':
      return Array.from({ length: storeys }, (_, i) => `${stage}@${i}`);
    case 'same':
      return [`${stage}@${floor}`];
    case 'top':
      return [`${stage}@${storeys - 1}`];
  }
}

/** The template as this plan uses it: an older plan has no wiring stage and none of its order. */
function template(tradePlan: boolean) {
  return stages
    .filter((stage) => tradePlan || !stage.tradePlan)
    .map((stage) => ({
      ...stage,
      after: stage.after.filter((dep) => tradePlan || !dep.tradePlan),
      hold: stage.hold === 'trade-plan' ? tradePlan : stage.hold,
    }));
}

export function expand(storeys: number, tradePlan = false) {
  const nodes = new Map<string, Node>();
  for (const stage of template(tradePlan)) {
    const repeated = stage.each === 'floor';
    for (let floor = 0; floor < (repeated ? storeys : 1); floor++) {
      const id = repeated ? `${stage.id}@${floor}` : stage.id;
      const edges = stage.after.flatMap((dep) =>
        ids(dep, floor, storeys).map((key) => ({ id: key, wait: dep.wait })),
      );
      const item = {
        id,
        templateId: stage.id,
        ...(repeated ? { floor } : {}),
        phase: stage.phase,
        hold: stage.hold,
        baselineStart: 0,
        baselineFinish: 0,
        forecastStart: 0,
        forecastFinish: 0,
        waitingFor: [],
        critical: false,
      };
      nodes.set(id, { item, edges, days: stage.days });
    }
  }
  return nodes;
}

// The props of a new slab stand on the slab below, so that slab must stay propped too.
export function keepPropsForSlabAbove(nodes: Map<string, Node>, storeys: number) {
  for (let floor = 0; floor < storeys - 1; floor++) {
    const edges = nodes.get(`prop-removal@${floor}`)?.edges;
    const ownWait = edges?.find((edge) => edge.id === `slab-concrete@${floor}`)?.wait;
    if (ownWait !== undefined) edges?.push({ id: `slab-concrete@${floor + 1}`, wait: ownWait });
  }
}

// Columns on upper floors depend on the slab below, which occurs later in the template.
export function ordered(nodes: Map<string, Node>) {
  const result = new Set<Node>();
  function visit(node: Node) {
    if (result.has(node)) return;
    for (const edge of node.edges) {
      const parent = nodes.get(edge.id);
      if (parent) visit(parent);
    }
    result.add(node);
  }
  for (const node of nodes.values()) visit(node);
  return [...result];
}
