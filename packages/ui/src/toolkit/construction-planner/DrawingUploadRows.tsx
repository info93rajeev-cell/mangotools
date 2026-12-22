import { barText } from './barStrings.ts';
import type { DrawingUploadRow } from './drawingUploadRows.ts';
import { pickUploadText, uploadModalStrings as us } from './drawingUploadStrings.ts';
import type { SiteLanguage } from './site/siteStrings.ts';
import type { DrawingCategory, SheetMetadata } from './types.ts';

interface Props {
  rows: DrawingUploadRow[];
  change: (index: number, patch: Partial<SheetMetadata>) => void;
  lang?: SiteLanguage;
}
export function DrawingUploadRows({ rows, change, lang = 'en' }: Props) {
  return (
    <>
      {rows.map((row, index) => (
        <fieldset key={row.sheet.id}>
          {row.file && <legend>{row.file.name}</legend>}
          <DrawingRowFields
            row={row}
            index={index}
            total={rows.length}
            lang={lang}
            change={(patch) => change(index, patch)}
          />
        </fieldset>
      ))}
    </>
  );
}
function DrawingRowFields({
  row,
  index,
  total,
  lang,
  change,
}: {
  row: DrawingUploadRow;
  index: number;
  total: number;
  lang: SiteLanguage;
  change: (patch: Partial<SheetMetadata>) => void;
}) {
  const label = (text: string) => (total > 1 ? `${text} ${index + 1}` : text);
  const catLabel = pickUploadText(us.category, lang);
  const numLabel = pickUploadText(us.sheetNumber, lang);
  const titleLabel = pickUploadText(us.sheetTitle, lang);
  const revLabel = barText('revision', lang);
  return (
    <>
      <label>
        {label(catLabel)}
        <select
          aria-label={label(catLabel)}
          value={row.sheet.category}
          onChange={(event) => change({ category: event.currentTarget.value as DrawingCategory })}
        >
          <option value="unsorted">{pickUploadText(us.unsorted, lang)}</option>
          <option value="architectural">{pickUploadText(us.arch, lang)}</option>
          <option value="structural">{pickUploadText(us.struct, lang)}</option>
          <option value="section-elevation">{pickUploadText(us.secElev, lang)}</option>
          <option value="member-details">{pickUploadText(us.memberDetails, lang)}</option>
        </select>
      </label>
      <label>
        {label(numLabel)}
        <input
          required
          aria-label={label(numLabel)}
          value={row.sheet.sheetNumber}
          onInput={(event) => change({ sheetNumber: event.currentTarget.value })}
        />
      </label>
      <label>
        {revLabel}
        <input
          maxLength={40}
          aria-label={label(revLabel)}
          value={row.sheet.revision}
          onInput={(event) => change({ revision: event.currentTarget.value })}
        />
      </label>
      <label>
        {label(titleLabel)}
        <input
          required
          aria-label={label(titleLabel)}
          value={row.sheet.name}
          onInput={(event) => change({ name: event.currentTarget.value })}
        />
      </label>
    </>
  );
}
