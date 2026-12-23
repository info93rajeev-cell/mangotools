import { Icon } from '../../../primitives/Icon.tsx';
import { moneyText as mt } from './moneyDoorStrings.ts';
import css from './ownerPage.module.css';
import { siteMaterialsStrings as ms } from './siteMaterialsMoneyStrings.ts';
import type { SiteLanguage } from './siteStrings.ts';

export function RowButtons({
  lang,
  what,
  onEdit,
  onDelete,
}: {
  lang: SiteLanguage;
  what: string;
  onEdit: () => void;
  onDelete: () => void;
}) {
  return (
    <div class={css.rowButtons}>
      <button
        type="button"
        class={css.link}
        aria-label={`${mt.edit[lang]}: ${what}`}
        onClick={onEdit}
      >
        {mt.edit[lang]}
      </button>
      <button
        type="button"
        class={css.iconBtn}
        aria-label={`${ms.deleteEntryBtn[lang]}: ${what}`}
        onClick={onDelete}
      >
        <Icon name="trash-2" />
      </button>
    </div>
  );
}
