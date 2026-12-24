import type { ConstructionProject, MaterialMovement, SiteManagement } from '@mangotools/runtime';
import { createEmptySite } from '@mangotools/runtime';
import { useEffect, useState } from 'preact/hooks';
import { Button } from '../../../primitives/Button.tsx';
import { ChoicesPanel } from './ChoicesPanel.tsx';
import { draftKey, unfinished } from './entryDrafts.ts';
import { EntriesTable, StockTable } from './MaterialTables.tsx';
import css from './ownerPage.module.css';
import { pageStrings as pg } from './ownerPageStrings.ts';
import { SavedNotice } from './SavedNotice.tsx';
import { SiteMaterialForm } from './SiteMaterialForm.tsx';
import { PageHead, PageTabs, useWideScreen } from './SitePage.tsx';
import { TrustAndSafetyFooter } from './SiteTodayPanels.tsx';
import { selectText } from './selectionStrings.ts';
import { type EngineResponse, runSiteLedger } from './siteEngineAdapter.ts';
import type { SiteLedgerOutput } from './siteEngineSchemas.ts';
import { localTodayIso } from './siteFormat.ts';
import { siteMaterialsStrings as ms } from './siteMaterialsMoneyStrings.ts';
import type { SiteLanguage } from './siteStrings.ts';

type Kind = MaterialMovement['kind'];

export function SiteMaterialsView({
  project,
  lang,
  busy,
  onUpdateSite,
  onOpenBackup,
}: {
  project: ConstructionProject;
  lang: SiteLanguage;
  busy: boolean;
  onUpdateSite: (updater: (site: SiteManagement) => SiteManagement) => Promise<void>;
  onOpenBackup: () => void;
}) {
  const site = project.site ?? createEmptySite('owner');
  const wide = useWideScreen();
  const [tab, setTab] = useState<'stock' | 'choices'>('stock');
  const [form, setForm] = useState<Kind | null>(() =>
    unfinished(project.id, 'material') ? 'received' : null,
  );
  const [ledgerRes, setLedgerRes] = useState<EngineResponse<SiteLedgerOutput> | null>(null);

  useEffect(() => {
    let alive = true;
    void runSiteLedger(site, undefined, lang).then((res) => {
      if (alive) setLedgerRes(res);
    });
    return () => {
      alive = false;
    };
  }, [site, lang]);

  const stock = ledgerRes?.ok ? ledgerRes.output.stock : [];
  const open = (kind: Kind) => {
    setTab('stock');
    setForm(kind);
  };
  /** On a phone the open form comes first, with nothing above it. */
  const typing = !wide && form !== null;
  const waiting = site.choices?.filter((choice) => !choice.chosen).length ?? 0;
  const choicesLabel = selectText('title', lang) + (waiting ? ` (${waiting})` : '');
  return (
    <div class={`${css.page} no-print`}>
      <PageHead id="materials-heading" title={ms.materialsTitle[lang]} hint={pg.materialHint[lang]}>
        <Button variant="primary" icon="plus" onClick={() => open('received')}>
          {pg.addReceived[lang]}
        </Button>
        <Button icon="check" onClick={() => open('used')}>
          {pg.addUsed[lang]}
        </Button>
      </PageHead>
      {!typing && (
        <PageTabs
          label={ms.materialsTitle[lang]}
          active={tab}
          onSelect={setTab}
          tabs={[
            { id: 'stock', label: pg.tabStock[lang] },
            { id: 'choices', label: choicesLabel },
          ]}
        />
      )}
      <SavedNotice lang={lang}>
        {tab === 'choices' ? (
          <ChoicesPanel {...{ site, lang, busy, onUpdateSite }} />
        ) : (
          <div class={css.split} data-form={wide || undefined}>
            {(wide || form) && (
              <SiteMaterialForm
                draftId={draftKey(project.id, 'material')}
                key={form ?? 'received'}
                site={site}
                initialKind={form ?? 'received'}
                stock={stock}
                todayIso={localTodayIso()}
                lang={lang}
                busy={busy}
                onClose={wide ? undefined : () => setForm(null)}
                onUpdateSite={onUpdateSite}
              />
            )}
            <div class={css.stack}>
              <StockTable ledgerRes={ledgerRes} lang={lang} />
              <EntriesTable
                projectId={project.id}
                site={site}
                lang={lang}
                busy={busy}
                stock={stock}
                onUpdateSite={onUpdateSite}
              />
            </div>
          </div>
        )}
      </SavedNotice>
      <TrustAndSafetyFooter lang={lang} onOpenBackup={onOpenBackup} />
    </div>
  );
}
