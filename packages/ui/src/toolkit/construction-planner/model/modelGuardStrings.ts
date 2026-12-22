import type { BiText } from '../site/siteStrings.ts';

export const GUARD_TEXTS = {
  'slab-deshuttered': {
    hi: 'पहले ऊपर की छत ढले और उसकी बल्ली खुले',
    en: 'First cast the slab above and remove its props',
  },
  'conduit-and-boxes': {
    hi: 'पहले बिजली के पाइप और बॉक्स लगें',
    en: 'First fix the electrical conduits and boxes',
  },
  'pressure-test': {
    hi: 'पहले पानी के पाइप का प्रेशर टेस्ट हो',
    en: 'First pressure test the pipes',
  },
  'prop-removal': {
    hi: 'पहले “काम” में इस मंज़िल का “छत की बल्ली खोलना” चरण इंजीनियर की जाँच के साथ पूरा करें',
    en: 'First finish this floor’s prop removal stage under Work, with the engineer’s check',
  },
  'columns-cast': {
    hi: 'पहले इस मंज़िल के कॉलम ढलें',
    en: 'First cast the columns of this floor',
  },
} as const satisfies Record<string, BiText>;

/** Shown when a check cannot be made because nothing is recorded. */
export const GUARD_NOTES = {
  'conduit-and-boxes': {
    hi: 'यहाँ बिजली का कोई काम दर्ज नहीं है। अगर दीवार में पाइप जाना है तो पहले वह लगवाएँ।',
    en: 'No electrical work is recorded here. If conduits go in this wall, fix them first.',
  },
  'pressure-test': {
    hi: 'यहाँ पानी का कोई पाइप दर्ज नहीं है। अगर पाइप है तो पहले उसका टेस्ट करवाएँ।',
    en: 'No pipes are recorded here. If there are any, test them first.',
  },
  'slab-deshuttered': {
    hi: 'इस मंज़िल की छत दर्ज नहीं है। अगर ऊपर छत ढली है तो पहले देखें कि उसकी बल्ली खुल गई है।',
    en: 'No slab is recorded on this floor. If there is one above, first check that its props are out.',
  },
  'columns-cast': {
    hi: 'इस मंज़िल का कोई कॉलम दर्ज नहीं है। सहारा तैयार है या नहीं, इंजीनियर से पूछें।',
    en: 'No columns are recorded on this floor. Ask the engineer whether the supports are ready.',
  },
} as const satisfies Record<string, BiText>;

export const modelGuardStrings = {
  failed: {
    hi: 'काम के क्रम की जाँच नहीं हो सकी। पेज दोबारा खोलें।',
    en: 'The work order could not be checked. Reload the page.',
  },
} as const satisfies Record<string, BiText>;
