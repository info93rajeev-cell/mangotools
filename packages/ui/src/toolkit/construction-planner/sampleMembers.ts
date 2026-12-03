export function sampleFooting() {
  return {
    id: 'f1-footing-set',
    label: 'F1 - Footing Set (F1-F6)',
    memberType: 'footing' as const,
    count: { value: 12, origin: 'typed' as const, confirmedByUser: true },
    concreteGrade: { value: 'M25', origin: 'typed' as const, confirmedByUser: true },
    steelGrade: { value: 'Fe 500', origin: 'typed' as const, confirmedByUser: true },
    clearCoverMm: { value: 50, origin: 'typed' as const, confirmedByUser: true },
    cuttingMethod: {
      value: 'is2502-method-a' as const,
      origin: 'typed' as const,
      confirmedByUser: true,
    },
    is2502KFactor: { value: 3 as const, origin: 'typed' as const, confirmedByUser: true },
    lengthMm: { value: 2000, origin: 'typed' as const, confirmedByUser: true },
    widthMm: { value: 1500, origin: 'typed' as const, confirmedByUser: true },
    depthMm: { value: 400, origin: 'typed' as const, confirmedByUser: true },
    bottomMeshXBarDiameterMm: { value: 12, origin: 'typed' as const, confirmedByUser: true },
    bottomMeshXSpacingMm: { value: 150, origin: 'typed' as const, confirmedByUser: true },
    bottomMeshYBarDiameterMm: { value: 12, origin: 'typed' as const, confirmedByUser: true },
    bottomMeshYSpacingMm: { value: 150, origin: 'typed' as const, confirmedByUser: true },
  };
}

export function sampleColumn() {
  return {
    id: 'c3-column-cage',
    label: 'C3 - Column Cage',
    memberType: 'column' as const,
    count: { value: 28, origin: 'typed' as const, confirmedByUser: true },
    concreteGrade: { value: 'M25', origin: 'typed' as const, confirmedByUser: true },
    steelGrade: { value: 'Fe 500', origin: 'typed' as const, confirmedByUser: true },
    clearCoverMm: { value: 40, origin: 'typed' as const, confirmedByUser: true },
    cuttingMethod: {
      value: 'is2502-method-a' as const,
      origin: 'typed' as const,
      confirmedByUser: true,
    },
    is2502KFactor: { value: 3 as const, origin: 'typed' as const, confirmedByUser: true },
    widthMm: { value: 300, origin: 'typed' as const, confirmedByUser: true },
    depthMm: { value: 450, origin: 'typed' as const, confirmedByUser: true },
    heightMm: { value: 3600, origin: 'typed' as const, confirmedByUser: true },
    mainBarDiameterMm: { value: 20, origin: 'typed' as const, confirmedByUser: true },
    mainBarCount: { value: 8, origin: 'typed' as const, confirmedByUser: true },
    tieDiameterMm: { value: 8, origin: 'typed' as const, confirmedByUser: true },
    tieSpacingMm: { value: 150, origin: 'typed' as const, confirmedByUser: true },
    tieHookAngle: { value: 135 as const, origin: 'typed' as const, confirmedByUser: true },
  };
}

export function sampleBeam() {
  return {
    id: 'b7-beam-design',
    label: 'B7 - Beam Design (3.6 m)',
    memberType: 'beam' as const,
    count: { value: 36, origin: 'typed' as const, confirmedByUser: true },
    concreteGrade: { value: 'M25', origin: 'typed' as const, confirmedByUser: true },
    steelGrade: { value: 'Fe 500', origin: 'typed' as const, confirmedByUser: true },
    clearCoverMm: { value: 30, origin: 'typed' as const, confirmedByUser: true },
    cuttingMethod: {
      value: 'is2502-method-a' as const,
      origin: 'typed' as const,
      confirmedByUser: true,
    },
    is2502KFactor: { value: 3 as const, origin: 'typed' as const, confirmedByUser: true },
    lengthMm: { value: 3600, origin: 'typed' as const, confirmedByUser: true },
    widthMm: { value: 230, origin: 'typed' as const, confirmedByUser: true },
    depthMm: { value: 450, origin: 'typed' as const, confirmedByUser: true },
    topBarDiameterMm: { value: 16, origin: 'typed' as const, confirmedByUser: true },
    topBarCount: { value: 2, origin: 'typed' as const, confirmedByUser: true },
    bottomBarDiameterMm: { value: 16, origin: 'typed' as const, confirmedByUser: true },
    bottomBarCount: { value: 3, origin: 'typed' as const, confirmedByUser: true },
    stirrupDiameterMm: { value: 8, origin: 'typed' as const, confirmedByUser: true },
    stirrupSpacingMm: { value: 150, origin: 'typed' as const, confirmedByUser: true },
    stirrupHookAngle: { value: 135 as const, origin: 'typed' as const, confirmedByUser: true },
  };
}

export function sampleSlab() {
  return {
    id: 's2-slab-zone',
    label: 'S2 - Slab Zone (120 m²)',
    memberType: 'slab' as const,
    count: { value: 48, origin: 'typed' as const, confirmedByUser: true },
    concreteGrade: { value: 'M25', origin: 'typed' as const, confirmedByUser: true },
    steelGrade: { value: 'Fe 500', origin: 'typed' as const, confirmedByUser: true },
    clearCoverMm: { value: 20, origin: 'typed' as const, confirmedByUser: true },
    cuttingMethod: {
      value: 'is2502-method-a' as const,
      origin: 'typed' as const,
      confirmedByUser: true,
    },
    is2502KFactor: { value: 3 as const, origin: 'typed' as const, confirmedByUser: true },
    lengthMm: { value: 4000, origin: 'typed' as const, confirmedByUser: true },
    widthMm: { value: 3000, origin: 'typed' as const, confirmedByUser: true },
    thicknessMm: { value: 150, origin: 'typed' as const, confirmedByUser: true },
    mainBarDiameterMm: { value: 10, origin: 'typed' as const, confirmedByUser: true },
    mainBarSpacingMm: { value: 150, origin: 'typed' as const, confirmedByUser: true },
    distBarDiameterMm: { value: 8, origin: 'typed' as const, confirmedByUser: true },
    distBarSpacingMm: { value: 200, origin: 'typed' as const, confirmedByUser: true },
  };
}
