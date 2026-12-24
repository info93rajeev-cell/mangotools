import type { SiteManagement, SiteStage } from '@mangotools/runtime';
import { lowCube } from './cubeResult.ts';
import { CUBE_STAGES, isPour } from './pourChecks.ts';
import { formatSiteDate } from './siteFormat.ts';
import type { SiteLanguage } from './siteStrings.ts';
import { stageFullName } from './stageDependencies.ts';
import { stageFlowStrings as fl } from './stageFlowStrings.ts';

/** Every finished pour with its date, grade, cube results and the person who checked it. */
export function PrintPours({
  site,
  stages,
  lang,
}: {
  site: SiteManagement;
  stages: readonly SiteStage[];
  lang: SiteLanguage;
}) {
  const pours = stages.filter((stage) => stage.status === 'done' && isPour(stage));
  if (!pours.length) return null;
  const cube = (stage: SiteStage, day: 'day7' | 'day28') => {
    if (!CUBE_STAGES.includes(stage.templateId)) return '-';
    const value = stage.cubeResults?.[day];
    if (!value) return fl.notWritten[lang];
    return lowCube(stage)?.day === day ? `${value} (${fl.low[lang]})` : value;
  };
  return (
    <section data-print-pours="">
      <h3>{fl.pourRegister[lang]}</h3>
      <table>
        <thead>
          <tr>
            {(['colPour', 'colDate', 'colGrade', 'colDay7', 'colDay28', 'colBy'] as const).map(
              (key) => (
                <th key={key}>{fl[key][lang]}</th>
              ),
            )}
          </tr>
        </thead>
        <tbody>
          {pours.map((stage) => (
            <tr key={stage.id}>
              <td>{stageFullName(stage, lang, site.role)}</td>
              <td>{stage.actualFinish ? formatSiteDate(stage.actualFinish, lang) : '-'}</td>
              <td>{stage.concreteGrade ?? fl.notWritten[lang]}</td>
              <td>{cube(stage, 'day7')}</td>
              <td>{cube(stage, 'day28')}</td>
              <td>{stage.holdPointConfirmedBy ?? '-'}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}
