import { Icon } from '../../primitives/Icon.tsx';
import styles from './constructionPlanner.module.css';
import { engineerText, engineerStrings as es } from './site/engineerStrings.ts';
import type { SiteLanguage } from './site/siteStrings.ts';
import type { ProjectOverviewState } from './types.ts';

interface ProjectOverviewCardProps {
  overview: ProjectOverviewState;
  lang?: SiteLanguage;
  onChangeField: (key: keyof ProjectOverviewState, value: string) => void;
}

export function ProjectOverviewCard({
  overview,
  lang = 'en',
  onChangeField,
}: ProjectOverviewCardProps) {
  return (
    <section class={styles.overviewCard} aria-labelledby="overview-heading">
      <div class={styles.cardHeader}>
        <div class={styles.cardHeaderTitle}>
          <span class={styles.cardIconBlue}>
            <Icon name="box" />
          </span>
          <h2 id="overview-heading" class={styles.cardTitle}>
            {engineerText(es.setupOverviewTitle, lang)}
          </h2>
        </div>
      </div>

      <div class={styles.overviewFormRows}>
        <div class={styles.formRowTwoCols}>
          <div class={styles.formGroup}>
            <label class={styles.formLabel} for="cp-project-name">
              {engineerText(es.projectNameLabel, lang)}
            </label>
            <input
              id="cp-project-name"
              class={styles.formInput}
              type="text"
              value={overview.projectName}
              placeholder={engineerText(es.projectNamePlaceholder, lang)}
              onInput={(e) => onChangeField('projectName', (e.target as HTMLInputElement).value)}
            />
          </div>

          <div class={styles.formGroup}>
            <label class={styles.formLabel} for="cp-location">
              {engineerText(es.locationLabel, lang)}
            </label>
            <input
              id="cp-location"
              class={styles.formInput}
              type="text"
              value={overview.location}
              placeholder={engineerText(es.locationPlaceholder, lang)}
              onInput={(e) => onChangeField('location', (e.target as HTMLInputElement).value)}
            />
          </div>
        </div>

        <div class={styles.formRowThreeColsRow2}>
          <div class={styles.formGroup}>
            <label class={styles.formLabel} for="cp-project-type">
              {engineerText(es.projectTypeLabel, lang)}
            </label>
            <div class={styles.selectWrap}>
              <span class={styles.selectPrefixIcon}>
                <Icon name="home" />
              </span>
              <select
                id="cp-project-type"
                class={`${styles.formSelect} ${styles.hasPrefixIcon}`}
                value={overview.projectType}
                onChange={(e) =>
                  onChangeField('projectType', (e.target as HTMLSelectElement).value)
                }
              >
                <option value="">{engineerText(es.selectTypePlaceholder, lang)}</option>
                <option value="Mixed Use (House + Office)">
                  {engineerText(es.typeMixed, lang)}
                </option>
                <option value="Residential Individual House">
                  {engineerText(es.typeHouse, lang)}
                </option>
                <option value="Residential Apartment">
                  {engineerText(es.typeApartment, lang)}
                </option>
                <option value="Commercial Office Building">
                  {engineerText(es.typeCommercial, lang)}
                </option>
                <option value="Industrial Shed / Warehouse">
                  {engineerText(es.typeIndustrial, lang)}
                </option>
              </select>
              <span class={styles.selectArrow}>
                <Icon name="chevron-down" />
              </span>
            </div>
          </div>

          <div class={styles.formGroup}>
            <label class={styles.formLabel} for="cp-floors">
              {engineerText(es.floorsLabel, lang)}
            </label>
            <div class={styles.selectWrap}>
              <select
                id="cp-floors"
                class={styles.formSelect}
                value={overview.floors}
                onChange={(e) => onChangeField('floors', (e.target as HTMLSelectElement).value)}
              >
                <option value="">{engineerText(es.selectFloorsPlaceholder, lang)}</option>
                <option value="G (Ground only)">{engineerText(es.floorG, lang)}</option>
                <option value="1 (G + 1)">1 (G + 1)</option>
                <option value="2 (G + 2)">2 (G + 2)</option>
                <option value="3 (G + 3)">3 (G + 3)</option>
                <option value="4 (G + 4)">4 (G + 4)</option>
                <option value="5 (G + 5)">5 (G + 5)</option>
                {/^G\+\d/.test(overview.floors) && (
                  <option value={overview.floors}>{overview.floors}</option>
                )}
              </select>
              <span class={styles.selectArrow}>
                <Icon name="chevron-down" />
              </span>
            </div>
          </div>

          <div class={styles.formGroup}>
            <label class={styles.formLabel} for="cp-site-portion">
              {engineerText(es.sitePortionLabel, lang)}
            </label>
            <div class={styles.selectWrap}>
              <span class={styles.selectPrefixIcon}>
                <Icon name="layers" />
              </span>
              <select
                id="cp-site-portion"
                class={`${styles.formSelect} ${styles.hasPrefixIcon}`}
                value={overview.sitePortion}
                onChange={(e) =>
                  onChangeField('sitePortion', (e.target as HTMLSelectElement).value)
                }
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
        </div>

        <div class={styles.formRowThreeColsRow3}>
          <div class={styles.formGroup}>
            <label class={styles.formLabel} for="cp-unit-system">
              {engineerText(es.unitSystemLabel, lang)}
            </label>
            <div class={styles.selectWrap}>
              <select
                id="cp-unit-system"
                class={styles.formSelect}
                value={overview.unitSystem}
                onChange={(e) => onChangeField('unitSystem', (e.target as HTMLSelectElement).value)}
              >
                <option value="Metric (m, mm, kg, m³)">Metric (m, mm, kg, m³)</option>
              </select>
              <span class={styles.selectArrow}>
                <Icon name="chevron-down" />
              </span>
            </div>
          </div>

          <div class={styles.formGroup}>
            <label class={styles.formLabel} for="cp-concrete-std">
              {engineerText(es.concreteStandardLabel, lang)}
            </label>
            <div class={styles.selectWrap}>
              <select
                id="cp-concrete-std"
                class={styles.formSelect}
                value={overview.concreteStandard}
                onChange={(e) =>
                  onChangeField('concreteStandard', (e.target as HTMLSelectElement).value)
                }
              >
                <option value="IS 456 : 2000">IS 456 : 2000</option>
              </select>
              <span class={styles.selectArrow}>
                <Icon name="chevron-down" />
              </span>
            </div>
          </div>

          <div class={styles.formGroup}>
            <label class={styles.formLabel} for="cp-rebar-std">
              {engineerText(es.rebarStandardLabel, lang)}
            </label>
            <div class={styles.selectWrap}>
              <select
                id="cp-rebar-std"
                class={styles.formSelect}
                value={overview.rebarStandard}
                onChange={(e) =>
                  onChangeField('rebarStandard', (e.target as HTMLSelectElement).value)
                }
              >
                <option value="IS 1786 : 2008 (Fe 500)">IS 1786 : 2008 (Fe 500)</option>
                <option value="IS 1786 : 2008 (Fe 415)">IS 1786 : 2008 (Fe 415)</option>
                <option value="IS 1786 : 2008 (Fe 550D)">IS 1786 : 2008 (Fe 550D)</option>
              </select>
              <span class={styles.selectArrow}>
                <Icon name="chevron-down" />
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
