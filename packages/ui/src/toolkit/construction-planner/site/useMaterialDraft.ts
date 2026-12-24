import type { MaterialMovement } from '@mangotools/runtime';
import { useState } from 'preact/hooks';
import { materialDraft, saveMaterial } from './entryEdit.ts';
import { materialName, unitName } from './materialNames.ts';
import { presetFor } from './materialPresets.ts';
import {
  type MaterialDraft,
  type MaterialField,
  validateMaterialDraft,
} from './materialsMoneyActions.ts';
import { pageStrings as pg } from './ownerPageStrings.ts';
import { fieldsOf, useReceipt } from './ReceiptFields.tsx';
import { useSay } from './SavedNotice.tsx';
import type { MaterialFormProps } from './SiteMaterialForm.tsx';
import { savedLine } from './savedLine.ts';
import { useFieldError } from './useFieldError.ts';
import { useFormDraft } from './useFormDraft.ts';

/** Null when there is enough. Otherwise the quantity the records say is in hand. */
function shortStock(entry: MaterialMovement, props: MaterialFormProps): string | null {
  if (entry.kind === 'received') return null;
  const same = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();
  const held = props.stock.find(
    (s) => same(s.material, entry.material) && same(s.unit, entry.unit),
  );
  // An edited entry has already taken its own quantity out of the stock.
  const own = props.initial?.kind === entry.kind ? Number(props.initial.quantity) : 0;
  const inHand = Number(held?.inHand ?? '0') + own;
  return Number(entry.quantity) > inHand ? String(inHand) : null;
}

function useDraftState(props: MaterialFormProps, errors: { clear: () => void }) {
  const typed = useFormDraft(props.draftId, {
    ...materialDraft(props.initial, props.site, props.todayIso, props.initialKind),
    receipt: fieldsOf(props.initial),
    unitTyped: Boolean(props.initial),
  });
  const draft = typed.values;
  const { unitTyped } = draft;
  const patch = (next: Partial<MaterialDraft>) => {
    typed.change(next);
    errors.clear();
  };
  /** A unit left over from another item would be wrong, so a new name starts without one. */
  const rename = (material: string) => {
    const known = presetFor(material)?.unit;
    patch({ material, ...(known ? { unit: known } : unitTyped ? {} : { unit: '' }) });
  };
  const typeUnit = (unit: string) => {
    typed.change({ unitTyped: unit !== '', unit });
    errors.clear();
  };
  return { draft, typed, patch, rename, typeUnit };
}

export function useMaterialDraft(props: MaterialFormProps) {
  const { lang, busy, initial, onUpdateSite, onClose, id = 'cp-mat' } = props;
  const errors = useFieldError<MaterialField>(id);
  const state = useDraftState(props, errors);
  const { draft, typed } = state;
  const [asked, setAsked] = useState('');
  const [warning, setWarning] = useState('');
  const say = useSay();

  const receipt = useReceipt(
    lang,
    async (entry) => {
      const result = saveMaterial(props.site, entry, initial, draft, lang);
      if (!result.next) throw new Error(result.error);
      await onUpdateSite((prev) => saveMaterial(prev, entry, initial, draft, lang).next ?? prev);
    },
    draft.receipt,
    (patch) => typed.change({ receipt: { ...draft.receipt, ...patch } }),
    initial,
  );

  const handleSubmit = async (event: Event) => {
    event.preventDefault();
    const res = validateMaterialDraft(draft, lang);
    if (!res.entry) return errors.fail(res.field, res.error);
    const trial = saveMaterial(props.site, res.entry, initial, draft, lang);
    if (!trial.next) return errors.fail(trial.field, trial.error);
    const askKey = `${res.entry.kind} ${res.entry.material} ${res.entry.quantity}`;
    const short = shortStock(res.entry, props);
    if (short !== null && asked !== askKey) {
      setAsked(askKey);
      return setWarning(`${pg.overUse[lang]} ${short} ${unitName(res.entry.unit, lang)}`);
    }
    setWarning('');
    if (receipt.busy || busy) return;
    const failure = await receipt.submit(res.entry);
    if (failure) return errors.fail('qty', failure);
    const what = `${materialName(res.entry.material, lang)} ${res.entry.quantity} ${unitName(res.entry.unit, lang)}`;
    say(savedLine(lang, what, res.entry.amount));
    typed.clearTo({
      ...draft,
      receipt: fieldsOf(undefined),
      quantity: '',
      amount: '',
      paidAmount: '',
      paidMode: undefined,
      supplier: '',
      note: '',
      cutBill: '',
      cutAmount: '',
    });
    onClose?.();
  };

  const clear = () => {
    typed.clear();
    errors.clear();
    setAsked('');
    setWarning('');
  };
  return {
    id,
    ...state,
    typed: { restored: typed.restored, clear },
    errors,
    warning,
    receipt,
    handleSubmit,
  };
}
