import { formatIndianNumber } from './siteFormat.ts';
import type { BiText, SiteLanguage } from './siteStrings.ts';

const sqft = (area: string, lang: SiteLanguage) =>
  `${formatIndianNumber(area)} ${lang === 'hi' ? 'वर्ग फुट' : 'sq ft'}`;

/** Words of the first setup that ask, confirm and explain. */
export const wizardStrings = {
  areaSmallFmt: (area: string, lang: SiteLanguage) =>
    lang === 'hi'
      ? `एक मंज़िल पर ${sqft(area, lang)} बहुत कम है। क्या सही है?`
      : `${sqft(area, lang)} on one floor is very small. Is it right?`,
  areaLargeFmt: (area: string, lang: SiteLanguage) =>
    lang === 'hi'
      ? `एक मंज़िल पर ${sqft(area, lang)} बहुत ज़्यादा है। क्या सही है?`
      : `${sqft(area, lang)} on one floor is very large. Is it right?`,
  budgetSmallFmt: (words: string, lang: SiteLanguage) =>
    lang === 'hi'
      ? `${words} पूरे घर के लिए बहुत कम है। क्या सही है?`
      : `${words} is very little for a whole house. Is it right?`,
  budgetLargeFmt: (words: string, lang: SiteLanguage) =>
    lang === 'hi'
      ? `${words} घर के लिए बहुत ज़्यादा है। क्या सही है?`
      : `${words} is a lot for a house. Is it right?`,
  yesRight: { hi: 'हाँ, सही है', en: 'Yes, it is right' },
  saveChanges: { hi: 'बदलाव सहेजें', en: 'Save changes' },
  entriesStay: {
    hi: 'पुरानी एंट्री बनी रहेंगी, सिर्फ़ योजना बदलेगी।',
    en: 'Your entries stay. Only the plan changes.',
  },
  withoutDrawings: { hi: 'बिना ड्रॉइंग योजना बनाएँ', en: 'Make the plan without drawings' },
  chooseFile: { hi: 'फ़ाइल चुनें', en: 'Choose files' },
  budgetExample: { hi: 'जैसे 30 लाख', en: 'e.g. 30 lakh' },
  budgetError: {
    hi: 'बजट ऐसे लिखें: 2500000, 25 लाख या 1 करोड़।',
    en: 'Write the budget like this: 2500000, 25 lakh or 1 crore.',
  },
} as const satisfies Record<string, BiText | ((value: string, lang: SiteLanguage) => string)>;
