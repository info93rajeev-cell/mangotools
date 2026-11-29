/**
 * Renders one 1200×630 social-share image per listed tool and visible category into
 * assets/og/pages/<slug>.png. Run `pnpm og` after changing a tool name, summary or category.
 * The PNGs are committed so the production build needs no browser.
 */
import { mkdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import type { Registry } from '@mangotools/schemas';
import { chromium } from '@playwright/test';
import { ROOT } from '../lib/paths.ts';

const OUT = join(ROOT, 'assets/og/pages');
const MAX_BYTES = 100 * 1024;
const registry = JSON.parse(
  readFileSync(join(ROOT, 'generated/registry.json'), 'utf8'),
) as Registry;
const logo = /<g transform="translate\(120 150\) scale\(4\)">[\s\S]*?<\/g>/.exec(
  readFileSync(join(ROOT, 'assets/og/default.svg'), 'utf8'),
)?.[0];
if (!logo) throw new Error('Logo group not found in assets/og/default.svg.');

interface Card {
  slug: string;
  kicker: string;
  title: string;
  line: string;
}

const escapeHtml = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/** Cut at a word boundary so the line never ends mid-word. */
function clip(text: string, max: number): string {
  if ([...text].length <= max) return text;
  const cut = text
    .slice(0, max)
    .replace(/\s+\S*$/, '')
    .replace(/[,;:–—-]+$/, '');
  return `${cut}…`;
}

function cards(): Card[] {
  const categoryName = new Map(registry.categories.map((c) => [c.id, c.name]));
  const tools = registry.tools
    .filter((t) => t.listed)
    .map((t) => ({
      slug: t.slug,
      kicker: categoryName.get(t.category) ?? 'Tool',
      title: t.seo.h1 ?? t.name,
      line: clip(t.summary, 120),
    }));
  const categories = registry.categories
    .filter((c) => c.visible)
    .map((c) => ({
      slug: c.url.replace(/^\//, ''),
      kicker: 'Tool collection',
      title: c.name,
      line: clip(c.summary, 120),
    }));
  return [...tools, ...categories];
}

const page = (card: Card) => `<!doctype html><html><head><meta charset="utf-8"><style>
*{margin:0;box-sizing:border-box}
body{width:1200px;height:630px;background:#fff;font-family:Inter,'Inter Variable',sans-serif;position:relative;overflow:hidden}
.bar{position:absolute;left:0;right:0;bottom:0;height:24px;background:#FFB000}
.brand{position:absolute;left:120px;top:70px;display:flex;align-items:center;gap:20px;font-size:40px;font-weight:600;color:#1C1917}
.brand svg{width:64px;height:64px}
.kicker{position:absolute;left:120px;top:190px;font-size:28px;font-weight:600;letter-spacing:2px;text-transform:uppercase;color:#B45309}
.title{position:absolute;left:120px;right:120px;top:238px;font-size:76px;line-height:1.08;font-weight:700;letter-spacing:-1.5px;color:#1C1917}
.line{position:absolute;left:120px;right:120px;top:440px;font-size:32px;line-height:1.35;color:#57534E}
.foot{position:absolute;left:120px;bottom:56px;font-size:26px;font-weight:500;color:#78716C}
</style></head><body>
<div class="brand"><svg viewBox="0 0 1200 630" preserveAspectRatio="xMinYMin slice" style="display:none"></svg>
<svg viewBox="0 0 32 32">${logo.replace(/<g[^>]*>/, '<g>')}</svg>${escapeHtml(registry.site.brand.name)}</div>
<div class="kicker">${escapeHtml(card.kicker)}</div>
<div class="title">${escapeHtml(card.title)}</div>
<div class="line">${escapeHtml(card.line)}</div>
<div class="foot">Runs on your device · Nothing is uploaded · No AI in calculations</div>
<div class="bar"></div></body></html>`;

async function main() {
  mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch({ executablePath: process.env.OG_CHROMIUM_PATH });
  const tab = await browser.newPage({ viewport: { width: 1200, height: 630 } });
  const oversize: string[] = [];
  for (const card of cards()) {
    await tab.setContent(page(card));
    const file = join(OUT, `${card.slug}.png`);
    await tab.screenshot({ path: file, type: 'png' });
    if (statSync(file).size > MAX_BYTES) oversize.push(card.slug);
  }
  await browser.close();
  if (oversize.length > 0) throw new Error(`Over ${MAX_BYTES} bytes: ${oversize.join(', ')}`);
  console.log(`og: wrote ${cards().length} images to assets/og/pages`);
}

await main();
