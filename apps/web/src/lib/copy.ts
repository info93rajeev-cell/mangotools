/** Page text for the site chrome pages (home, all tools, 404). Tool text lives in tools/ and presets/. */
export const COPY = {
  home: {
    heading: 'Professional tools for work that should not depend on AI.',
    lede: 'Search calculators, converters and business tools with clear, checkable results. No ads, no unnecessary uploads, no AI in calculations.',
    popular: 'Popular tools',
    categories: 'Browse by category',
    allTools: 'See all {count} tools',
    planner: {
      eyebrow: 'For home owners, engineers and contractors',
      lede: 'Run a house from foundation to handover in one place, in Hindi or English.',
      points: [
        'Stage-by-stage plan with checks before each pour',
        'Labour, attendance, materials and money',
        'Concrete, steel and bar bending schedule',
        'Drawings, 3D progress, electrical and plumbing',
      ],
      action: 'Open the planner',
      imageAlt: "Construction Project Planner: today's work on a sample house site",
    },
    trust:
      'No ads · No unnecessary uploads · Deterministic results · Built for professional workflows',
  },
  tools: {
    heading: 'All tools',
    lede: 'Every tool runs in your browser. Pick a category or search by name.',
    standalone: 'Complete workspace',
  },
  category: {
    startHere: 'Start here',
    allInCategory: 'All {name} tools',
    about: 'About these tools',
    faq: 'Frequently asked questions',
    count: '{count} tools',
    one: '1 tool',
  },
  notFound: {
    title: 'Page not found | BeyondTheAI',
    description:
      'The page you were looking for does not exist. Search for a tool or pick one of the popular tools below.',
    heading: 'Page not found',
    lede: 'The page you were looking for does not exist or has moved. Search for a tool instead:',
    popular: 'Popular tools',
  },
  pages: {
    about: 'About',
    privacy: 'Privacy',
    disclaimer: 'Disclaimer',
    lastUpdated: 'Last updated {date}',
    draft:
      'Draft for review — not approved for publication. This page appears only in development and preview builds and is never indexed.',
  },
  dev: {
    components: 'Component gallery',
    determinism: 'Determinism harness',
    imageFoundation: 'Image foundation harness',
  },
} as const;

export const fill = (text: string, vars: Record<string, string | number>) =>
  text.replace(/\{(\w+)\}/g, (m, k: string) => (k in vars ? String(vars[k]) : m));
