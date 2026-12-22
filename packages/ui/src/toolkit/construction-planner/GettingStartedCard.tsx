import { Icon } from '../../primitives/Icon.tsx';
import styles from './constructionPlanner.module.css';
import {
  BeamIsoGraphic,
  ColumnIsoGraphic,
  FootingIsoGraphic,
  SlabIsoGraphic,
} from './isometricGraphics.tsx';
import { engineerText, engineerStrings as es } from './site/engineerStrings.ts';
import type { SiteLanguage } from './site/siteStrings.ts';
import type { MemberType } from './types.ts';

interface GettingStartedCardProps {
  sitePortion: string;
  lang?: SiteLanguage;
  onChangePortion: (portion: string) => void;
  onAttachDrawings: () => void;
  onSelectMemberType: (type: MemberType) => void;
}

function PortionStep({
  portion,
  lang,
  onChange,
}: {
  portion: string;
  lang: SiteLanguage;
  onChange: (v: string) => void;
}) {
  return (
    <div class={styles.gsStepBox}>
      <div class={styles.gsStepHead}>
        <span class={styles.stepNumCircle}>1</span>
        <h3 class={styles.gsStepTitle}>{engineerText(es.gsStep1Title, lang)}</h3>
      </div>
      <p class={styles.gsStepDesc}>{engineerText(es.gsStep1Desc, lang)}</p>
      <div class={styles.selectWrap}>
        <span class={styles.selectPrefixIcon}>
          <Icon name="layers" />
        </span>
        <select
          class={`${styles.formSelect} ${styles.hasPrefixIcon}`}
          value={portion}
          onChange={(e) => onChange((e.target as HTMLSelectElement).value)}
          aria-label={engineerText(es.gsStep1Title, lang)}
        >
          <option value="">{engineerText(es.selectPortionPlaceholder, lang)}</option>
          <option value="Site A / Block 1">{engineerText(es.portionBlockA, lang)}</option>
          <option value="Site B / Block 2">{engineerText(es.portionBlockB, lang)}</option>
          <option value="Main Tower">{engineerText(es.portionMainTower, lang)}</option>
          <option value="Entire Site">{engineerText(es.portionEntireSite, lang)}</option>
        </select>
        <span class={styles.selectArrow}>
          <Icon name="chevron-down" />
        </span>
      </div>
    </div>
  );
}

function AttachStep({ lang, onAttach }: { lang: SiteLanguage; onAttach: () => void }) {
  return (
    <div class={styles.gsStepBox}>
      <div class={styles.gsStepHead}>
        <span class={styles.stepNumCircle}>2</span>
        <h3 class={styles.gsStepTitle}>{engineerText(es.gsStep2Title, lang)}</h3>
      </div>
      <p class={styles.gsStepDesc}>{engineerText(es.gsStep2Desc, lang)}</p>
      <button
        type="button"
        class={styles.gsBlueprintBtn}
        onClick={onAttach}
        title={engineerText(es.gsStep2Desc, lang)}
      >
        <svg class={styles.gsBlueprintSvg} viewBox="0 0 140 48" aria-hidden="true">
          <rect
            x="4"
            y="4"
            width="132"
            height="40"
            fill="#eff6ff"
            stroke="#93c5fd"
            stroke-width="1.2"
            rx="4"
          />
          <rect
            x="25"
            y="14"
            width="18"
            height="18"
            fill="#ffffff"
            stroke="#2563eb"
            stroke-width="1"
          />
          <line x1="60" y1="18" x2="80" y2="18" stroke="#1d4ed8" stroke-width="1.2" />
          <line x1="60" y1="24" x2="76" y2="24" stroke="#60a5fa" stroke-width="1" />
        </svg>
        <span class={styles.attachOverlayLabel}>
          <Icon name="file-plus" />
          <span>{engineerText(es.attachSheetsBtn, lang)}</span>
        </span>
      </button>
      <div class={styles.gsSampleDownloadRow}>
        <a
          href="/sample-structural-drawing.pdf"
          download="Sample-Structural-Drawing-Package.pdf"
          class={styles.gsSampleDownloadLink}
          title={engineerText(es.downloadSamplePdf, lang)}
        >
          <Icon name="download" />
          <span>{engineerText(es.downloadSamplePdf, lang)}</span>
        </a>
      </div>
    </div>
  );
}

function MemberStep({
  lang,
  onSelect,
}: {
  lang: SiteLanguage;
  onSelect: (type: MemberType) => void;
}) {
  return (
    <div class={styles.gsStepBox}>
      <div class={styles.gsStepHead}>
        <span class={styles.stepNumCircle}>3</span>
        <h3 class={styles.gsStepTitle}>{engineerText(es.gsStep3Title, lang)}</h3>
      </div>
      <p class={styles.gsStepDesc}>{engineerText(es.gsStep3Desc, lang)}</p>
      <div class={styles.memberQuickRow}>
        <button
          type="button"
          class={styles.memberQuickTile}
          onClick={() => onSelect('footing')}
          title={engineerText(es.footingsTitle, lang)}
        >
          <div class={styles.quickTileGraphic}>
            <FootingIsoGraphic />
          </div>
          <span class={styles.quickTileLabel}>{engineerText(es.footingsTitle, lang)}</span>
        </button>

        <button
          type="button"
          class={styles.memberQuickTile}
          onClick={() => onSelect('column')}
          title={engineerText(es.columnsTitle, lang)}
        >
          <div class={styles.quickTileGraphic}>
            <ColumnIsoGraphic />
          </div>
          <span class={styles.quickTileLabel}>{engineerText(es.columnsTitle, lang)}</span>
        </button>

        <button
          type="button"
          class={styles.memberQuickTile}
          onClick={() => onSelect('beam')}
          title={engineerText(es.beamsTitle, lang)}
        >
          <div class={styles.quickTileGraphic}>
            <BeamIsoGraphic />
          </div>
          <span class={styles.quickTileLabel}>{engineerText(es.beamsTitle, lang)}</span>
        </button>

        <button
          type="button"
          class={styles.memberQuickTile}
          onClick={() => onSelect('slab')}
          title={engineerText(es.slabsTitle, lang)}
        >
          <div class={styles.quickTileGraphic}>
            <SlabIsoGraphic />
          </div>
          <span class={styles.quickTileLabel}>{engineerText(es.slabsTitle, lang)}</span>
        </button>
      </div>
    </div>
  );
}

export function GettingStartedCard({
  sitePortion,
  lang = 'en',
  onChangePortion,
  onAttachDrawings,
  onSelectMemberType,
}: GettingStartedCardProps) {
  return (
    <section class={styles.gettingStartedCard} aria-labelledby="getting-started-heading">
      <div class={styles.cardHeader}>
        <div class={styles.cardHeaderTitle}>
          <span class={styles.cardIconBlue}>
            <Icon name="route" />
          </span>
          <div>
            <h2 id="getting-started-heading" class={styles.cardTitle}>
              {engineerText(es.gettingStartedTitle, lang)}
            </h2>
            <p class={styles.cardSubtitle}>{engineerText(es.gettingStartedSubtitle, lang)}</p>
          </div>
        </div>
      </div>
      <div class={styles.gsCardsGrid}>
        <PortionStep portion={sitePortion} lang={lang} onChange={onChangePortion} />
        <AttachStep lang={lang} onAttach={onAttachDrawings} />
        <MemberStep lang={lang} onSelect={onSelectMemberType} />
      </div>
    </section>
  );
}
