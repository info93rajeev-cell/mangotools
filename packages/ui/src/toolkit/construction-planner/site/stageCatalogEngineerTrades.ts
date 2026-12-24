import type { EngineerStageText } from './stageCatalogEngineer.ts';

/** Stages where the electrician and the plumber do most of the work, and the handover. */
export const ENGINEER_STAGES_TRADES: Readonly<Record<string, EngineerStageText>> = {
  services: {
    title: { hi: 'MEP first fix', en: 'MEP first fix' },
    refs: 'IS 732, IS 2065, IS 1742, IS 5329',
    checks: {
      'points-marked': {
        hi: 'Point layout, circuit और outlet height MEP ड्रॉइंग पर स्वीकृत हैं',
        en: 'Point layout, circuits and outlet heights are approved on the MEP drawing',
      },
      'pressure-test': {
        hi: 'Supply lines का hydro test: pressure पाइप निर्माता की sheet से, अवधि और नतीजा दर्ज है',
        en: 'Supply hydrotest: pressure from the pipe maker’s sheet, duration and result are recorded',
      },
      photos: {
        hi: 'छिपी लाइनों की photo और as-built marking दर्ज है',
        en: 'Photos and as-built marking of concealed runs are recorded',
      },
      'conduit-straight': {
        hi: 'Conduit route, box level, DB recess और earth route जाँचे; chase की गहराई सीमित है',
        en: 'Conduit routes, box levels, DB recess and earth route are checked; chase depth is limited',
      },
      'apart-water': {
        hi: 'Services के बीच इतनी जगह है कि एक की मरम्मत से दूसरे को नुकसान न हो',
        en: 'Spacing lets one service be repaired without damage to the other',
      },
      'pull-wire': {
        hi: 'हर conduit run का clear test दर्ज है',
        en: 'Every conduit run is proved clear and recorded',
      },
      'drain-slope': {
        hi: 'Branch gradient, trap seal, vent, cleanout और clamp spacing जाँचे',
        en: 'Branch gradients, trap seals, vents, cleanouts and clamp spacing are checked',
      },
      'drain-test': {
        hi: 'Drainage water test या smoke test का head, समय और नतीजा दर्ज है',
        en: 'Drainage water or smoke test head, time and result are recorded',
      },
    },
  },
  wiring: {
    title: {
      hi: 'Wiring, circuit marking और DB dressing',
      en: 'Wiring, circuit marking and DB dressing',
    },
    refs: 'IS 732, IS 694, IS 3043',
    checks: {
      'wire-isi': {
        hi: 'IS 694 FR copper wire का size और batch circuit schedule से मिलाया',
        en: 'IS 694 FR copper wire size and batch match the circuit schedule',
      },
      'wire-separate': {
        hi: 'हर circuit का phase, neutral, earth और colour code जाँचा; conduit के अंदर joint नहीं',
        en: 'Phase, neutral, earth and colour code are checked per circuit; no joint is inside a conduit',
      },
      'board-named': {
        hi: 'Isolator, 30 mA RCCB और MCB rating तार की क्षमता से मिलते हैं; circuit chart लगा है',
        en: 'Isolator, 30 mA RCCB and MCB ratings suit the cable capacity; the circuit chart is fixed',
      },
      'wire-test': {
        hi: 'Continuity, फिर 500 V DC पर insulation resistance कम से कम 1 MΩ दर्ज है',
        en: 'Continuity, then insulation resistance at 500 V DC of at least 1 MΩ, is recorded',
      },
    },
  },
  fittings: {
    title: { hi: 'MEP second fix और testing', en: 'MEP second fix and testing' },
    refs: 'IS 732, IS 3043, IS 2065, IS 2064',
    checks: {
      earthing: {
        hi: 'Earth resistance और RCCB trip test की report है',
        en: 'Earth resistance and RCCB trip test reports are available',
      },
      insulation: {
        hi: 'Insulation resistance और polarity test की report है',
        en: 'Insulation resistance and polarity test reports are available',
      },
      leaks: {
        hi: 'Fixture flow, trap seal और drainage test पास हैं',
        en: 'Fixture flow, trap seal and drainage tests are passed',
      },
      'rccb-button': {
        hi: '30 mA RCCB का test button और tester दोनों से trip दर्ज है',
        en: 'The 30 mA RCCB trip is recorded with its test button and with a tester',
      },
      'traps-hold': {
        hi: 'हर trap की water seal और छत पर vent cowl जाँची',
        en: 'Trap water seals and the vent cowl on the roof are checked',
      },
    },
  },
  'outside-works': {
    title: {
      hi: 'बाहरी विकास: sewer, septic, UGT और storm drain',
      en: 'External works: sewer, septic, UGT and storm drains',
    },
    refs: 'IS 1742, IS 2065, IS 2470, IS 15797',
    checks: {
      'sewer-slope': {
        hi: 'Invert level, gradient और हर मोड़ पर chamber जाँचे',
        en: 'Invert levels, gradient and a chamber at every change of direction are checked',
      },
      'rain-harvest': {
        hi: 'Recharge structure स्वीकृत नक्शे और उपनियम के अनुसार है',
        en: 'Recharge structure follows the sanctioned plan and bye-laws',
      },
      'tank-leak': {
        hi: 'Water-retaining tanks का leakage test दर्ज है',
        en: 'Leakage test of water-retaining tanks is recorded',
      },
      'sewer-test': {
        hi: 'Sewer line और chambers का water test covering से पहले दर्ज है',
        en: 'Water test of the sewer line and chambers is recorded before covering',
      },
      'water-apart': {
        hi: 'एक ही trench में पानी की पाइप sewer के top से कम से कम 30 cm ऊपर है; cross-connection नहीं है',
        en: 'In a shared trench the water pipe is at least 30 cm above the sewer top; there is no cross-connection',
      },
      'rain-separate': {
        hi: 'Storm water की line sewer और septic से अलग है',
        en: 'Storm water lines are separate from the sewer and septic tank',
      },
      'tank-parts': {
        hi: 'Float valve, overflow, wash-out और cover जाँचे; overflow drain से सीधा नहीं जुड़ा',
        en: 'Float valve, overflow, wash-out and cover are checked; the overflow is not joined directly to a drain',
      },
    },
  },
  'final-handover': {
    title: {
      hi: 'Snagging, commissioning और handover',
      en: 'Snagging, commissioning and handover',
    },
    refs: 'अनुबंध, NBC 2016 / contract, NBC 2016',
    checks: {
      'snag-list': {
        hi: 'Snag list बंद है और re-inspection की तारीख़ दर्ज है',
        en: 'Snag list is closed with re-inspection dates',
      },
      railings: {
        hi: 'Railing और parapet की ऊँचाई व anchorage ड्रॉइंग और उपनियम के अनुसार है',
        en: 'Height and fixing of railings and parapets follow the drawing and bye-laws',
      },
      completion: {
        hi: 'Completion / occupancy certificate मिला',
        en: 'Completion or occupancy certificate is received',
      },
      warranties: {
        hi: 'As-built, test report, warranty और O&M manual सौंपे',
        en: 'As-builts, test reports, warranties and O&M manuals are handed over',
      },
      'final-payment': {
        hi: 'Final bill, retention और defect liability की तारीख़ तय है',
        en: 'Final bill, retention and defect liability dates are settled',
      },
      'electric-papers': {
        hi: 'Circuit-wise test report, licensed contractor का certificate, circuit chart और as-built conduit photos मिले',
        en: 'Circuit-wise test report, licensed contractor’s certificate, circuit chart and as-built conduit photos are received',
      },
      'plumbing-papers': {
        hi: 'Pipe test sheets, as-built layout, valve schedule और septic सफ़ाई की तारीख़ मिली',
        en: 'Pipe test sheets, as-built layout, valve schedule and septic cleaning date are received',
      },
      'tanks-flushed': {
        hi: 'Lines और tanks flush और disinfect किए, तरीका दर्ज है',
        en: 'Lines and tanks are flushed and disinfected, and the method is recorded',
      },
    },
  },
};
