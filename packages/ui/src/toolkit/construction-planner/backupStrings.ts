import type { SiteLanguage } from './site/siteStrings.ts';

export function localizeBackupError(message: string, lang: SiteLanguage): string {
  if (lang === 'en' && message.includes('exceeds maximum limit of 25 MB'))
    return 'This backup exceeds 25 MB. Export without drawings and photos.';
  if (lang !== 'hi') return message;
  if (message.includes('corrupted or unparseable JSON')) {
    return 'अमान्य प्रोजेक्ट फ़ाइल: JSON ख़राब है या पढ़ा नहीं जा सकता।';
  }
  if (message.includes('unrecognized schema') || message.includes('missing required fields')) {
    return 'अमान्य प्रोजेक्ट फ़ाइल: फ़ॉर्मैट पहचाना नहीं गया या ज़रूरी जानकारी गायब है।';
  }
  if (message.includes('Unsupported project schema version')) {
    return 'इस बैकअप का वर्ज़न नया है — कृपया ऐप अपडेट करके खोलें।';
  }
  if (message.includes('drawing file is unavailable')) {
    return 'कोई ड्रॉइंग फ़ाइल उपलब्ध नहीं है। बिना ड्रॉइंग के बैकअप लें या फ़ाइल दोबारा जोड़ें।';
  }
  if (message.includes('exceeds') || message.includes('size')) {
    return 'बैकअप 25 MB से बड़ा है। ड्रॉइंग और फ़ोटो के बिना बैकअप लें।';
  }
  return message;
}

export const backupModalStrings = {
  title: { hi: 'बैकअप और रिस्टोर', en: 'Backup / Restore' },
  close: { hi: 'बंद करें', en: 'Close' },
  exportSection: { hi: 'बैकअप डाउनलोड करें', en: 'Export Project' },
  exportHelp: {
    hi: 'अपने प्रोजेक्ट का पूरा डेटा एक .json फ़ाइल में सुरक्षित डाउनलोड करें।',
    en: 'Download your full project data as a portable .json backup file.',
  },
  includeDrawings: {
    hi: 'अपलोड की गई ड्रॉइंग फ़ाइलें और काम की फ़ोटो भी शामिल करें (कुल 25 MB)',
    en: 'Include uploaded drawing sheets and work photos (25 MB total)',
  },
  exportBtn: { hi: 'प्रोजेक्ट बैकअप डाउनलोड करें (.json)', en: 'Export Project (.json)' },
  importSection: { hi: 'पुराना बैकअप खोलें', en: 'Open project backup' },
  importHelp: {
    hi: 'पहले से सहेजी गई .json बैकअप फ़ाइल चुनकर प्रोजेक्ट वापस लाएँ।',
    en: 'Select a saved .json backup file to restore your project.',
  },
  importInputLabel: {
    hi: 'प्रोजेक्ट बैकअप फ़ाइल चुनें (.json)',
    en: 'Choose project backup file (.json)',
  },
  conflictTitle: { hi: 'यह प्रोजेक्ट पहले से मौजूद है', en: 'Project already exists' },
  replaceBtn: {
    hi: 'इस फ़ोन का प्रोजेक्ट मिटाकर फ़ाइल वाला रखें',
    en: 'Erase this one and keep the file',
  },
  copyBtn: { hi: 'दोनों रखें (नई कॉपी)', en: 'Keep both (new copy)' },
  hereLabel: { hi: 'इस फ़ोन या कंप्यूटर में', en: 'On this device' },
  fileLabel: { hi: 'बैकअप फ़ाइल में', en: 'In the backup file' },
  entriesWord: { hi: 'एंट्री', en: 'entries' },
  fewerWarning: {
    hi: 'फ़ाइल में कम एंट्री हैं। उसे रखने पर बाकी एंट्री हमेशा के लिए मिट जाएँगी।',
    en: 'The file has fewer entries. If you keep it, the others are lost for ever.',
  },
  cancelBtn: { hi: 'रद्द करें', en: 'Cancel' },
  exportFail: { hi: 'बैकअप डाउनलोड नहीं हो सका।', en: 'Could not export project backup.' },
  importFail: { hi: 'बैकअप फ़ाइल नहीं खोली जा सकी।', en: 'Could not import project backup.' },
} as const;
