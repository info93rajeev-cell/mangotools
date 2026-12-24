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
import { useReceipt } from './ReceiptFields.tsx';
import { useSay } from './SavedNotice.tsx';
import type { MaterialFormProps } from './SiteMaterialForm.tsx';
import { savedLine } from './savedLine.ts';
import { useFieldError } from './useFieldError.ts';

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
  const blank = () => materialDraft(props.initial, props.site, props.todayIso, props.initialKind);
  const [draft, setDraft] = useState<MaterialDraft>(blank);
  const [unitTyped, setUnitTyped] = useState(Boolean(props.initial));
  const patch = (next: Partial<MaterialDraft>) => {
    setDraft((prev) => ({ ...prev, ...next }));
    errors.clear();
  };
  /** A unit left over from another item would be wrong, so a new name starts without one. */
  const rename = (material: string) => {
    const known = presetFor(material)?.unit;
    patch({ material, ...(known ? { unit: known } : unitTyped ? {} : { unit: '' }) });
  };
  const typeUnit = (unit: string) => {
    setUnitTyped(unit !== '');
    patch({ unit });
  };
  return { draft, setDraft, patch, rename, typeUnit };
}

export function useMaterialDraft(props: MaterialFormProps) {
  const { lang, busy, initial, onUpdateSite, onClose, id = 'cp-mat' } = props;
  const errors = useFieldError<MaterialField>(id);
  const state = useDraftState(props, errors);
  const { draft, setDraft } = state;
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
    setDraft((prev) => ({
      ...prev,
      quantity: '',
      amount: '',
      paidAmount: '',
      paidMode: undefined,
      supplier: '',
      note: '',
      cutBill: '',
      cutAmount: '',
    }));
    onClose?.();
  };

  return { id, ...state, errors, warning, receipt, handleSubmit };
}
