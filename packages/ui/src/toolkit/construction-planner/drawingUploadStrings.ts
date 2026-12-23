import { constructionPlannerStrings as t } from './constructionPlannerStrings.ts';
import type { SiteLanguage } from './site/siteStrings.ts';

export const uploadModalStrings = {
  title: { hi: 'ड्रॉइंग अपलोड करें', en: t.uploadDrawingsBtn },
  close: { hi: 'बंद करें', en: t.btnClose },
  cancel: { hi: 'रद्द करें', en: t.btnCancel },
  saving: { hi: 'सहेजा जा रहा है…', en: t.autoSaveSaving },
  attachOne: { hi: 'शीट जोड़ें', en: t.attachSheet },
  attachMany: { hi: 'शीट जोड़ें', en: t.attachSheets },
  dwgNotice: {
    hi: 'ASCII DXF (8 MB), PDF, PNG, JPG या WebP चुनें। DWG या बाइनरी DXF पहले ASCII DXF में सहेजें।',
    en: 'ASCII DXF (8 MB), PDF, PNG, JPG or WebP. Save DWG or binary DXF as ASCII DXF first.',
  },
  reattachNotice: {
    hi: 'यह चुनी हुई शीट की फ़ाइल बदल देता है और उसकी पहचान व जानकारी सुरक्षित रखता है।',
    en: t.reattachNotice,
  },
  selectFile: {
    hi: 'DXF, PDF या इमेज फ़ाइल चुनें',
    en: t.selectDrawing,
  },
  needFile: { hi: 'पहले फ़ाइल चुनें।', en: 'Choose a file first.' },
  needNumber: { hi: 'शीट नंबर लिखें, जैसे A-01।', en: 'Enter the sheet number, such as A-01.' },
  needTitle: { hi: 'शीट का नाम लिखें।', en: 'Enter the sheet title.' },
  category: { hi: 'ड्रॉइंग का प्रकार', en: t.drawingCategory },
  sheetNumber: { hi: 'शीट नंबर', en: t.sheetNumber },
  sheetTitle: { hi: 'शीट का नाम', en: t.sheetTitle },
  unsorted: { hi: 'बिना छाँटी ड्रॉइंग', en: t.unsortedLabel },
  arch: { hi: 'वास्तुकला प्लान (Architectural)', en: t.archPlanLabel },
  struct: { hi: 'ढाँचा प्लान (Structural)', en: t.structPlanLabel },
  secElev: { hi: 'सेक्शन / एलिवेशन', en: t.secElevLabel },
  memberDetails: { hi: 'हिस्सों का विवरण', en: t.memberDetailsLabel },
} as const;

export const backupSizeStrings = {
  sizing: { hi: 'बैकअप का आकार गिना जा रहा है…', en: t.backupSizing },
  size: { hi: 'मौजूदा बैकअप आकार', en: t.backupSize },
  unavailable: { hi: 'आकार उपलब्ध नहीं', en: t.backupSizeUnavailable },
  exportFailure: { hi: 'बैकअप डाउनलोड नहीं हो सका।', en: t.exportFailure },
} as const;

export function pickUploadText(
  entry: { readonly hi: string; readonly en: string },
  lang: SiteLanguage,
): string {
  return entry[lang];
}
