import type { EngineerStageText } from './stageCatalogEngineer.ts';

export const ENGINEER_STAGES_LATE: Readonly<Record<string, EngineerStageText>> = {
  brickwork: {
    title: { hi: 'Masonry: ईंट / AAC ब्लॉक', en: 'Masonry: brick or AAC block' },
    refs: 'IS 2212, IS 2572',
    checks: {
      'bricks-soaked': {
        hi: 'Unit की strength और water absorption report देखी; mortar mix दर्ज है',
        en: 'Unit strength and water absorption reports are reviewed; mortar mix is recorded',
      },
      'wall-plumb': {
        hi: 'Plumb, course level और joint thickness जाँची; tie और bond सही हैं',
        en: 'Plumb, course level and joint thickness are checked; ties and bond are correct',
      },
      openings: {
        hi: 'Opening size, sill/lintel level और lintel bearing ड्रॉइंग से मिलाए',
        en: 'Opening size, sill and lintel levels and lintel bearing match the drawing',
      },
      'lintel-sunshade': {
        hi: 'Lintel bearing और sunshade की top bars, anchorage और cover जाँचे',
        en: 'Lintel bearing and the top bars, anchorage and cover of sunshades are checked',
      },
    },
  },
  'inside-plaster': {
    title: { hi: 'आंतरिक प्लास्टर', en: 'Internal plaster' },
    refs: 'IS 1661',
    checks: {
      mesh: {
        hi: 'RCC-masonry junction पर mesh है; RCC सतह hack की गई',
        en: 'Mesh is fixed at RCC-masonry junctions; RCC surface is hacked',
      },
      'plaster-curing': {
        hi: 'Mix, मोटाई, line-level और curing register जाँचे',
        en: 'Mix, thickness, line and level and the curing register are checked',
      },
    },
  },
  'outside-plaster': {
    title: { hi: 'बाहरी प्लास्टर', en: 'External plaster' },
    refs: 'IS 1661, IS 3696',
    checks: {
      scaffold: {
        hi: 'Scaffold का ties, bracing, platform और guard rail निरीक्षण tag पर है',
        en: 'Scaffold ties, bracing, platforms and guard rails are on the inspection tag',
      },
      drip: {
        hi: 'Drip mould, groove और waterproof additive specification के अनुसार हैं',
        en: 'Drip moulds, grooves and waterproofing additive follow the specification',
      },
    },
  },
  'roof-waterproofing': {
    title: { hi: 'छत की waterproofing system', en: 'Roof waterproofing system' },
    refs: 'IS 3067, निर्माता की datasheet / maker’s datasheet',
    checks: {
      'roof-slope': {
        hi: 'Screed की ढाल, coving और outlet level जाँचे',
        en: 'Screed fall, coving and outlet levels are checked',
      },
      'roof-pond': {
        hi: 'Ponding test की गहराई, अवधि और नतीजा दर्ज है',
        en: 'Ponding test depth, duration and result are recorded',
      },
      'roof-first': {
        hi: 'सब penetrations, outlets, plinths और parapet upstand membrane से पहले पूरे हैं',
        en: 'All penetrations, outlets, plinths and parapet upstands are complete before the membrane',
      },
      'outlet-gratings': {
        hi: 'Outlet grating लगी हैं और हर downpipe का flow test दर्ज है',
        en: 'Outlet gratings are fixed and the flow test of each downpipe is recorded',
      },
    },
  },
  'wet-waterproofing': {
    title: { hi: 'Wet area waterproofing', en: 'Wet area waterproofing' },
    refs: 'IS 3067, निर्माता की datasheet / maker’s datasheet',
    checks: {
      'wet-pond': {
        hi: 'Coats, DFT और ponding test tiling से पहले पास हैं',
        en: 'Coats, DFT and ponding test are passed before tiling',
      },
      'pipe-corners': {
        hi: 'Pipe penetration, floor trap और coving का उपचार जाँचा',
        en: 'Pipe penetrations, floor traps and coving treatment are checked',
      },
    },
  },
  flooring: {
    title: { hi: 'Flooring और tiling', en: 'Flooring and tiling' },
    refs: 'IS 15622, IS 1443',
    checks: {
      'tile-lot': {
        hi: 'Tile batch, shade और approved sample मिलाए; attic stock रखा',
        en: 'Tile batch, shade and approved sample match; attic stock is kept',
      },
      hollow: {
        hi: 'Tapping test, lippage और joint width जाँची',
        en: 'Tapping test, lippage and joint width are checked',
      },
      'floor-slope': {
        hi: 'FFL और wet area की ढाल trap तक जाँची',
        en: 'FFL and wet-area falls to the trap are checked',
      },
    },
  },
  'doors-windows': {
    title: { hi: 'Doors, windows और glazing', en: 'Doors, windows and glazing' },
    refs: 'IS 1948, door-window schedule',
    checks: {
      'open-close': {
        hi: 'Frame plumb, hardware और operation schedule से मिलाए',
        en: 'Frame plumb, hardware and operation match the schedule',
      },
      'window-seal': {
        hi: 'Perimeter sealant और water test जाँचे',
        en: 'Perimeter sealant and water test are checked',
      },
    },
  },
  'inside-paint': {
    title: { hi: 'आंतरिक putty और painting', en: 'Internal putty and painting' },
    refs: 'IS 2395',
    checks: {
      'dry-wall': {
        hi: 'Moisture meter की reading datasheet की सीमा में है; coat system दर्ज है',
        en: 'Moisture reading is within the datasheet limit; coat system is recorded',
      },
    },
  },
  'outside-paint': {
    title: { hi: 'बाहरी painting system', en: 'External painting system' },
    refs: 'IS 2395',
    checks: {
      'cracks-filled': {
        hi: 'Crack repair, primer और coat system datasheet के अनुसार हैं',
        en: 'Crack repair, primer and coat system follow the datasheet',
      },
    },
  },
};
