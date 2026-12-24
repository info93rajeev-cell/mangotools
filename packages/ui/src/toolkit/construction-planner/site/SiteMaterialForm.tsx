import type { MaterialMovement, SiteManagement } from '@mangotools/runtime';
import { Button } from '../../../primitives/Button.tsx';
import { InlineAlert } from '../../../primitives/feedback.tsx';
import { CardIcon } from '../CardIcon.tsx';
import { useBackLayer } from '../useBackLayer.ts';
import { DraftNote } from './DraftNote.tsx';
import {
  BillFields,
  ChipRow,
  NameAndQuantity,
  OptionalFields,
  PresetChips,
  ReturnFields,
} from './MaterialFormFields.tsx';
import { moneyText as mt } from './moneyDoorStrings.ts';
import page from './ownerPage.module.css';
import { pageStrings as pg } from './ownerPageStrings.ts';
import { ReceiptFields } from './ReceiptFields.tsx';
import type { SiteLedgerStockItem } from './siteEngineSchemas.ts';
import { MOVEMENT_KIND_LABELS, siteMaterialsStrings as ms } from './siteMaterialsMoneyStrings.ts';
import type { SiteLanguage } from './siteStrings.ts';
import { useMaterialDraft } from './useMaterialDraft.ts';

const KINDS: readonly MaterialMovement['kind'][] = ['received', 'used', 'returned', 'wasted'];

export interface MaterialFormProps {
  draftId: string;
  id?: string;
  site: SiteManagement;
  initialKind: MaterialMovement['kind'];
  /** Editing this saved entry instead of adding one. Its kind stays. */
  initial?: MaterialMovement | undefined;
  todayIso: string;
  lang: SiteLanguage;
  busy: boolean;
  onClose?: (() => void) | undefined;
  onUpdateSite: (fn: (site: SiteManagement) => SiteManagement) => Promise<void>;
  /** What is in hand now, to ask before the stock goes below zero. */
  stock: SiteLedgerStockItem[];
}

export function SiteMaterialForm(props: MaterialFormProps) {
  const { site, lang, busy, onClose, initial } = props;
  const form = useMaterialDraft(props);
  const { draft, receipt } = form;
  useBackLayer(Boolean(onClose), () => onClose?.());
  return (
    <form id={form.id} class={`${page.card} ${page.form}`} onSubmit={form.handleSubmit}>
      <h3 class={page.wide}>
        <CardIcon name="pencil" />
        {initial ? mt.edit[lang] : ms.addMaterialHeading[lang]}
      </h3>
      <DraftNote lang={lang} draft={form.typed} />
      <ChipRow
        label={ms.kindLabel[lang]}
        items={KINDS.map((id) => ({ id, label: MOVEMENT_KIND_LABELS[id][lang] }))}
        active={draft.kind}
        disabled={Boolean(initial)}
        onPick={(kind) => form.patch({ kind })}
      />
      <PresetChips form={form} lang={lang} />
      <NameAndQuantity form={form} lang={lang} />
      {draft.kind === 'received' && <BillFields form={form} lang={lang} />}
      {draft.kind === 'returned' && <ReturnFields form={form} lang={lang} site={site} />}
      <OptionalFields form={form} lang={lang} stages={site.stages}>
        {draft.kind === 'received' && (
          <ReceiptFields form={receipt} lang={lang} busy={busy} material={draft.material} />
        )}
      </OptionalFields>
      {form.warning && (
        <div class={page.wide}>
          <InlineAlert tone="danger" role="alert">
            <p>{form.warning}</p>
          </InlineAlert>
        </div>
      )}
      <div class={`${page.actions} ${page.wide}`}>
        <Button type="submit" variant="primary" disabled={busy || receipt.busy}>
          {initial ? mt.saveEdit[lang] : ms.saveMaterialBtn[lang]}
        </Button>
        {onClose && (
          <Button
            variant="ghost"
            onClick={() => {
              form.typed.clear();
              onClose();
            }}
          >
            {pg.close[lang]}
          </Button>
        )}
      </div>
    </form>
  );
}
