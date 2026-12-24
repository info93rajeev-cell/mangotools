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
    hi: 'पहले पाइप की लीकेज जाँच हो (नल की पाइप में दबाव, निकासी में पानी भरकर)',
    en: 'First leak-test the pipes (supply under pressure, drains filled with water)',
  },
  'board-and-earth': {
    hi: 'पहले मुख्य बोर्ड (DB) के तार और अर्थिंग जुड़ें, फिर सर्किट टेस्ट करें',
    en: 'First wire the main board (DB) and join the earthing, then test the circuit',
  },
  'tiles-done': {
    hi: 'पहले इस कमरे की टाइल लगे, फिर नल और सीट लगाएँ',
    en: 'Tile this room first, then fix the taps and WC',
  },
  'ponding-test': {
    hi: 'पहले बाथरूम में पानी भरकर जाँच हो। “काम” में इस मंज़िल की वॉटरप्रूफिंग की जाँच पूरी करें',
    en: 'First pass the water-filling test. Finish this floor’s bathroom waterproofing check under Work',
  },
  'prop-removal': {
    hi: 'पहले “काम” में इस मंज़िल का “छत की बल्ली खोलना” चरण इंजीनियर की जाँच के साथ पूरा करें',
    en: 'First finish this floor’s prop removal stage under Work, with the engineer’s check',
  },
  'columns-cast': {
    hi: 'पहले इस मंज़िल के कॉलम ढलें',
    en: 'First cast the columns of this floor',
  },
  'steel-inspection': {
    hi: 'ढलाई से पहले इंजीनियर सरिया और शटरिंग जाँचें। “काम” में इस मंज़िल की वह जाँच पूरी करें',
    en: 'The engineer must check steel and shuttering before the pour. Finish that check under Work',
  },
  'walls-built': {
    hi: 'यह घर दीवारों पर टिका है। पहले इस मंज़िल की दीवारें बनें',
    en: 'The walls carry this house. First build the walls of this floor',
  },
  'curing-days': {
    hi: 'ढलाई के बाद कम से कम 7 दिन तराई ज़रूरी है (PPC/PSC सीमेंट या गर्मी में 10 या ज़्यादा)',
    en: 'Cure for at least 7 days after the pour (10 or more for PPC/PSC cement or hot weather)',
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
  'board-and-earth': {
    hi: 'मुख्य बोर्ड या अर्थिंग दर्ज नहीं है। टेस्ट से पहले देखें कि दोनों लगे और जुड़े हैं।',
    en: 'No main board or earthing is recorded. Before testing, check that both are in place and joined.',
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
  noColumnsHouse: {
    hi: 'इस घर में कॉलम नहीं हैं, दीवारें ही छत उठाती हैं',
    en: 'This house has no columns. The walls carry the slab',
  },
  noColumnsHint: {
    hi: 'ड्रॉइंग में एक भी कॉलम न हो तभी चुनें। तब पहले दीवार बनेगी, फिर छत।',
    en: 'Choose this only when the drawing shows no columns. Then walls are built first and the slab after.',
  },
  failed: {
    hi: 'काम के क्रम की जाँच नहीं हो सकी। पेज दोबारा खोलें।',
    en: 'The work order could not be checked. Reload the page.',
  },
} as const satisfies Record<string, BiText>;
