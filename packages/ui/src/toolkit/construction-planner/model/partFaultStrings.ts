import type { PartFaultAction, PartFaultStatus } from '@mangotools/runtime';
import type { BiText, SiteLanguage } from '../site/siteStrings.ts';

export const partFaultStrings = {
  reportBtn: { hi: 'कमी लिखें', en: 'Report a fault' },
  sectionHeading: { hi: 'इस हिस्से की कमियाँ', en: 'Faults on this part' },
  badgeLabel: { hi: 'कमी', en: 'Fault' },
  descriptionLabel: { hi: 'क्या कमी है (ज़रूरी)', en: 'What is wrong (required)' },
  descriptionPlaceholder: {
    hi: 'जैसे: पाइप के जोड़ पर रिसाव दिख रहा है',
    en: 'e.g. Leak seen at pipe joint',
  },
  assigneeLabel: { hi: 'कौन ठीक करेगा', en: 'Who should fix it' },
  assigneePlaceholder: { hi: 'जैसे: प्लंबर / मिस्त्री', en: 'e.g. Plumber / mason' },
  dueDateLabel: { hi: 'कब तक ठीक हो', en: 'Fix-by date' },
  saveBtn: { hi: 'कमी सहेजें', en: 'Save fault' },
  cancelBtn: { hi: 'रद्द करें', en: 'Cancel' },
  markFixedBtn: { hi: 'ठीक हुई', en: 'Mark fixed' },
  closeBtn: { hi: 'जाँच कर बंद करें', en: 'Verify & close' },
  reopenBtn: { hi: 'दोबारा खोलें', en: 'Reopen' },
  byLabel: { hi: 'नाम', en: 'Name' },
  checkerLabel: { hi: 'जाँचने वाले का नाम', en: 'Checker name' },
  dateLabel: { hi: 'तारीख़', en: 'Date' },
  noteLabel: { hi: 'नोट', en: 'Note' },
  reasonLabel: { hi: 'दोबारा खोलने का कारण', en: 'Reason for reopening' },
  historyHeading: { hi: 'इतिहास', en: 'History' },
  errDescription: { hi: 'पहले कमी का विवरण लिखें।', en: 'Describe what is wrong first.' },
  errChecker: {
    hi: 'बंद करने के लिए जाँचने वाले का नाम और तारीख़ भरें।',
    en: 'Enter checker name and date to close.',
  },
  errSamePerson: {
    hi: 'जिसने ठीक किया, वह बंद नहीं कर सकता — किसी और से जाँच करवाएँ।',
    en: 'The person who fixed it cannot close it — ask another checker to verify.',
  },
  errReason: {
    hi: 'दोबारा खोलने का कारण लिखें।',
    en: 'Enter a reason to reopen this fault.',
  },
  guardSelf: {
    hi: 'इस हिस्से पर खुली कमी है — पहले उसे ठीक कर जाँचें:',
    en: 'This part has an open fault — fix and verify it first:',
  },
  guardCover: {
    hi: 'इस कमरे में नीचे के काम पर खुली कमी है — इसे ढकने से पहले ठीक करें:',
    en: 'This room has an open fault underneath — fix it before covering:',
  },
  todayHeading: { hi: 'खुली कमियाँ', en: 'Open faults' },
  todayOldest: { hi: 'सबसे पुरानी कमी', en: 'Oldest open fault' },
  openModelBtn: { hi: '3D प्रगति खोलें', en: 'Open 3D progress' },
  workSlipHeading: { hi: 'खुली कमियाँ', en: 'Open faults' },
  duePrefix: { hi: 'कब तक: ', en: 'Fix by: ' },
  assigneePrefix: { hi: 'जिम्मेदार: ', en: 'Assigned: ' },
  statusOpen: { hi: 'खुली', en: 'Open' },
  statusFixed: { hi: 'ठीक हुई, जाँच बाकी', en: 'Fixed, to be checked' },
  statusClosed: { hi: 'बंद', en: 'Closed' },
  actionOpened: { hi: 'कमी लिखी गई', en: 'Reported' },
  actionFixed: { hi: 'ठीक हुई', en: 'Marked fixed' },
  actionClosed: { hi: 'जाँच कर बंद', en: 'Verified & closed' },
  actionReopened: { hi: 'दोबारा खोली गई', en: 'Reopened' },
} as const satisfies Readonly<Record<string, BiText>>;

export function faultStatusText(status: PartFaultStatus, lang: SiteLanguage): string {
  if (status === 'open') return partFaultStrings.statusOpen[lang];
  if (status === 'fixed') return partFaultStrings.statusFixed[lang];
  return partFaultStrings.statusClosed[lang];
}

export function faultActionText(action: PartFaultAction, lang: SiteLanguage): string {
  if (action === 'opened') return partFaultStrings.actionOpened[lang];
  if (action === 'fixed') return partFaultStrings.actionFixed[lang];
  if (action === 'closed') return partFaultStrings.actionClosed[lang];
  return partFaultStrings.actionReopened[lang];
}
