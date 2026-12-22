import type { SiteLanguage } from './siteStrings.ts';

export const ev4Strings = {
  stageMembersHeading: { hi: 'इस चरण से जुड़े हिस्से', en: 'Linked parts for this stage' },
  stageNoMembers: {
    hi: 'इस चरण से कोई हिस्सा जुड़ा नहीं है।',
    en: 'No structural members linked to this stage.',
  },
  stageDoneCountFmt: (done: number, count: number, rem: number, lang: SiteLanguage) =>
    lang === 'hi'
      ? `${count} में से ${done} पूरे · ${rem} बाकी`
      : `${done} of ${count} done · ${rem} remaining`,
  stageRemainFmt: (conc: string, steel: string, lang: SiteLanguage) =>
    lang === 'hi'
      ? `${conc} m³ कंक्रीट · ${steel} kg सरिया बाकी`
      : `${conc} m³ concrete · ${steel} kg steel remaining`,
  notCalculated: { hi: 'हिसाब अभी नहीं हुआ', en: 'Not calculated yet' },
  openOnDrawing: { hi: 'नक्शे पर देखें', en: 'View drawing' },
  logWorkBtn: { hi: 'आज का काम लिखें', en: "Log today's work" },
  saveWorkBtn: { hi: 'काम दर्ज करें', en: 'Save entry' },
  piecesLabel: { hi: 'आज पूरे हुए नग', en: 'Pieces completed' },
  dateLabel: { hi: 'तारीख़', en: 'Date' },
  undoBtn: { hi: 'हटाएँ (Undo)', en: 'Undo' },
  unfinishedWarnTitle: {
    hi: 'इस चरण के कुछ हिस्से अभी पूरे नहीं हुए हैं — फिर भी पूरा मानें?',
    en: 'Some linked parts in this stage still have remaining work — mark done anyway?',
  },
  finishAnywayBtn: { hi: 'फिर भी चरण पूरा करें', en: 'Finish stage anyway' },
  cancelBtn: { hi: 'रद्द करें', en: 'Cancel' },

  ownerProgressTitle: { hi: 'साइट हिस्सों की प्रगति', en: 'Site work progress by building parts' },
  ownerProgressLine: (done: number, count: number, rem: number, pct: string, lang: SiteLanguage) =>
    lang === 'hi'
      ? `कुल ${count} हिस्सों में से ${done} बन चुके हैं (${pct}%) · ${rem} अभी बाकी`
      : `${done} of ${count} building parts completed (${pct}%) · ${rem} remaining`,
  ownerMaterialsLine: (
    cDone: string,
    cRem: string,
    sDone: string,
    sRem: string,
    lang: SiteLanguage,
  ) =>
    lang === 'hi'
      ? `कंक्रीट पूरा: ${cDone} m³ (बाकी ${cRem} m³) · सरिया पूरा: ${sDone} kg (बाकी ${sRem} kg)`
      : `Concrete placed: ${cDone} m³ (${cRem} m³ left) · Steel tied: ${sDone} kg (${sRem} kg left)`,
  ownerUncalcNote: {
    hi: 'कुछ हिस्सों का कंक्रीट और सरिया हिसाब अभी बाकी है।',
    en: 'Some structural parts have not been calculated yet.',
  },

  revApprovalsTitle: {
    hi: 'चरण जाँच व इंजीनियर पुष्टि',
    en: 'Stage Hold-Point Confirmations & Notes',
  },
  revNoConfirmations: {
    hi: 'अभी किसी होल्ड चरण पर इंजीनियर का नाम दर्ज नहीं है।',
    en: 'No hold-point confirmations recorded in stages yet.',
  },
  revSectionCompareHeading: {
    hi: 'संस्करण तुलना (सेक्शन चित्र)',
    en: 'Revision Member Section Comparison',
  },
  revOldLabel: { hi: 'पुराना संस्करण', en: 'Previous revision' },
  revNewLabel: { hi: 'नया संस्करण', en: 'Selected revision' },
  revTotalsHeading: { hi: 'प्रोजेक्ट कुल स्थिति', en: 'Project Revision Totals' },
  revStagesDoneLabel: { hi: 'पूरे हुए चरण', en: 'Stages done' },
  reportBuilderTitle: { hi: 'प्रिंट रिपोर्ट चुनें', en: 'Report Builder & Print' },
  reportSecOverview: {
    hi: 'प्रोजेक्ट सारांश और ड्रॉइंग रजिस्टर',
    en: 'Project summary & drawing register',
  },
  reportSecQuantities: {
    hi: 'कंक्रीट व सरिया मात्रा और BBS',
    en: 'Concrete & steel quantities + BBS',
  },
  reportSecProgress: {
    hi: 'चिह्नित हिस्से और साइट प्रगति',
    en: 'Marked parts & site work progress',
  },
  printMarksTitle: {
    hi: 'Marked Parts & Site Progress Register',
    en: 'Marked Parts & Site Progress Register',
  },
  printMarksColMember: { hi: 'Member', en: 'Member' },
  printMarksColSheets: { hi: 'Sheets', en: 'Sheets' },
  printMarksColStage: { hi: 'Stage', en: 'Stage' },
  printMarksColDone: { hi: 'Progress', en: 'Progress' },
  printMarksColRem: { hi: 'Remaining (Concrete / Steel)', en: 'Remaining (Concrete / Steel)' },
} as const;
