import type {
  ConstructionProject,
  PartFault,
  SiteIssue,
  SiteManagement,
  SiteStage,
} from '@mangotools/runtime';
import { billState } from './billPayments.ts';
import { paise } from './contract.ts';
import { extraText } from './extraStrings.ts';
import { advances, otherContractorPayments, promises, totals } from './extraWork.ts';
import { moneyText as mt } from './moneyDoorStrings.ts';
import { whoIsOwed } from './owed.ts';
import { pageStrings as pg } from './ownerPageStrings.ts';
import { paymentStrings as ps } from './paymentStrings.ts';
import { money } from './savedLine.ts';
import type { SiteLedgerOutput } from './siteEngineSchemas.ts';
import { formatSiteDate } from './siteFormat.ts';
import { openIssues } from './siteIssues.ts';
import type { SiteLanguage } from './siteStrings.ts';
import { stageFullName } from './stageDependencies.ts';
import { overrideText } from './stageStop.ts';

interface Props {
  site: SiteManagement;
  lang: SiteLanguage;
}

export function formatPartFaultLine(project: ConstructionProject, fault: PartFault): string {
  const part = project.buildModel?.parts.find((p) => p.id === fault.partId);
  const roomId = fault.roomId ?? part?.roomIds[0];
  const room = project.buildModel?.rooms.find((r) => r.id === roomId);
  const place = [room?.name, part?.mark].filter(Boolean).join(' · ');
  return place ? `${place}: ${fault.description}` : fault.description;
}

export function formatSiteIssueLine(
  site: SiteManagement,
  issue: SiteIssue,
  lang: SiteLanguage,
): string {
  const stage = issue.stageId ? site.stages.find((s) => s.id === issue.stageId) : undefined;
  const stageName = stage ? stageFullName(stage, lang, site.role) : '';
  const place = [stageName, issue.trade].filter(Boolean).join(' · ');
  return place ? `${place}: ${issue.description}` : issue.description;
}

export function doneStagesWithOverrides(site: SiteManagement): SiteStage[] {
  return site.stages.filter((s) => s.status === 'done' && Boolean(s.overrides?.length));
}

function Contractor({ site, lang }: Props) {
  const { agreed, changes, total } = totals(site);
  if (!site.contractStages?.length && !site.extraWork?.length) return null;
  const paid = site.expenses
    .filter((e) => e.contractStageId || e.extraWorkId)
    .reduce((sum, e) => sum + billState(e).paid, advances(site));
  const other = otherContractorPayments(site).reduce((sum, e) => sum + billState(e).paid, 0n);
  return (
    <section>
      <h3>{mt.whoContractor[lang]}</h3>
      <p>
        {extraText('agreed', lang)} {money(agreed)} · {extraText('approvedSum', lang)}{' '}
        {money(changes)} · {extraText('total', lang)} {money(total)}
      </p>
      <p>
        {pg.colPaid[lang]} {money(paid)} · {ps.left[lang]} {money(promises(site).total)}
        {other > 0n && ` · ${mt.contractorOther[lang]} ${money(other)}`}
      </p>
    </section>
  );
}

function OverrideStages({ site, lang }: Props) {
  const overridden = doneStagesWithOverrides(site);
  if (!overridden.length) return null;
  return (
    <section>
      <h3>{lang === 'hi' ? 'अपवाद के साथ पूरे चरण' : 'Stages finished with an override'}</h3>
      <ul>
        {overridden.map((stage) => {
          const last = stage.overrides?.at(-1);
          return (
            <li key={stage.id}>
              <div>{overrideText(stage, lang, site.role)}</div>
              {last?.date && <small>{formatSiteDate(last.date, lang)}</small>}
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function ExtraAndFaults({ project, site, lang }: Props & { project: ConstructionProject }) {
  const extras = (site.extraWork ?? []).filter((item) => item.status !== 'refused');
  const faults = (project.buildModel?.faults ?? [])
    .filter((fault) => fault.status !== 'closed')
    .map((fault) => formatPartFaultLine(project, fault))
    .concat(openIssues(site).map((issue) => formatSiteIssueLine(site, issue, lang)));
  return (
    <>
      {extras.length > 0 && (
        <section>
          <h3>{mt.extraWork[lang]}</h3>
          <ul>
            {extras.map((item) => (
              <li key={item.id}>
                {item.change} · {money(BigInt(item.pricePaise))} · {extraText(item.status, lang)}
              </li>
            ))}
          </ul>
        </section>
      )}
      {faults.length > 0 && (
        <section>
          <h3>{mt.openFaults[lang]}</h3>
          <ul>
            {faults.map((text, i) => (
              <li key={i}>{text}</li>
            ))}
          </ul>
        </section>
      )}
      <OverrideStages site={site} lang={lang} />
    </>
  );
}

/** What the family or contractor asks first: who is still to be paid, and what is open. */
export function PrintDues({
  project,
  out,
  lang,
}: {
  project: ConstructionProject;
  out: SiteLedgerOutput;
  lang: SiteLanguage;
}) {
  const site = project.site;
  if (!site) return null;
  const owed = whoIsOwed(site, out.workers, lang);
  return (
    <>
      <section>
        <h3>{mt.whoIsOwed[lang]}</h3>
        {!owed.length && <p>{mt.nothingOwed[lang]}</p>}
        <ul>
          {owed.map((row) => (
            <li key={`${row.who}-${row.key}`}>
              {row.name}: {money(paise(row.amount) ?? 0n)}
            </li>
          ))}
        </ul>
      </section>
      <Contractor site={site} lang={lang} />
      <ExtraAndFaults project={project} site={site} lang={lang} />
    </>
  );
}
